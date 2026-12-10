"""Testes automatizados da Ponte Mercúrio (`ponte_muse.py`).

Valida em banco SQLite temporário e servidor HTTP efémero:
1. Rejeição estrita (401) sem Bearer token — mesmo a partir de `127.0.0.1`.
2. Healthcheck (`/muse/health`) e schema OpenAPI 3.1 (`/muse/openapi.json`).
3. Upsert idempotente de leads (`/muse/lead` e `/muse/api/atendimento/cliente/add`):
   deduplicação por `@instagram` (com URL/@) e por `whats` (com/sem DDI 55).
4. Proteção contra regressão de etapa avançada (`pago` não volta para `nao_contatado`).
5. Importação em lote (`/muse/leads/lote`) e modo Drop-and-Burn (`ingerir_lote_drive`).
6. Bloqueio 403 em qualquer tentativa destrutiva (`*/delete`).
"""

from __future__ import annotations

import json
import sys
import tempfile
import threading
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from atendimento import clientes, db, palacio, passes, ponte_muse
else:
    from . import clientes, db, palacio, passes, ponte_muse

VERIFICACOES = 0


def ok(condicao: bool, mensagem: str) -> None:
    global VERIFICACOES
    if not condicao:
        raise AssertionError(mensagem)
    VERIFICACOES += 1


def _req(
    url: str,
    *,
    metodo: str = "GET",
    token: str = "",
    corpo: dict | None = None,
) -> tuple[int, dict]:
    headers: dict[str, str] = {}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    dados = None
    if corpo is not None:
        dados = json.dumps(corpo, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json; charset=utf-8"
    pedido = urllib.request.Request(url, data=dados, headers=headers, method=metodo)
    try:
        with urllib.request.urlopen(pedido, timeout=5) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        return err.code, json.loads(err.read().decode("utf-8"))


def correr_testes() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        pasta = Path(tmp)
        db.DB_PATH = pasta / "teste_muse.db"
        clientes.CSV_PATH = pasta / "clientes_vazio.csv"
        auditoria = pasta / "muse_auditoria.log"
        token = "tok_mercurio_teste_seguro_1234567890"

        srv = ponte_muse.PonteMuseServer(
            ("127.0.0.1", 0),
            token,
            auditoria_path=auditoria,
            public_base_url="https://blackplague.tail05a46b.ts.net/muse",
        )
        porta = srv.server_address[1]
        base = f"http://127.0.0.1:{porta}"
        fio = threading.Thread(target=srv.serve_forever, daemon=True)
        fio.start()

        try:
            # 1. Health e OpenAPI públicos
            cod, dados = _req(f"{base}/muse/health")
            ok(cod == 200 and dados.get("ok") is True, "health deveria responder 200")

            cod, spec = _req(f"{base}/muse/openapi.json")
            ok(cod == 200 and spec.get("openapi") == "3.1.0", "openapi 3.1.0 invalido")
            ok("/lead" in spec.get("paths", {}), "openapi sem rota /lead")

            # 1b. Rota inventada devolve 404 (não 401): o Mercúrio tem de
            # distinguir «rota que não existe» de «token errado».
            for inventada in ("/urgentes", "/raven", "/painel"):
                cod, d404 = _req(f"{base}/muse{inventada}")
                ok(
                    cod == 404 and "desconhecida" in str(d404.get("error", "")),
                    f"rota inventada {inventada} deveria devolver 404 sem token",
                )

            # 1c. /docs redireciona o descobridor para o schema OpenAPI
            class _SemRedirecionar(urllib.request.HTTPRedirectHandler):
                def redirect_request(self, *args, **kwargs):  # noqa: ANN002
                    return None

            opener = urllib.request.build_opener(_SemRedirecionar)
            try:
                opener.open(f"{base}/muse/docs", timeout=5)
                cod_docs, destino = 0, ""
            except urllib.error.HTTPError as err:
                cod_docs, destino = err.code, err.headers.get("Location") or ""
            ok(cod_docs == 302 and destino == "/muse/openapi.json", "/docs deveria apontar para o openapi")

            # 2. Loopback SEM token DEVE ser barrado (401)
            cod, erro = _req(f"{base}/muse/status")
            ok(cod == 401 and erro.get("ok") is False, "loopback sem token deveria falhar com 401")

            cod, erro = _req(f"{base}/muse/status", token="token_errado")
            ok(cod == 401, "token errado deveria falhar com 401")

            # 3. Leitura autenticada
            cod, st = _req(f"{base}/muse/status", token=token)
            ok(cod == 200 and st.get("disponivel") is True, "status autenticado falhou")
            ok(
                isinstance(st.get("drive"), dict) and "montado" in st["drive"],
                "status deveria trazer o bloco drive com «montado»",
            )
            ok(
                st.get("dms_hoje") == 0 and st.get("dms_pendentes") == 0 and st.get("teto_dms") == 25,
                "status deveria trazer dms_hoje/dms_pendentes/teto_dms",
            )

            # 4. Upsert de lead (rota compatível com conexao-mercurio-api.py)
            cod, r1 = _req(
                f"{base}/muse/api/atendimento/cliente/add",
                metodo="POST",
                token=token,
                corpo={
                    "nome": "Helena Corvo",
                    "instagram": "@Helena.Corvo",
                    "whats": "(41) 99888-7766",
                    "categoria": "novos_leads",
                    "situacao": "respondeu",
                    "ideia": "Krampus antebraço",
                    "observacao": "Veio pelo Reel de gravura",
                },
            )
            ok(cod == 200 and r1["acao"] == "criado", "primeiro lead deveria ser criado")
            cid = r1["cliente"]["id"]
            ok(r1["cliente"]["instagram"] == "helena.corvo", "instagram deveria ser normalizado sem @")

            # 5. Reenvio com URL do Instagram -> deduplica em vez de duplicar
            cod, r2 = _req(
                f"{base}/muse/lead",
                metodo="POST",
                token=token,
                corpo={
                    "nome": "Helena Corvo",
                    "instagram": "https://instagram.com/helena.corvo/",
                    "ideia": "Fechamento antebraço preto sólido",
                    "nota_triagem": "Mandou foto da região",
                },
            )
            ok(cod == 200 and r2["acao"] == "atualizado" and r2["duplicado_evitado"] is True, "deveria deduplicar por instagram")
            ok(r2["cliente"]["id"] == cid, "id deveria permanecer o mesmo")
            ok("Fechamento" in r2["cliente"]["ideia"], "ideia nova deveria ser agregada")

            # 6. Reenvio sem instagram mas com WhatsApp +55 -> deduplica por chave telefónica
            cod, r3 = _req(
                f"{base}/muse/lead",
                metodo="POST",
                token=token,
                corpo={
                    "nome": "Helena Corvo",
                    "whats": "+55 41 99888-7766",
                    "observacao": "Chamei no WhatsApp",
                },
            )
            ok(cod == 200 and r3["acao"] == "atualizado" and r3["cliente"]["id"] == cid, "deveria deduplicar por whats com DDI 55")

            # 7. Proteção de etapa avançada: cliente `pago` não regride para `nao_contatado`
            _req(
                f"{base}/muse/cliente/update",
                metodo="POST",
                token=token,
                corpo={"id": cid, "situacao": "pago"},
            )
            cod, r4 = _req(
                f"{base}/muse/lead",
                metodo="POST",
                token=token,
                corpo={"nome": "Helena Corvo", "instagram": "helena.corvo", "situacao": "nao_contatado"},
            )
            ok(cod == 200 and r4["cliente"]["situacao"] == "pago", "cliente pago nao pode regredir para nao_contatado")

            # 8. Lote e filtro de clientes
            cod, lote = _req(
                f"{base}/muse/leads/lote",
                metodo="POST",
                token=token,
                corpo={
                    "lote_data": "2026-12-08",
                    "origem": "mercurio_instagram",
                    "leads": [
                        {"nome": "Dante", "instagram": "dante.ink", "categoria": "novos_leads"},
                        {"nome": "Helena", "instagram": "@helena.corvo", "categoria": "novos_leads"},
                    ],
                },
            )
            ok(cod == 200 and lote["criados"] == 1 and lote["atualizados"] == 1, "lote deveria criar 1 e atualizar 1")

            cod, busca = _req(f"{base}/muse/clientes?instagram=dante.ink", token=token)
            ok(cod == 200 and busca["total_filtrado"] == 1, "filtro por instagram falhou")

            # 8b. Ficha antiga sem instagram/whats casa pelo nome único e recebe o @instagram sem duplicar
            cod, sem_ig = _req(
                f"{base}/muse/lead",
                metodo="POST",
                token=token,
                corpo={"nome": "Bia Luz", "categoria": "clientes_antigos", "situacao": "nao_contatado"},
            )
            ok(cod == 200 and sem_ig["acao"] == "criado", "ficha sem contato deveria ser criada")
            bia_id = sem_ig["cliente"]["id"]

            cod, bia_upd = _req(
                f"{base}/muse/lead",
                metodo="POST",
                token=token,
                corpo={
                    "nome": "bia luz",
                    "instagram": "@bialuz.ink",
                    "situacao": "mostrei",
                    "proxima_acao": "mensagem",
                    "proxima_acao_em": "2026-12-09T12:00:00-03:00",
                },
            )
            ok(
                cod == 200 and bia_upd["acao"] == "atualizado" and bia_upd["cliente"]["id"] == bia_id,
                "ficha sem contato deveria ser atualizada pelo nome unico",
            )
            ok(bia_upd["cliente"]["instagram"] == "bialuz.ink", "instagram deveria ter sido preenchido na ficha antiga")

            # 9. Bloqueio estrito de DELETE
            cod, del_res = _req(
                f"{base}/muse/api/atendimento/cliente/delete",
                metodo="POST",
                token=token,
                corpo={"id": cid},
            )
            ok(cod == 403 and del_res.get("ok") is False, "cliente/delete deve retornar 403")

            # 9b. Contador de DMs e direcao "pendente" via HTTP
            cod, base_st = _req(f"{base}/muse/status", token=token)
            ok(cod == 200, "status para a base do contador falhou")
            amanha_iso = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(timespec="seconds")
            cod, dm_saiu = _req(
                f"{base}/muse/cliente/interacao",
                metodo="POST",
                token=token,
                corpo={
                    "cliente_id": cid,
                    "tipo": "mensagem",
                    "canal": "instagram",
                    "direcao": "saiu",
                    "texto": "DM de teste enviada hoje",
                },
            )
            ok(cod == 200 and dm_saiu["interacao"]["direcao"] == "saiu", "interacao 'saiu' via HTTP falhou")
            cod, dm_pendente = _req(
                f"{base}/muse/cliente/interacao",
                metodo="POST",
                token=token,
                corpo={
                    "cliente_id": cid,
                    "tipo": "mensagem",
                    "canal": "instagram",
                    "direcao": "pendente",
                    "texto": "DM aprovada, aguardando o limite",
                    "quando": amanha_iso,
                },
            )
            ok(
                cod == 200 and dm_pendente["interacao"]["direcao"] == "pendente",
                "interacao 'pendente' via HTTP falhou",
            )
            cod, ruim = _req(
                f"{base}/muse/cliente/interacao",
                metodo="POST",
                token=token,
                corpo={
                    "cliente_id": cid,
                    "tipo": "mensagem",
                    "canal": "instagram",
                    "direcao": "enviado",
                    "texto": "direcao inexistente",
                },
            )
            ok(cod == 400, "direcao invalida via HTTP deveria falhar com 400")
            cod, st2 = _req(f"{base}/muse/status", token=token)
            ok(
                cod == 200
                and st2.get("dms_hoje") == base_st.get("dms_hoje", 0) + 1
                and st2.get("dms_pendentes") == base_st.get("dms_pendentes", 0) + 1
                and st2.get("teto_dms") == 25,
                "status deveria contar a DM de hoje e a pendente",
            )

            # 10. Drop-and-Burn do Drive simulado
            pasta_drive = pasta / "drive_mercurio"
            (pasta_drive / "03 - Atendimento").mkdir(parents=True)
            arq_leads = pasta_drive / "03 - Atendimento" / "leads_entrada.json"
            arq_leads.write_text(
                json.dumps(
                    {
                        "lote_data": "2026-12-08",
                        "origem": "drive_drop",
                        "leads": [{"nome": "Vitor", "instagram": "vitor.blackwork"}],
                    }
                ),
                encoding="utf-8",
            )
            ing = ponte_muse.ingerir_lote_drive(pasta_drive)
            ok(ing["ok"] is True and not arq_leads.exists(), "leads_entrada.json deveria ser apagado apos ingestao")
            ok((pasta_drive / "03 - Atendimento" / "ultimo_recibo_ingestao.json").is_file(), "recibo anonimo deveria existir")

            # 11. Auditoria gravada sem vazar o token
            texto_aud = auditoria.read_text(encoding="utf-8")
            ok(token not in texto_aud, "token NUNCA pode aparecer no log de auditoria")
            ok("acao=criado" in texto_aud, "auditoria deveria registar criacao")
            ok(
                "q=instagram" in texto_aud and "dante.ink" not in texto_aud,
                "auditoria deveria registar as CHAVES da query (q=instagram) sem o valor",
            )

            # 12. Mesa do Debate (sync local + Drive) e Pauta com Agenda (zero PII)
            ponte_muse.MESA_LOCAL_PADRAO = pasta / "mesa_local.md"
            ponte_muse.DRIVE_MERCURIO_PADRAO = pasta_drive
            (pasta_drive / "01 - Raven para Mercurio").mkdir(parents=True, exist_ok=True)
            (pasta_drive / "01 - Raven para Mercurio" / "arte_teste.png").write_bytes(b"PNG")

            cod, mesa_save = _req(
                f"{base}/muse/mesa",
                metodo="POST",
                token=token,
                corpo={"autor": "Marcus", "conteudo": "# Mesa\n- Follow-up dos 40 aprovado."},
            )
            ok(cod == 200 and mesa_save["sincronizado_drive"] is True, "mesa deveria sincronizar no Drive")
            ok((pasta_drive / "00 - Ponte" / "MESA_DO_DEBATE.md").is_file(), "MESA_DO_DEBATE.md ausente")

            cod, entregas = _req(f"{base}/muse/entregas", token=token)
            ok(cod == 200 and entregas["total_entregas"] >= 1, "manifesto_entregas.json deveria listar arte")
            ok((pasta_drive / "01 - Raven para Mercurio" / "manifesto_entregas.json").is_file(), "manifesto_entregas.json nao gravado")

            cod, pauta = _req(f"{base}/muse/pauta-agenda", token=token)
            ok(cod == 200 and pauta["modo"] in ("agenda_vazia", "agenda_ativa"), "pauta-agenda invalida")
            ok("Helena Corvo" not in json.dumps(pauta), "pauta-agenda nunca pode vazar nome de cliente")

            # 13. Chamados urgentes, acao requerida, ordenacao no topo e resolucao
            ponte_muse.CHAMADOS_PATH_PADRAO = pasta / "chamados_teste.json"
            cod, ch_norm = _req(
                f"{base}/muse/chamados/responder",
                metodo="POST",
                token=token,
                corpo={"assunto": "Nota comum", "mensagem": "Tudo certo por aqui"},
            )
            ok(cod == 200 and ch_norm["registrado"]["prioridade"] == "normal", "prioridade padrao deveria ser normal")

            cod, ch_urg = _req(
                f"{base}/muse/chamados/responder",
                metodo="POST",
                token=token,
                corpo={
                    "assunto": "Lead pediu horario hoje",
                    "prioridade": "urgente",
                    "categoria": "lead_quente",
                    "acao_requerida": "Confirmar horario e enviar sinal",
                    "mensagem": "Cliente quer fechar ainda hoje.",
                },
            )
            ok(cod == 200 and ch_urg["registrado"]["prioridade"] == "urgente", "chamado urgente nao registado")

            cod, lista_ch = _req(f"{base}/muse/chamados", token=token)
            ok(cod == 200 and lista_ch["urgentes_abertos"] == 1, "contagem de urgentes errada")
            ok(lista_ch["mensagens"][0]["id"] == ch_urg["registrado"]["id"], "urgente deveria vir no topo")

            cod, res_ok = _req(
                f"{base}/muse/chamados/resolver",
                metodo="POST",
                token=token,
                corpo={"id": ch_urg["registrado"]["id"], "resolvido": True},
            )
            ok(cod == 200 and res_ok["chamado"]["resolvido"] is True, "resolucao de chamado falhou")

            cod, lista_ch2 = _req(f"{base}/muse/chamados", token=token)
            ok(lista_ch2["urgentes_abertos"] == 0, "apos resolver, urgentes_abertos deveria zerar")

            ed = ponte_muse.editar_chamado({
                "id": ch_norm["registrado"]["id"],
                "assunto": "Assunto editado",
                "prioridade": "alta",
                "categoria": "aprovacao",
                "acao_requerida": "Aprovar publicacao",
            })
            ok(ed["ok"] is True and ed["chamado"]["prioridade"] == "alta", "edicao de chamado falhou")
            cod, idx_res = _req(f"{base}/muse/index", token=token)
            ok(cod == 200 and idx_res["ok"] is True and idx_res["divisao_obrigacoes"]["marcus"]["aprovacoes_pendentes"] >= 1, "rota /muse/index falhou")
            ok((pasta_drive / "00 - Ponte" / "INDEX_OPERACIONAL.md").is_file(), "INDEX_OPERACIONAL.md nao espelhado")
            rem = ponte_muse.remover_chamado({"id": ch_norm["registrado"]["id"]})
            ok(rem["ok"] is True and rem["removido_id"] == ch_norm["registrado"]["id"], "remocao de chamado falhou")

            # 14. Censo IG: protecao de situacao, idempotencia de timeline, ambiguos e importador JSON
            from atendimento import importar_takeout_ig

            cod, lucas_c = _req(
                f"{base}/muse/lead",
                metodo="POST",
                token=token,
                corpo={"nome": "Lucas Fuse", "instagram": "lucasguita", "situacao": "sem_grana"},
            )
            ok(cod == 200 and lucas_c["cliente"]["situacao"] == "sem_grana", "Lucas Fuse nao criado")
            cod, lucas_re = _req(
                f"{base}/muse/lead",
                metodo="POST",
                token=token,
                corpo={
                    "nome": "Lucas Fuse",
                    "instagram": "lucasguita",
                    "status": "ato_1_aguardando",
                    "resumo_conversa": "Mesma DM de 07/12",
                    "ultima_interacao_em": "2026-12-07T18:00:00+00:00",
                    "ultima_direcao": "saiu",
                },
            )
            ok(cod == 200 and lucas_re["cliente"]["situacao"] == "sem_grana", "sem_grana nao pode regredir para aguardando")
            tot_int_1 = lucas_re["cliente"]["interacoes"]["total"]
            cod, lucas_re2 = _req(
                f"{base}/muse/lead",
                metodo="POST",
                token=token,
                corpo={
                    "nome": "Lucas Fuse",
                    "instagram": "lucasguita",
                    "status": "ato_1_aguardando",
                    "resumo_conversa": "Mesma DM de 07/12",
                    "ultima_interacao_em": "2026-12-07T18:00:00+00:00",
                    "ultima_direcao": "saiu",
                },
            )
            ok(cod == 200 and lucas_re2["cliente"]["interacoes"]["total"] == tot_int_1, "reexecucao nao pode duplicar timeline")

            # Candidato ambiguo: ficha antiga sem @ ("Gabriel") nao casa cegamente com "Gabriel Xavier", mas sinaliza revisao
            _req(
                f"{base}/muse/lead",
                metodo="POST",
                token=token,
                corpo={"nome": "Gabriel", "situacao": "nao_contatado"},
            )
            cod, gx = _req(
                f"{base}/muse/lead",
                metodo="POST",
                token=token,
                corpo={"nome": "Gabriel Xavier", "instagram": "piano.png", "status": "ato_1_aguardando"},
            )
            ok(cod == 200 and gx["acao"] == "criado" and len(gx["candidatos_ambiguos"]) >= 1, "deveria apontar candidato ambiguo")

            # Simulador de export Mercurio + pasta Takeout Meta
            exp_arq = pasta / "conta-teste.json"
            exp_arq.write_text(
                json.dumps({
                    "campanha_fim_de_ano": {"data_envio": "2026-12-07"},
                    "leads": [
                        {"nome": "Lucas Fuse", "instagram": "lucasguita", "categoria": "campanha_fim_de_ano", "status": "ato_1_aguardando"},
                        {"nome": "Yasser Karim", "instagram": "yasserkarim", "categoria": "campanha_fim_de_ano", "status": "ato_1_aguardando"},
                    ],
                }),
                encoding="utf-8",
            )
            sim = importar_takeout_ig.executar_importacao(exp_arq, aplicar=False)
            ok(sim["modo"] == "simulacao" and sim["protegidos_contra_regressao"] >= 1, "simulacao deveria proteger Lucas")
            ap = importar_takeout_ig.executar_importacao(exp_arq, aplicar=True)
            ok(ap["ok"] is True and ap["criados"] == 1 and ap["atualizados"] == 1, "importacao deveria criar Yasser e atualizar Lucas")

            takeout_dir = pasta / "takeout" / "messages" / "inbox" / "mariana_123"
            takeout_dir.mkdir(parents=True)
            (takeout_dir / "message_1.json").write_text(
                json.dumps({
                    "participants": [{"name": "Black Plague"}, {"name": "Mariana Teste"}],
                    "messages": [{"sender_name": "Mariana Teste", "timestamp_ms": 1796600000000, "content": "Oi"}],
                }),
                encoding="utf-8",
            )
            ap_tk = importar_takeout_ig.executar_importacao(pasta / "takeout", aplicar=True, conta_dono="Black Plague")
            ok(ap_tk["ok"] is True and ap_tk["criados"] == 1, "takeout Meta deveria extrair 1 thread")

            # Higiene, expiracao por TTL e arquivamento (sem tocar macbunto real)
            caixa_hig = pasta / "chamados_higiene.json"
            hist_dir = pasta / "historico"
            caixa_hig.write_text(
                json.dumps({
                    "mensagens": [
                        {
                            "id": "obs_antigo",
                            "quando": "2026-12-08T01:00:00+00:00",
                            "de": "Mercurio",
                            "para": "Raven",
                            "assunto": "Observado: leitura OK",
                            "acao_requerida": "Aguardar aval do Marcus",
                            "mensagem": "Ok",
                            "resolvido": False,
                        },
                        {
                            "id": "exp_vencido",
                            "quando": "2026-12-08T01:00:00+00:00",
                            "expira_em": "2026-12-08T02:00:00+00:00",
                            "de": "Raven",
                            "para": "Mercurio",
                            "assunto": "Aviso com prazo",
                            "mensagem": "Expirou",
                            "resolvido": False,
                        },
                        {
                            "id": "vivo_real",
                            "quando": "2026-12-08T12:00:00+00:00",
                            "de": "Mercurio",
                            "para": "Raven",
                            "prioridade": "alta",
                            "assunto": "Decisao real aberta",
                            "acao_requerida": "Aprovar arte",
                            "mensagem": "Falta aval",
                            "resolvido": False,
                        },
                    ]
                }),
                encoding="utf-8",
            )
            res_hig = ponte_muse.higienizar_chamados(
                {"manter_resolvidos": 1, "forcar_observados": True, "sincronizar_macbunto": False},
                caminho=caixa_hig,
                historico_dir=hist_dir,
            )
            ok(
                res_hig["auto_fechados"] == 2
                and res_hig["arquivados"] == 1
                and res_hig["abertos_restantes"] == 1
                and res_hig["resolvidos_restantes"] == 1,
                "higienizar_chamados deveria fechar expirados/observados e arquivar excedentes",
            )
            ok(len(list(hist_dir.glob("chamados_*.json"))) == 1, "deveria gravar arquivo mensal no historico")
            placar = ponte_muse.chamados_higiene.calcular_placar_agentes(
                ponte_muse._ler_caixa_chamados(caixa_hig),
                historico_dir=hist_dir,
                palacio_feitas=2,
                entregas_arte_feitas=3,
            )
            codigos_pilares = {
                p["codigo"] for p in placar.get("regras_gamificacao", {}).get("pilares", [])
            }
            ok(
                placar["raven"]["concluidas"] >= 2
                and placar["raven"]["xp"] > 0
                and placar["mercurio"]["concluidas"] >= 4
                and placar["mercurio"]["entregas_arte"] == 3
                and {"comparar_com_sistema", "profissionalismo", "redes_sociais_e_arte"} <= codigos_pilares,
                "placar_agentes deveria somar historico, vivos, arte e expor os 3 pilares oficiais",
            )
            idx_op = ponte_muse.index_operacional(chamados_path=caixa_hig, pasta_drive=pasta)
            ok(
                "placar_agentes" in idx_op and "regras_gamificacao" in idx_op.get("placar_agentes", {}),
                "index_operacional deveria expor placar_agentes e regras_gamificacao para o Mercurio",
            )
            painel_d = ponte_muse.painel_admin_dados(
                chamados_path=caixa_hig,
                auditoria_path=pasta / "audit_vazio.log",
            )
            ok(
                painel_d.get("ok") is True and "placar_agentes" in painel_d,
                "painel_admin_dados deveria devolver placar_agentes sem erro",
            )

            # Teste de chamado tipo post com foto (anexar base64, trocar por URL, remover)
            png_1x1_b64 = (
                "data:image/png;base64,"
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII="
            )
            res_post_foto = ponte_muse.responder_chamado_mercurio(
                {
                    "assunto": "Post de teste com foto",
                    "categoria": "post",
                    "mensagem": "Rascunho de post com foto inicial",
                    "foto": "https://example.com/inicial.png",
                },
                caminho=caixa_hig,
            )
            cid_foto = res_post_foto["registrado"]["id"]
            ok(
                res_post_foto["registrado"]["categoria"] == "post"
                and res_post_foto["registrado"]["foto"] == "https://example.com/inicial.png",
                "responder_chamado_mercurio deveria suportar categoria='post' e campo 'foto'",
            )
            ed_b64 = ponte_muse.editar_chamado(
                {"id": cid_foto, "foto_base64": png_1x1_b64, "foto_nome": "post.png"},
                caminho=caixa_hig,
            )
            arq_foto = ed_b64["chamado"]["foto"]
            ok(
                arq_foto.startswith("/ponte-admin/chamado/foto?arq=")
                and (caixa_hig.parent / "chamados_fotos").is_dir(),
                "editar_chamado deveria gravar foto_base64 e retornar rota /ponte-admin/chamado/foto",
            )
            ed_rem = ponte_muse.editar_chamado({"id": cid_foto, "foto": ""}, caminho=caixa_hig)
            ok(
                ed_rem["chamado"]["foto"] == ""
                and len(list((caixa_hig.parent / "chamados_fotos").glob("*"))) == 0,
                "editar_chamado com foto='' deveria remover foto e limpar arquivo local",
            )

            # Teste de chamado avulso /chamados/novo, DM quente auto-alta, promocao, cliente_id e contagem estrita
            res_novo = ponte_muse.criar_chamado_mercurio(
                {
                    "assunto": "Condicao Especial de Fim de Ano",
                    "categoria": "promocao",
                    "tipo_midia": "story",
                    "mensagem": "DM quente: cliente respondeu com interesse na promocao",
                    "cliente_id": 1,
                },
                caminho=caixa_hig,
            )
            ok(
                res_novo["ok"] is True
                and res_novo["chamado"]["categoria"] == "promocao"
                and res_novo["chamado"]["tipo_midia"] == "story"
                and res_novo["chamado"]["prioridade"] == "alta"
                and res_novo["chamado"]["cliente_id"] == 1,
                "criar_chamado_mercurio deveria suportar promocao, tipo_midia, cliente_id e subir DM quente para alta",
            )
            idx_cnt = ponte_muse.index_operacional(chamados_path=caixa_hig, pasta_drive=pasta)
            ok(
                idx_cnt["urgentes_abertos"] == 0
                and idx_cnt["prioritarios_abertos"] >= 1
                and "publicacoes_hoje" in idx_cnt
                and "atividades_hoje" in idx_cnt,
                "urgentes_abertos deve contar apenas 'urgente' (sem confundir com 'alta') e expor publicacoes_hoje/atividades_hoje",
            )

            # 15. Jogo do passe: chamado em resposta com acao + palacio_id regista
            # o passe; observado/informativo e comentar nunca contam.
            conn_p = db.connect(db.DB_PATH)
            try:
                tarefa_p = palacio.adicionar(
                    conn_p,
                    {"dia": "2026-12-09", "tipo": "tarefa", "texto": "tarefa do passe",
                     "pontos_base": 2, "dono_vez": "Raven"},
                )
                tid = tarefa_p["id"]
                ok(tarefa_p["pontos_total"] == 2.0, "tarefa do passe criada com base 2")

                # Sem palacio_id: nao ha passe, mesmo com acao pedida.
                sem_tarefa = ponte_muse.responder_chamado_mercurio(
                    {"em_resposta_a": "chm_origem", "acao_requerida": "Fazer X",
                     "assunto": "Resposta sem tarefa", "mensagem": "Vou fazer"},
                    caminho=caixa_hig,
                )
                ok(
                    sem_tarefa["ok"] is True and "passe" not in sem_tarefa,
                    "sem palacio_id nao devia registar passe",
                )
                ok(passes.passes_da_tarefa(conn_p, tid) == [], "sem passe sem palacio_id")

                # Com os 4 sinais: regista o passe e passa a vez.
                com_tarefa = ponte_muse.responder_chamado_mercurio(
                    {"em_resposta_a": "chm_origem", "acao_requerida": "Aplicar local",
                     "palacio_id": tid, "assunto": "Passe para a Raven",
                     "mensagem": "Passei a bola para ti"},
                    caminho=caixa_hig,
                )
                ok(
                    com_tarefa["ok"] is True and "passe" in com_tarefa,
                    "resposta com acao + palacio_id devia registar passe",
                )
                ok(
                    com_tarefa["passe"]["de"] == "Mercurio"
                    and com_tarefa["passe"]["para"] == "Raven"
                    and com_tarefa["passe"]["pontos"] == 0.25,
                    "passe com de/para e 0.25",
                )
                ok(passes.pontos_total(conn_p, tid) == 2.25, "pontos_total 2 + 0.25")
                item_p = palacio.atualizar(conn_p, tid, {"texto": "tarefa do passe"})
                ok(item_p["dono_vez"] == "Raven", "a vez passou para a Raven")

                # Observado (sem acao_requerida): nunca conta como passe.
                observado = ponte_muse.responder_chamado_mercurio(
                    {"em_resposta_a": com_tarefa["registrado"]["id"], "palacio_id": tid,
                     "assunto": "Observado", "mensagem": "Observado"},
                    caminho=caixa_hig,
                )
                ok(
                    observado["ok"] is True and "passe" not in observado,
                    "observado nunca devia registar passe",
                )
                ok(len(passes.passes_da_tarefa(conn_p, tid)) == 1, "observado nao soma passe")

                # Compositor do Radar: modo passar regista; modo comentar nao.
                pai = com_tarefa["registrado"]
                arg_passar = ponte_muse.argumentar_chamado(
                    {"id": pai["id"], "mensagem": "Faz tu", "modo": "passar",
                     "autor": "Raven", "acao_requerida": "Fazer o visual"},
                    caminho=caixa_hig,
                )
                ok(
                    arg_passar["ok"] is True and "passe" in arg_passar,
                    "argumentar modo passar devia registar passe",
                )
                ok(
                    arg_passar["passe"]["de"] == "Raven"
                    and arg_passar["passe"]["para"] == "Mercurio",
                    "passe do argumentar Raven -> Mercurio",
                )
                arg_comentar = ponte_muse.argumentar_chamado(
                    {"id": pai["id"], "mensagem": "Concordo", "modo": "comentar",
                     "autor": "Mercurio"},
                    caminho=caixa_hig,
                )
                ok(
                    arg_comentar["ok"] is True and "passe" not in arg_comentar,
                    "argumentar modo comentar nunca devia registar passe",
                )
                ok(len(passes.passes_da_tarefa(conn_p, tid)) == 2, "so dois passes registados")
                ok(passes.pontos_total(conn_p, tid) == 2.5, "pontos_total 2 + 0.25 + 0.25")
            finally:
                conn_p.close()

            # 16. cliente_publicacoes: ligar/desligar/listar via HTTP e a
            # transicao agendada -> publicada ao publicar o #ID.
            conn_b = db.connect(db.DB_PATH)
            try:
                cli_b = clientes.adicionar(conn_b, "Cliente Pub")
                pub_b = palacio.adicionar(
                    conn_b,
                    {"dia": "2026-12-09", "tipo": "publicacao", "texto": "Post pub",
                     "estado_post": "agendado"},
                )
                cid_b, pid_b = cli_b.id, pub_b["id"]
            finally:
                conn_b.close()
            cod, lig_b = _req(
                f"{base}/muse/cliente/publicacao/ligar",
                metodo="POST", token=token,
                corpo={"cliente_id": cid_b, "palacio_id": pid_b, "papel": "projeto"},
            )
            ok(
                cod == 200 and lig_b.get("ok") is True
                and lig_b["ligacao"]["estado"] == "agendada",
                "POST ligar devia criar a ligacao agendada",
            )
            cod, dup_b = _req(
                f"{base}/muse/cliente/publicacao/ligar",
                metodo="POST", token=token,
                corpo={"cliente_id": cid_b, "palacio_id": pid_b, "papel": "projeto"},
            )
            ok(cod == 400, "ligar a mesma tripla devia dar 400")
            cod, lista_b = _req(
                f"{base}/muse/cliente/publicacoes?id={cid_b}", token=token
            )
            ok(
                cod == 200 and len(lista_b.get("publicacoes", [])) == 1
                and lista_b["publicacoes"][0]["texto"] == "Post pub",
                "GET publicacoes do cliente devia trazer o #ID",
            )
            cod, pub_cli = _req(
                f"{base}/muse/cliente/publicacoes?palacio_id={pid_b}", token=token
            )
            ok(
                cod == 200 and len(pub_cli.get("clientes", [])) == 1
                and pub_cli["clientes"][0]["nome"] == "Cliente Pub",
                "GET publicacoes do #ID devia trazer o cliente",
            )
            cod, pub_upd = _req(
                f"{base}/muse/palacio/update",
                metodo="POST", token=token,
                corpo={"id": pid_b, "estado_post": "publicado"},
            )
            ok(cod == 200 and pub_upd.get("ok") is True, "POST palacio/update publicado")
            cod, lista_pub = _req(
                f"{base}/muse/cliente/publicacoes?id={cid_b}", token=token
            )
            ok(
                cod == 200
                and lista_pub["publicacoes"][0]["estado"] == "publicada",
                "publicar o #ID devia passar a ligacao a publicada",
            )
            cod, des_b = _req(
                f"{base}/muse/cliente/publicacao/desligar",
                metodo="POST", token=token,
                corpo={"cliente_id": cid_b, "palacio_id": pid_b},
            )
            ok(
                cod == 200 and des_b.get("ok") is True and des_b.get("removidas") == 1,
                "POST desligar devia remover a ligacao",
            )
            cod, lista_vazia = _req(
                f"{base}/muse/cliente/publicacoes?id={cid_b}", token=token
            )
            ok(
                cod == 200 and lista_vazia.get("publicacoes") == [],
                "depois de desligar nao devia haver ligacoes",
            )

            # 17. Classificacao de respostas: registar com classificacao e
            # classificar depois, via HTTP; enum fechado e travas.
            cod, resp_c = _req(
                f"{base}/muse/cliente/interacao",
                metodo="POST", token=token,
                corpo={
                    "cliente_id": cid_b, "tipo": "mensagem", "canal": "instagram",
                    "direcao": "chegou", "texto": "Gostei, tudo lindo!",
                    "classificacao": "sem_interesse",
                },
            )
            ok(
                cod == 200 and resp_c["interacao"]["classificacao"] == "sem_interesse",
                "POST interacao com classificacao devia guardar",
            )
            cod, resp_s = _req(
                f"{base}/muse/cliente/interacao",
                metodo="POST", token=token,
                corpo={
                    "cliente_id": cid_b, "tipo": "mensagem", "canal": "instagram",
                    "direcao": "chegou", "texto": "Vou pensar",
                },
            )
            ok(
                cod == 200 and resp_s["interacao"]["classificacao"] == "",
                "POST interacao sem classificacao fica ''",
            )
            cod, clas_c = _req(
                f"{base}/muse/cliente/interacao/classificar",
                metodo="POST", token=token,
                corpo={"id": resp_s["interacao"]["id"], "classificacao": "duvida"},
            )
            ok(
                cod == 200 and clas_c["interacao"]["classificacao"] == "duvida",
                "POST classificar devia classificar",
            )
            cod, clas_err = _req(
                f"{base}/muse/cliente/interacao/classificar",
                metodo="POST", token=token,
                corpo={"id": resp_s["interacao"]["id"], "classificacao": "talvez"},
            )
            ok(cod == 400, "classificacao invalida devia dar 400")
            cod, clas_saiu = _req(
                f"{base}/muse/cliente/interacao",
                metodo="POST", token=token,
                corpo={
                    "cliente_id": cid_b, "tipo": "mensagem", "canal": "instagram",
                    "direcao": "saiu", "texto": "Oi!",
                    "classificacao": "interessado",
                },
            )
            ok(cod == 400, "classificar 'saiu' devia dar 400")

            # 18. Blocos de cliente (§5): resumo com 8 blocos e um bloco via HTTP.
            # Um cliente em 'aguardando' que responde com interesse vai para
            # 'respondeu' (regra §6) e aparece no bloco com a classificacao.
            cod, novo_b = _req(
                f"{base}/muse/cliente/add",
                metodo="POST", token=token,
                corpo={"nome": "Cliente Bloco", "categoria": "novos_leads"},
            )
            ok(cod == 200 and novo_b.get("ok") is True, "POST cliente/add para o bloco")
            cid_bloco = novo_b["cliente"]["id"]
            cod, upd_b = _req(
                f"{base}/muse/cliente/update",
                metodo="POST", token=token,
                corpo={"id": cid_bloco, "situacao": "aguardando"},
            )
            ok(cod == 200 and upd_b["cliente"]["situacao"] == "aguardando", "cliente em aguardando")
            cod, resp_bloco = _req(
                f"{base}/muse/cliente/interacao",
                metodo="POST", token=token,
                corpo={
                    "cliente_id": cid_bloco, "tipo": "mensagem", "canal": "instagram",
                    "direcao": "chegou", "texto": "Quero fechar!",
                    "classificacao": "interessado",
                },
            )
            ok(
                cod == 200 and resp_bloco.get("situacao_nova") == "respondeu",
                "resposta com interesse devia mudar para respondeu",
            )
            cod, resumo_b = _req(f"{base}/muse/clientes/blocos", token=token)
            ok(
                cod == 200 and len(resumo_b.get("blocos", [])) == 8,
                "GET clientes/blocos devia trazer 8 blocos",
            )
            ok(
                resumo_b["totais"].get("responderam", 0) >= 1,
                "resumo devia contar os que responderam",
            )
            cod, bloco_b = _req(
                f"{base}/muse/clientes/blocos?bloco=responderam", token=token
            )
            ok(
                cod == 200 and bloco_b.get("bloco") == "responderam"
                and any(c["id"] == cid_bloco for c in bloco_b.get("clientes", [])),
                "GET bloco responderam devia trazer o cliente",
            )
            alvo_b = [c for c in bloco_b["clientes"] if c["id"] == cid_bloco]
            ok(
                alvo_b and alvo_b[0].get("ultima_classificacao") == "interessado",
                "responderam devia trazer a ultima_classificacao",
            )
            cod, bloco_err = _req(
                f"{base}/muse/clientes/blocos?bloco=nao_existe", token=token
            )
            ok(cod == 400, "bloco invalido devia dar 400")
        finally:
            srv.shutdown()
            srv.server_close()


if __name__ == "__main__":
    correr_testes()
    print(f"OK — {VERIFICACOES} verificacoes da Ponte Mercurio passaram.")
