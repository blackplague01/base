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
    from atendimento import chamados_store, clientes, db, palacio, passes, ponte_muse
else:
    from . import chamados_store, clientes, db, palacio, passes, ponte_muse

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
                painel_d.get("ok") is True and "placar_agentes" in painel_d and "debug_artes" not in painel_d,
                "painel_admin_dados padrao deveria devolver placar_agentes e omitir debug_artes no poll global",
            )
            painel_artes = ponte_muse.painel_admin_dados(
                chamados_path=caixa_hig,
                auditoria_path=pasta / "audit_vazio.log",
                incluir_artes=True,
            )
            ok(
                "debug_artes" in painel_artes and painel_artes["debug_artes"].get("ok") is True,
                "painel_admin_dados(incluir_artes=True) deveria devolver debug_artes sob demanda",
            )

            # Teste de fio misto no Radar: raiz resolvida + filha urgente aberta
            caixa_mista = pasta / "caixa_fio_misto.json"
            caixa_mista.write_text(
                json.dumps(
                    {
                        "mensagens": [
                            {
                                "id": "chm_raiz_fechada",
                                "quando": "2026-12-13T18:01:00+00:00",
                                "de": "Raven",
                                "para": "Mercurio",
                                "prioridade": "normal",
                                "categoria": "sistema",
                                "assunto": "Goblin frenesi: raiz ja consolidada",
                                "mensagem": "Consolidado.",
                                "resolvido": True,
                                "resolvido_em": "2026-12-13T18:20:00+00:00",
                                "resolvido_por": "Raven",
                            },
                            {
                                "id": "chm_filha_urgente",
                                "em_resposta_a": "chm_raiz_fechada",
                                "quando": "2026-12-13T19:34:00+00:00",
                                "de": "Marcus",
                                "para": "Mercurio",
                                "prioridade": "urgente",
                                "categoria": "sistema",
                                "assunto": "Re: Goblin frenesi",
                                "mensagem": "fechado resolveu?",
                                "resolvido": False,
                            },
                        ]
                    }
                ),
                encoding="utf-8",
            )
            painel_misto = ponte_muse.painel_admin_dados(
                chamados_path=caixa_mista,
                auditoria_path=pasta / "audit_vazio.log",
            )
            ok(
                painel_misto["urgentes_abertos"] == 1
                and painel_misto["prioritarios_abertos"] == 1
                and painel_misto["resolvidos_total"] == 1,
                "soma de abertos no Radar nao pode contar raiz resolvida como aberta (1 aberta, 1 resolvida)",
            )
            item_misto = painel_misto["urgentes_lista"][0]
            ok(
                item_misto["id"] == "chm_raiz_fechada"
                and item_misto["resolvido"] is True
                and item_misto["prioridade"] == "normal"
                and item_misto["_thread_prio_aberta"] == "urgente"
                and item_misto["_thread_abertos"] == 1
                and item_misto["_thread_resolvidos"] == 1
                and len(item_misto["_thread_pecas"]) == 1
                and item_misto["_thread_pecas"][0]["resolvido"] is False,
                "fio misto deve preservar raiz resolvida sem herdar prioridade vermelha e expor estado por peca",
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

            # 19. Fundo do post (#109): upload de fundo + montar com fundo
            # ligado ao #ID, em unidade sobre temp (sem tocar no acervo real).
            import base64 as _b64mod
            from io import BytesIO as _BytesIO19

            from PIL import Image as _Image19

            fundo_buf = _BytesIO19()
            _Image19.new("RGB", (800, 800), (122, 20, 20)).save(fundo_buf, format="PNG")
            matriz_dir = pasta / "matriz_teste"
            matriz_dir.mkdir(parents=True, exist_ok=True)
            matriz_img = _Image19.new("RGBA", (200, 200), (0, 0, 0, 0))
            for _x in range(50, 150):
                for _y in range(50, 150):
                    matriz_img.putpixel((_x, _y), (10, 10, 10, 255))
            matriz_img.save(matriz_dir / "matriz-teste.png")
            _fotos_orig = ponte_muse.CHAMADOS_FOTOS_PADRAO
            _pastas_orig = ponte_muse._pastas_artes_debug
            ponte_muse.CHAMADOS_FOTOS_PADRAO = pasta / "fotos_teste"
            ponte_muse._pastas_artes_debug = lambda *_a, **_k: {"teste": ("Teste", matriz_dir)}
            try:
                up_fundo = ponte_muse._guardar_fundo_upload(
                    {
                        "nome": "fundo-teste.png",
                        "base64": _b64mod.b64encode(fundo_buf.getvalue()).decode("ascii"),
                    }
                )
                ok(
                    up_fundo.get("ok") is True and up_fundo.get("nome") == "fundo-teste.png",
                    "upload de fundo devia guardar",
                )
                ok(
                    ponte_muse.MAX_ARTE_UPLOAD_BYTES == 12_000_000
                    and ponte_muse.MAX_ADMIN_BODY_BYTES >= 16_000_000,
                    "limite de upload devia ser 12 MB com corpo para base64",
                )
                ok(
                    (ponte_muse.CHAMADOS_FOTOS_PADRAO / "fundos" / "fundo-teste.png").is_file(),
                    "fundo devia ficar em chamados_fotos/fundos",
                )
                montado = ponte_muse._montar_composicao(
                    {
                        "grupo": "teste",
                        "nome": "matriz-teste.png",
                        "formato": "post",
                        "titulo": "Teste Fundo",
                        "fundo": "fundo-teste.png",
                    }
                )
                ok(
                    montado.get("arquivo", "").endswith("-post-fundo.png"),
                    "montar com fundo devia gerar -post-fundo.png",
                )
                arq_montado = ponte_muse.CHAMADOS_FOTOS_PADRAO / montado["arquivo"]
                ok(arq_montado.is_file(), "ficheiro montado com fundo devia existir")
                with _Image19.open(arq_montado) as img_m:
                    ok(img_m.size == (1408, 1760), "montado post devia ser 4:5 1408x1760")
                    ok(
                        img_m.convert("RGB").getpixel((8, 8)) == (122, 20, 20),
                        "canto devia ser a cor do fundo enviado",
                    )
                montado_papel = ponte_muse._montar_composicao(
                    {
                        "grupo": "teste",
                        "nome": "matriz-teste.png",
                        "formato": "post",
                        "titulo": "Teste Papel",
                    }
                )
                ok(
                    montado_papel.get("arquivo", "").endswith("-post-montado.png"),
                    "montar sem fundo devia manter -post-montado.png",
                )
                try:
                    ponte_muse._montar_composicao(
                        {
                            "grupo": "teste",
                            "nome": "matriz-teste.png",
                            "formato": "post",
                            "fundo": "nao-existe.png",
                        }
                    )
                    ok(False, "fundo inexistente devia dar ValueError")
                except ValueError:
                    ok(True, "fundo inexistente devia dar ValueError")
                conn_fundo = db.connect(db.DB_PATH)
                try:
                    pub_fundo = palacio.adicionar(
                        conn_fundo,
                        {
                            "dia": "2026-12-12",
                            "tipo": "publicacao",
                            "texto": "Post fundo teste",
                        },
                    )
                    pid_fundo = pub_fundo["id"]
                finally:
                    conn_fundo.close()
                montado_id = ponte_muse._montar_composicao(
                    {
                        "grupo": "teste",
                        "nome": "matriz-teste.png",
                        "formato": "story",
                        "titulo": "Teste Fundo",
                        "fundo": "fundo-teste.png",
                        "palacio_id": pid_fundo,
                        "papel": "capa",
                    }
                )
                ok(
                    montado_id.get("palacio_id") == pid_fundo,
                    "montar com palacio_id devia devolver o #ID",
                )
                conn_fundo2 = db.connect(db.DB_PATH)
                try:
                    lig_fundo = conn_fundo2.execute(
                        "SELECT nome, grupo, papel FROM publicacao_imagens WHERE palacio_id=? ORDER BY ordem LIMIT 1",
                        (pid_fundo,),
                    ).fetchone()
                finally:
                    conn_fundo2.close()
                ok(
                    lig_fundo is not None
                    and lig_fundo[0] == montado_id["arquivo"]
                    and lig_fundo[1] == "posts",
                    "final devia ficar ligado ao #ID como capa em posts",
                )
            finally:
                ponte_muse.CHAMADOS_FOTOS_PADRAO = _fotos_orig
                ponte_muse._pastas_artes_debug = _pastas_orig

            # 20. Apagar imagem (#90d): apaga da pasta; bloqueia ligada a #ID.
            pasta_apagar = pasta / "apagar_teste"
            pasta_apagar.mkdir(parents=True, exist_ok=True)
            (pasta_apagar / "fake.png").write_bytes(b"fake")
            _pastas_orig2 = ponte_muse._pastas_artes_debug
            ponte_muse._pastas_artes_debug = lambda *_a, **_k: {"teste": ("Teste", pasta_apagar)}
            try:
                res_ap = ponte_muse._apagar_arte({"grupo": "teste", "nome": "fake.png"})
                ok(
                    res_ap.get("ok") is True and not (pasta_apagar / "fake.png").exists(),
                    "apagar devia remover o ficheiro da pasta",
                )
                (pasta_apagar / "fake.png").write_bytes(b"fake")
                conn_ap = db.connect(db.DB_PATH)
                try:
                    pub_ap = palacio.adicionar(
                        conn_ap,
                        {"dia": "2026-12-12", "tipo": "publicacao", "texto": "Post apagar teste"},
                    )
                    conn_ap.execute(
                        "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
                        "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER NOT NULL,"
                        " ordem INTEGER NOT NULL DEFAULT 1, arte_numero INTEGER,"
                        " nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT 'posts',"
                        " papel TEXT NOT NULL DEFAULT 'capa', criado_em TEXT NOT NULL DEFAULT '')"
                    )
                    conn_ap.execute(
                        "INSERT INTO publicacao_imagens (palacio_id, ordem, nome, grupo, papel)"
                        " VALUES (?,1,'fake.png','teste','capa')",
                        (pub_ap["id"],),
                    )
                    conn_ap.commit()
                finally:
                    conn_ap.close()
                try:
                    ponte_muse._apagar_arte({"grupo": "teste", "nome": "fake.png"})
                    ok(False, "apagar imagem ligada devia ser bloqueado")
                except ValueError:
                    ok(True, "apagar imagem ligada devia ser bloqueado")
                ok(
                    (pasta_apagar / "fake.png").exists(),
                    "imagem ligada nao devia ser apagada",
                )
                try:
                    ponte_muse._apagar_arte({"grupo": "teste", "nome": "../fora.png"})
                    ok(False, "nome com caminho devia falhar (basename)")
                except ValueError:
                    ok(True, "nome com caminho devia falhar (basename)")
            finally:
                ponte_muse._pastas_artes_debug = _pastas_orig2

            # 21. Renomear ficheiro fisico + categoria (#90e2): pasta manda,
            # referencias no banco acompanham, colisao e recusada.
            pasta_renomear = pasta / "renomear_teste"
            pasta_renomear.mkdir(parents=True, exist_ok=True)
            (pasta_renomear / "img_2026_001.png").write_bytes(b"fake")
            (pasta_renomear / "outro.png").write_bytes(b"outro")
            _pastas_orig3 = ponte_muse._pastas_artes_debug
            ponte_muse._pastas_artes_debug = lambda *_a, **_k: {"teste": ("Teste", pasta_renomear)}
            try:
                conn_rn = db.connect(db.DB_PATH)
                try:
                    pub_rn = palacio.adicionar(
                        conn_rn,
                        {"dia": "2026-12-12", "tipo": "publicacao", "texto": "Post renomear teste"},
                    )
                    conn_rn.execute(
                        "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
                        "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER NOT NULL,"
                        " ordem INTEGER NOT NULL DEFAULT 1, arte_numero INTEGER,"
                        " nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT 'posts',"
                        " papel TEXT NOT NULL DEFAULT 'capa', criado_em TEXT NOT NULL DEFAULT '')"
                    )
                    conn_rn.execute(
                        "INSERT INTO publicacao_imagens (palacio_id, ordem, nome, grupo, papel)"
                        " VALUES (?,1,'img_2026_001.png','teste','capa')",
                        (pub_rn["id"],),
                    )
                    conn_rn.execute(
                        "CREATE TABLE IF NOT EXISTS arte_unidades_nome ("
                        "nome TEXT PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
                        " serie TEXT NOT NULL DEFAULT '', preco TEXT NOT NULL DEFAULT '',"
                        " arte_numero INTEGER, palacio_id INTEGER,"
                        " papel TEXT NOT NULL DEFAULT '', atualizado_em TEXT NOT NULL DEFAULT '')"
                    )
                    conn_rn.execute(
                        "INSERT INTO arte_unidades_nome (nome, titulo) VALUES ('img_2026_001.png','velho')"
                    )
                    conn_rn.commit()
                finally:
                    conn_rn.close()
                res_rn = ponte_muse._renomear_arte(
                    {
                        "grupo": "teste",
                        "nome_atual": "img_2026_001.png",
                        "nome_novo": "52_demonio_capela_cruzes.png",
                        "titulo": "Demonio da capela",
                        "serie": "Serie Principal",
                        "preco": "R$ 500",
                        "arte_numero": 52,
                    }
                )
                ok(
                    res_rn.get("ok") is True
                    and res_rn.get("renomeado") is True
                    and res_rn.get("nome") == "52_demonio_capela_cruzes.png",
                    "renomear devia devolver o nome novo",
                )
                ok(
                    (pasta_renomear / "52_demonio_capela_cruzes.png").is_file()
                    and not (pasta_renomear / "img_2026_001.png").exists(),
                    "ficheiro fisico devia ter o nome novo",
                )
                conn_rn2 = db.connect(db.DB_PATH)
                try:
                    lig_rn = conn_rn2.execute(
                        "SELECT nome FROM publicacao_imagens WHERE palacio_id=? ORDER BY ordem LIMIT 1",
                        (pub_rn["id"],),
                    ).fetchone()
                    uni_rn = conn_rn2.execute(
                        "SELECT titulo, serie, preco FROM arte_unidades_nome"
                        " WHERE nome='52_demonio_capela_cruzes.png'"
                    ).fetchone()
                    nome_rn = conn_rn2.execute(
                        "SELECT nome FROM arte_unidades_nome"
                        " WHERE nome='52_demonio_capela_cruzes.png'"
                    ).fetchone()
                finally:
                    conn_rn2.close()
                ok(
                    lig_rn is not None and lig_rn[0] == "52_demonio_capela_cruzes.png",
                    "ligacao devia apontar para o nome novo",
                )
                ok(
                    uni_rn is not None
                    and uni_rn[0] == "Demonio da capela"
                    and uni_rn[1] == "Serie Principal"
                    and uni_rn[2] == "R$ 500",
                    "categoria devia ficar guardada pela unidade por nome",
                )
                ok(
                    nome_rn is not None and nome_rn[0] == "52_demonio_capela_cruzes.png",
                    "unidade por nome devia acompanhar o renomear",
                )
                res_rn2 = ponte_muse._renomear_arte(
                    {
                        "grupo": "teste",
                        "nome_atual": "52_demonio_capela_cruzes.png",
                        "nome_novo": "52_demonio_capela_cruzes.png",
                        "titulo": "Demonio da capela (categoria)",
                    }
                )
                ok(
                    res_rn2.get("renomeado") is False,
                    "mesmo nome devia ser so categoria, sem renomear",
                )
                try:
                    ponte_muse._renomear_arte(
                        {
                            "grupo": "teste",
                            "nome_atual": "outro.png",
                            "nome_novo": "52_demonio_capela_cruzes.png",
                        }
                    )
                    ok(False, "colisao de nome devia ser recusada")
                except ValueError:
                    ok(True, "colisao de nome devia ser recusada")
                ok(
                    (pasta_renomear / "outro.png").exists(),
                    "ficheiro da colisao nao devia ser tocado",
                )
                res_int = ponte_muse._renomear_arte(
                    {
                        "grupo": "teste",
                        "nome_atual": "outro.png",
                        "nome_novo": "outro.png",
                        "palacio_id": pub_rn["id"],
                        "papel": "lamina",
                    }
                )
                ok(
                    res_int.get("palacio_id") == pub_rn["id"],
                    "renomear com #ID devia integrar ao post",
                )
                conn_rn4 = db.connect(db.DB_PATH)
                try:
                    lig_int = conn_rn4.execute(
                        "SELECT papel FROM publicacao_imagens WHERE palacio_id=? AND nome='outro.png'",
                        (pub_rn["id"],),
                    ).fetchone()
                finally:
                    conn_rn4.close()
                ok(
                    lig_int is not None and lig_int[0] == "lamina",
                    "integracao devia ligar como lamina",
                )
                ponte_muse._renomear_arte(
                    {
                        "grupo": "teste",
                        "nome_atual": "outro.png",
                        "nome_novo": "outro.png",
                        "finalidade": "textura",
                    }
                )
                conn_rn3 = db.connect(db.DB_PATH)
                try:
                    tipo_rn = conn_rn3.execute(
                        "SELECT finalidade FROM arte_unidades_nome WHERE nome='outro.png'"
                    ).fetchone()
                finally:
                    conn_rn3.close()
                ok(
                    tipo_rn is not None and tipo_rn[0] == "textura",
                    "categoria textura devia ficar guardada",
                )
                (pasta_renomear / "stale.png").write_bytes(b"x")
                conn_rn6 = db.connect(db.DB_PATH)
                try:
                    conn_rn6.execute(
                        "INSERT OR REPLACE INTO arte_unidades_nome(nome,titulo,palacio_id)"
                        " VALUES ('stale.png','x',?)",
                        (pub_rn["id"],),
                    )
                    conn_rn6.commit()
                finally:
                    conn_rn6.close()
                res_ap3 = ponte_muse._apagar_arte({"grupo": "teste", "nome": "stale.png"})
                ok(
                    res_ap3.get("ok") is True and not (pasta_renomear / "stale.png").exists(),
                    "residuo de unidade nao devia bloquear apagar sem ligacao",
                )
            finally:
                ponte_muse._pastas_artes_debug = _pastas_orig3

            # 22. Distribuicao das pilhas: pasta de origem nao e post.
            dados22 = ponte_muse.debug_artes_dados()
            for _p22 in dados22.get("pilhas") or []:
                if _p22.get("chave") in ("previas", "flash", "curadoria", "recortes"):
                    ok(
                        _p22.get("tipo") == "colecao",
                        "pilha de pasta de origem devia ser colecao, nao post",
                    )
            ok(
                all((_sp.get("rotulo") or "").strip() for _sp in dados22.get("subpilhas") or []),
                "toda a subpila devia ter rotulo",
            )
            for _cp22 in dados22.get("pilhas") or []:
                if _cp22.get("tipo") == "campanha":
                    ok(
                        _cp22.get("campanha_id") == 96,
                        "pilha de campanha guardada devia trazer o #96",
                    )
            _vinc22 = ponte_muse._vinculos_publicacao()
            ok(
                all(
                    "estado_post" in v and "dia" in v
                    for _lst22 in _vinc22.values()
                    for v in _lst22
                ),
                "vinculos deviam trazer dia/estado do post",
            )
            _pubs22 = [
                it22.get("pub")
                for _g22 in (dados22.get("grupos") or {}).values()
                for it22 in (_g22.get("itens") or [])
                if it22.get("pub")
            ]
            ok(
                _pubs22 and all("estado_post" in _pb22 and "dia" in _pb22 for _pb22 in _pubs22),
                "itens ligados deviam trazer pub com dia/estado",
            )
            for _sp22 in dados22.get("subpilhas") or []:
                _pids22 = set(_sp22.get("palacio_ids") or [])
                if not _pids22:
                    continue
                for _p22b in dados22.get("pilhas") or []:
                    if _p22b.get("tipo") not in ("campanha", "minha"):
                        continue
                    _pids_p22 = {
                        it.get("palacio_id")
                        for it in _p22b.get("itens") or []
                        if it.get("palacio_id") is not None
                    }
                    if _pids22 & _pids_p22:
                        ok(
                            _p22b.get("chave") in (_sp22.get("pais") or []),
                            "subpila ligada por #ID devia ter a pilha nos pais",
                        )

            # 23. Copiar imagem + grupo fundos na listagem (#90o2).
            dados23 = ponte_muse.debug_artes_dados()
            ok(
                "fundos" in (dados23.get("grupos") or {}),
                "listagem devia trazer o grupo fundos",
            )
            pasta_copiar = pasta / "copiar_teste"
            pasta_copiar.mkdir(parents=True, exist_ok=True)
            (pasta_copiar / "orig.png").write_bytes(b"fake")
            _pastas_orig4 = ponte_muse._pastas_artes_debug
            ponte_muse._pastas_artes_debug = lambda *_a, **_k: {"teste": ("Teste", pasta_copiar)}
            try:
                res_cp = ponte_muse._copiar_arte({"grupo": "teste", "nome": "orig.png"})
                ok(
                    res_cp.get("ok") is True
                    and res_cp.get("nome") == "orig_copia.png"
                    and (pasta_copiar / "orig_copia.png").is_file()
                    and (pasta_copiar / "orig.png").is_file(),
                    "copiar devia duplicar sem tocar no original",
                )
            finally:
                ponte_muse._pastas_artes_debug = _pastas_orig4

            # 24. Hierarquia Palco: acervo so aceita .png e vincular_campanha aninha posts.
            pasta_acervo24 = pasta / "acervo24"
            pasta_acervo24.mkdir(parents=True, exist_ok=True)
            (pasta_acervo24 / "01_matriz.png").write_bytes(b"png")
            (pasta_acervo24 / "fundo_intruso.jpg").write_bytes(b"jpg")
            _pastas_orig5 = ponte_muse._pastas_artes_debug
            ponte_muse._pastas_artes_debug = lambda *_a, **_k: {"acervo": ("Acervo PNG", pasta_acervo24)}
            try:
                dados24 = ponte_muse.debug_artes_dados()
                nomes24 = [it["nome"] for it in (dados24.get("grupos", {}).get("acervo", {}).get("itens") or [])]
                ok(
                    "01_matriz.png" in nomes24 and "fundo_intruso.jpg" not in nomes24,
                    "acervo devia filtrar apenas matrizes .png",
                )
            finally:
                ponte_muse._pastas_artes_debug = _pastas_orig5

            conn_c24 = db.connect(db.DB_PATH)
            try:
                camp24 = palacio.adicionar(
                    conn_c24,
                    {"dia": "2026-12-12", "tipo": "campanha", "texto": "Campanha Teste 24"},
                )
                post24 = palacio.adicionar(
                    conn_c24,
                    {"dia": "2026-12-12", "tipo": "publicacao", "texto": "Post Teste 24"},
                )
            finally:
                conn_c24.close()
            res_vc24 = ponte_muse._guardar_unidade_arte(
                {"acao": "vincular_campanha", "campanha_id": camp24["id"], "palacio_ids": [post24["id"]]}
            )
            ok(
                res_vc24.get("ok") is True and post24["id"] in (res_vc24.get("palacio_ids") or []),
                "vincular_campanha devia aninhar a publicacao na campanha",
            )
            conn_c24b = db.connect(db.DB_PATH)
            try:
                row_vc24 = conn_c24b.execute(
                    "SELECT subtarefa_de FROM palacio_itens WHERE id = ?", (post24["id"],)
                ).fetchone()
                ok(
                    row_vc24 is not None and row_vc24[0] == camp24["id"],
                    "subtarefa_de da publicacao devia apontar para a campanha",
                )
            finally:
                conn_c24b.close()
        finally:
            srv.shutdown()
            srv.server_close()


def testar_higiene_arquivo() -> None:
    """Arquivar resolvidos >5 dias (higiene 13/12): move sem apagar; abertos ficam."""
    import datetime as _dtm

    with tempfile.TemporaryDirectory() as tmp:
        pasta = Path(tmp)
        canal = pasta / "canal_chamados_mercurio.json"
        msgs = [
            {"id": "velho_resolvido", "quando": "2026-12-01T10:00:00+00:00",
             "resolvido": True, "de": "Mercurio", "para": "Raven", "assunto": "velho"},
            {"id": "recente_resolvido", "quando": "2026-12-12T10:00:00+00:00",
             "resolvido": True, "de": "Mercurio", "para": "Raven", "assunto": "recente"},
            {"id": "velho_aberto", "quando": "2026-12-01T10:00:00+00:00",
             "resolvido": False, "de": "Mercurio", "para": "Raven", "assunto": "aberto antigo"},
        ]
        canal.write_text(json.dumps({"mensagens": msgs}), encoding="utf-8")
        agora = _dtm.datetime(2026, 12, 13, 12, 0, tzinfo=_dtm.timezone.utc)
        r = ponte_muse.arquivar_resolvidos_antigos(dias=5, caminho=canal, agora=agora)
        ok(r["movidos"] == 1, "so o resolvido velho arquiva")
        quente = json.loads(canal.read_text(encoding="utf-8"))
        ids_quente = [m["id"] for m in quente["mensagens"]]
        ok(
            "velho_resolvido" not in ids_quente
            and "velho_aberto" in ids_quente
            and "recente_resolvido" in ids_quente,
            "quente guarda recentes e abertos velhos",
        )
        arq = json.loads((pasta / "canal_arquivo.json").read_text(encoding="utf-8"))
        ok(
            [m["id"] for m in arq["arquivados"]] == ["velho_resolvido"],
            "arquivo irmao consultavel com o id preservado",
        )
        ok(
            any(p.name.startswith("canal_chamados_mercurio.bak-") for p in pasta.iterdir()),
            "backup do quente antes de mexer",
        )
        r2 = ponte_muse.arquivar_resolvidos_antigos(dias=5, caminho=canal, agora=agora)
        ok(r2["movidos"] == 0, "segunda varredura no mesmo dia nao move nada")



def testar_ponte_goblin_dialogo() -> None:
    import ponte_goblin

    with tempfile.TemporaryDirectory(prefix="ponte-goblin-") as tmp:
        prefs = Path(tmp) / "prefs.json"
        prefs.write_text(json.dumps({"goblin": {"dialogo_ponte_ativo": True}}), encoding="utf-8")
        ponte_goblin._HISTORICO_CHAMADAS.clear()
        ponte_goblin._EM_CURSO.clear()

        # 1) Chamador invalido -> 403
        st, body, _ = ponte_goblin.executar_dialogo({"chamador": "estranho", "mensagem": "oi"}, prefs_path=prefs)
        ok(st == 403 and body.get("ok") is False, "chamador estranho bloqueado com 403")

        # 2) Mensagem vazia -> 400
        st, body, _ = ponte_goblin.executar_dialogo({"chamador": "cao", "mensagem": "  "}, prefs_path=prefs)
        ok(st == 400 and body.get("ok") is False, "mensagem vazia rejeitada com 400")

        # 3) Rota desligada -> 503
        prefs.write_text(json.dumps({"goblin": {"dialogo_ponte_ativo": False}}), encoding="utf-8")
        st, body, _ = ponte_goblin.executar_dialogo({"chamador": "cao", "mensagem": "oi"}, prefs_path=prefs)
        ok(st == 503 and body.get("ok") is False, "chave desligada bloqueia com 503")
        prefs.write_text(json.dumps({"goblin": {"dialogo_ponte_ativo": True}}), encoding="utf-8")

        # 4) Cerca aplicada em /oi (libera tamanho mas NUNCA PII) e corta ID/ISO/bloco
        def _fake_oi(_m, _h, _t):
            return (
                "Do meu pulso (batida #1 das 2026-12-14T10:00:00+00:00, sem provider): "
                + ("Item #54 pendente. " * 22)
                + "Cliente @zyer_dna ficha 44 chm_1797251411_e92d29",
                "hub_ok",
            )

        st, body, _ = ponte_goblin.executar_dialogo(
            {"chamador": "cao", "mensagem": "/oi"}, prefs_path=prefs, perguntar_fn=_fake_oi
        )
        ok(st == 200 and body.get("ok") is True, "/oi na rota responde 200")
        resp_oi = body.get("resposta") or ""
        ok("@zyer_dna" not in resp_oi and "ficha 44" not in resp_oi, "/oi na rota NUNCA libera PII")
        ok("chm_1797251411_e92d29" not in resp_oi and "#54" in resp_oi, "rota corta ID cru e preserva #54")
        ok("Do meu pulso" not in resp_oi and "2026-12-14T" not in resp_oi, "rota corta cabecalho pulso e ISO")

        # 5) Rate-limit por chamador -> 429 apos RATE_LIMIT_POR_MIN
        ponte_goblin._HISTORICO_CHAMADAS.clear()
        def _fake_ok(_m, _h, _t):
            return "Da lua nada consta no retrato; sigo de vigia.", "hub_ok"
        for _i in range(ponte_goblin.RATE_LIMIT_POR_MIN):
            st_i, _, _ = ponte_goblin.executar_dialogo(
                {"chamador": "mercurio", "mensagem": "e a lua?"}, prefs_path=prefs, perguntar_fn=_fake_ok
            )
            ok(st_i == 200, "dentro do limite de taxa passa")
        st_lim, _, _ = ponte_goblin.executar_dialogo(
            {"chamador": "mercurio", "mensagem": "e a lua?"}, prefs_path=prefs, perguntar_fn=_fake_ok
        )
        ok(st_lim == 429, "excesso de chamadas no minuto devolve 429")
        ponte_goblin._HISTORICO_CHAMADAS.clear()


def testar_enriquecer_mesa() -> None:
    import datetime as _dt
    from atendimento import chamados_higiene as ch

    with tempfile.TemporaryDirectory(prefix="mesa-filtros-") as tmp:
        inv_p = Path(tmp) / "inv.json"
        agora = _dt.datetime(2026, 12, 14, 15, 0, tzinfo=_dt.timezone.utc)
        inv_p.write_text(
            json.dumps({
                "invocacoes": [
                    {
                        "id": "inv_1",
                        "fio_id": "chm_exec",
                        "estado": "em_curso",
                        "citado": "Raven",
                        "pegou_em": "2026-12-14T14:48:00+00:00",
                        "lease_expira_em": "2026-12-14T15:30:00+00:00",
                    }
                ]
            }),
            encoding="utf-8",
        )
        msgs = [
            {"id": "chm_cao", "de": "Mercurio", "para": "Raven", "assunto": "Cão — ajuste filtros Mesa", "categoria": "geral", "resolvido": False},
            {"id": "chm_exec", "de": "Mercurio", "para": "Raven", "assunto": "Campanha fim de ano", "categoria": "campanha", "resolvido": False},
            {"id": "chm_aguard", "de": "Raven", "para": "Marcus", "assunto": "Aguardando aval do Marcus para post", "categoria": "post", "resolvido": False},
            {"id": "chm_fech", "de": "Raven", "para": "Mercurio", "assunto": "Projeto nova rota", "categoria": "sistema", "resolvido": True, "resolvido_por": "Raven"},
        ]
        res = ch.enriquecer_chamados_mesa(msgs, inv_path=inv_p, agora=agora)
        por_id = {x["id"]: x for x in res}
        ok(por_id["chm_cao"]["de_efetivo"] == "Cão", "Cao reconhecida como dono proprio")
        ok(por_id["chm_cao"]["tipo_mesa"] == "ajuste" and por_id["chm_cao"]["estado_mesa"] == "aberto", "ajuste aberto classificado")
        ok(por_id["chm_exec"]["estado_mesa"] == "em_execucao" and por_id["chm_exec"]["executando_por"] == "Raven" and por_id["chm_exec"]["executando_min"] == 12, "lease em execucao com minutos vivos")
        ok(por_id["chm_exec"]["tipo_mesa"] == "campanha", "tipo campanha classificado")
        ok(por_id["chm_aguard"]["estado_mesa"] == "aguardando" and por_id["chm_aguard"]["aguardando_quem"] == "aguardando Marcus", "aguardando Marcus classificado")
        ok(por_id["chm_aguard"]["tipo_mesa"] == "post", "tipo post classificado")
        ok(por_id["chm_fech"]["estado_mesa"] == "fechado" and por_id["chm_fech"]["fechado_por"] == "Raven" and por_id["chm_fech"]["tipo_mesa"] == "projeto", "fechado + tipo projeto")


def testar_rastreio_sino_goblin() -> None:
    import datetime as _dt
    from atendimento import chamados_higiene as ch

    with tempfile.TemporaryDirectory(prefix="sino-rast-") as tmp:
        inv_p = Path(tmp) / "inv.json"
        agora = _dt.datetime(2026, 12, 14, 16, 0, tzinfo=_dt.timezone.utc)
        inv_p.write_text(json.dumps({"invocacoes": []}), encoding="utf-8")

        m1 = [{"id": "chm_proj1", "de": "Raven", "para": "Cão", "assunto": "Animação Goblin no sino", "resolvido": False, "visto_por": {"Goblin": "2026-12-14T15:50:00+00:00"}}]
        mapa1, mud1 = ch.rastrear_chamados_vistos_goblin(m1, {}, inv_path=inv_p, agora=agora)
        ok(mapa1.get("chm_proj1") == "aberto" and mud1 == [], "1a batida so regista estado inicial sem alarme falso")

        # Transicao para em_execucao via lease
        inv_p.write_text(json.dumps({"invocacoes": [{"id": "inv_x", "fio_id": "chm_proj1", "estado": "em_curso", "citado": "Raven", "pegou_em": "2026-12-14T15:55:00+00:00", "lease_expira_em": "2026-12-14T16:30:00+00:00"}]}), encoding="utf-8")
        mapa2, mud2 = ch.rastrear_chamados_vistos_goblin(m1, mapa1, inv_path=inv_p, agora=agora)
        ok(mapa2.get("chm_proj1") == "em_execucao" and len(mud2) == 1 and "entrou em execução (Raven)" in mud2[0], "avisa entrada em execucao")

        # Transicao para fechado
        m2 = [{**m1[0], "resolvido": True, "resolvido_por": "Cão"}]
        mapa3, mud3 = ch.rastrear_chamados_vistos_goblin(m2, mapa2, inv_path=inv_p, agora=agora)
        ok(mapa3.get("chm_proj1") == "fechado" and len(mud3) == 1 and "foi fechado por Cão" in mud3[0], "avisa fechamento por quem fechou")

        # Batida seguinte sem mudanca -> lista vazia
        _, mud4 = ch.rastrear_chamados_vistos_goblin(m2, mapa3, inv_path=inv_p, agora=agora)
        ok(mud4 == [], "batida sem mudanca nao repete alerta")

        # Reaberto (Cao, 14/12): fechado->aberto reage 1x como regressao e guarda o estado
        inv_p.write_text(json.dumps({"invocacoes": []}), encoding="utf-8")
        m3 = [{**m1[0], "resolvido": False}]
        mapa4, mud5 = ch.rastrear_chamados_vistos_goblin(m3, mapa3, inv_path=inv_p, agora=agora)
        ok(mapa4.get("chm_proj1") == "reaberto" and len(mud5) == 1 and "reabriu após fechado (regressão)" in mud5[0], "fechado->reaberto reage 1 vez como regressao")
        mapa5, mud6 = ch.rastrear_chamados_vistos_goblin(m3, mapa4, inv_path=inv_p, agora=agora)
        ok(mapa5.get("chm_proj1") == "reaberto" and mud6 == [], "reaberto sem mudanca nao repete alerta")

        # Reaberto -> em_execucao volta ao fluxo normal com anuncio proprio
        inv_p.write_text(json.dumps({"invocacoes": [{"id": "inv_x", "fio_id": "chm_proj1", "estado": "em_curso", "citado": "Raven", "pegou_em": "2026-12-14T15:55:00+00:00", "lease_expira_em": "2026-12-14T16:30:00+00:00"}]}), encoding="utf-8")
        mapa6, mud7 = ch.rastrear_chamados_vistos_goblin(m3, mapa5, inv_path=inv_p, agora=agora)
        ok(mapa6.get("chm_proj1") == "em_execucao" and len(mud7) == 1 and "entrou em execução (Raven)" in mud7[0], "reaberto->em_execucao volta ao fluxo")


def testar_sino_destilacao_contexto() -> None:
    from atendimento import chamados_higiene as ch

    with tempfile.TemporaryDirectory(prefix="sino-dest-") as tmp:
        canal = Path(tmp) / "canal.json"
        lac = Path(tmp) / "lacunas.json"
        canal.write_text(
            json.dumps({
                "mensagens": [
                    {
                        "id": "msg_1797264339_f45245",
                        "de": "Mercurio",
                        "para": "Raven",
                        "categoria": "sistema",
                        "assunto": "Cao: regra de fecho — cliente @zyer_dna nao vaza",
                        "acao_requerida": "Compilar regra de fecho",
                        "resolvido": False,
                    }
                ]
            }),
            encoding="utf-8",
        )
        res = ch.marcar_visto_goblin(
            {"id": "msg_1797264339_f45245", "modo": "acompanhando"},
            chamados_path=canal,
            lacunas_path=lac,
        )
        ok(res.get("ok") is True and res.get("modo") == "acompanhando", "modo acompanhando gravado")
        ok(res.get("lacuna_gravada") is True, "contexto estruturado gravado na fila de lacunas")
        ld = json.loads(lac.read_text(encoding="utf-8"))
        item_l = (ld.get("lacunas") or [{}])[0]
        ok(item_l.get("codigo") == "#f45245" and item_l.get("dono") == "Cão" and item_l.get("responsavel") == "Raven", "codigo/dono/responsavel estruturados")
        ok("@zyer_dna" not in str(item_l.get("pergunta") or ""), "contexto de destilacao sanitizado sem PII")


def testar_regra_fecho_cao() -> None:
    from atendimento import chamados_higiene as ch

    ok(ch.deve_nascer_resolvido({"assunto": "Observado — rotina do meio-dia 14/12", "acao_requerida": ""}), "relato Observado sem acao nasce resolvido")
    ok(ch.deve_nascer_resolvido({"assunto": "Re: lote 5 - fecho Raven", "em_resposta_a": "msg_1", "acao_requerida": ""}), "resposta de fecho sem acao nasce resolvida")
    ok(not ch.deve_nascer_resolvido({"assunto": "Observado — precisa ajuste", "acao_requerida": "Corrigir X"}), "com acao_requerida continua aberto")

def testar_espelho_imagens_palco() -> None:
    import hashlib as _hashlib

    with tempfile.TemporaryDirectory(prefix="espelho-palco-") as tmp:
        pasta = Path(tmp)
        drive = pasta / "drive_mercurio"
        fotos = pasta / "fotos"
        (drive / "01 - Raven para Mercurio").mkdir(parents=True)
        fotos.mkdir(parents=True)
        db_orig = db.DB_PATH
        drive_orig = ponte_muse.DRIVE_MERCURIO_PADRAO
        fotos_orig = ponte_muse.CHAMADOS_FOTOS_PADRAO
        try:
            db.DB_PATH = pasta / "teste_palco_drive.db"
            ponte_muse.DRIVE_MERCURIO_PADRAO = drive
            ponte_muse.CHAMADOS_FOTOS_PADRAO = fotos

            story = b"PNG-STORY-18-12"
            carrossel = b"PNG-CARROSSEL-2"
            legado = b"WEBP-LEGADO"
            (fotos / "story-18-12-01-capa.png").write_bytes(story)
            (fotos / "carrossel-46-02-espantalho.png").write_bytes(carrossel)
            (fotos / "story-legado.webp").write_bytes(legado)
            (fotos / "orfao.png").write_bytes(b"ORFAO")

            with db.connect() as con:
                ponte_muse._garantir_tabelas_unidade(con)
                item_a = palacio.adicionar(
                    con,
                    {
                        "dia": "2026-12-18", "hora": "10:00", "tipo": "publicacao",
                        "texto": "Story 18/12", "formato": "story",
                        "estado_post": "planejado",
                        "foto": "/ponte-admin/chamado/foto?arq=story-18-12-01-capa.png",
                    },
                )
                item_b = palacio.adicionar(
                    con,
                    {
                        "dia": "2026-12-09", "hora": "12:00", "tipo": "publicacao",
                        "texto": "Story legado", "formato": "story",
                        "estado_post": "publicado",
                        "foto": "/ponte-admin/chamado/foto?arq=story-legado.webp",
                    },
                )
                item_c = palacio.adicionar(
                    con,
                    {
                        "dia": "2026-12-26", "hora": "12:00", "tipo": "publicacao",
                        "texto": "Carrossel", "formato": "carrossel",
                        "estado_post": "planejado",
                    },
                )
                item_d = palacio.adicionar(
                    con,
                    {
                        "dia": "2026-12-09", "hora": "15:21", "tipo": "publicacao",
                        "texto": "Externo", "formato": "story",
                        "estado_post": "publicado",
                        "foto": "https://example.com/foto.webp?x=1",
                    },
                )
                con.execute(
                    "INSERT INTO publicacao_imagens (palacio_id, ordem, nome, grupo, papel, criado_em)"
                    " VALUES (?,?,?,?,?,?)",
                    (item_a["id"], 1, "story-18-12-01-capa.png", "posts", "capa", db.iso()),
                )
                con.execute(
                    "INSERT INTO publicacao_imagens (palacio_id, ordem, nome, grupo, papel, criado_em)"
                    " VALUES (?,?,?,?,?,?)",
                    (item_c["id"], 1, "carrossel-46-02-espantalho.png", "posts", "lamina", db.iso()),
                )
                con.execute(
                    "INSERT INTO publicacao_imagens (palacio_id, ordem, nome, grupo, papel, criado_em)"
                    " VALUES (?,?,?,?,?,?)",
                    (item_c["id"], 2, "ausente-local.png", "posts", "lamina", db.iso()),
                )
                con.execute(
                    "INSERT INTO publicacao_imagens (palacio_id, ordem, nome, grupo, papel, criado_em)"
                    " VALUES (?,?,?,?,?,?)",
                    (99999, 1, "orfao.png", "posts", "capa", db.iso()),
                )
                con.commit()

            r1 = ponte_muse.gerar_manifesto_entregas(drive)
            palco = drive / "01 - Raven para Mercurio" / "publicacoes" / "palco"
            palco_entrega = drive / "02 - Mercurio para Raven" / "publicacoes" / "palco"
            manifesto_palco = palco / "manifesto_imagens_palco.json"
            manifesto_palco_entrega = palco_entrega / "manifesto_imagens_palco.json"
            manifesto_entregas = drive / "01 - Raven para Mercurio" / "manifesto_entregas.json"
            ok(r1["ok"] is True and manifesto_palco.is_file(), "espelho deveria gerar manifesto no Drive")
            ok(
                manifesto_palco_entrega.is_file()
                and r1["imagens_palco"]["pasta_entrega"] == "02 - Mercurio para Raven/publicacoes/palco",
                "entrega 02 devia ter o mesmo manifesto e constar no resumo",
            )
            ok(r1["imagens_palco"]["total_arquivos"] == 3, "3 imagens locais deviam ser espelhadas")
            ok(r1["imagens_palco"]["total_itens"] == 4, "4 itens ativos com imagem local")
            ok(r1["imagens_palco"]["ausentes"] == 1, "1 ausente local devia ser registado")
            ok(r1["imagens_palco"]["externos"] == 1, "1 URL externa devia ser registada")
            for nome in ("story-18-12-01-capa.png", "carrossel-46-02-espantalho.png", "story-legado.webp"):
                ok(
                    (palco / nome).is_file()
                    and (palco_entrega / nome).is_file()
                    and (palco_entrega / nome).read_bytes() == (palco / nome).read_bytes(),
                    f"{nome} deveria estar no Drive em 01 e 02 com os mesmos bytes",
                )
            ok(not (palco / "orfao.png").exists(), "linha orfa de publicacao_imagens nao devia ser espelhada")
            ok(not (palco / "ausente-local.png").exists(), "ausente local nao devia criar ficheiro")
            ok(
                any(e.get("nome") == "publicacoes/palco/story-18-12-01-capa.png" for e in r1["entregas"]),
                "manifesto_entregas deveria listar imagens de publicacoes/palco",
            )

            mp = json.loads(manifesto_palco.read_text(encoding="utf-8"))
            mp_entrega = json.loads(manifesto_palco_entrega.read_text(encoding="utf-8"))
            ok(
                mp == mp_entrega and mp["pasta"] == "01 - Raven para Mercurio/publicacoes/palco",
                "manifesto da entrega 02 devia ser identico ao do arquivo 01",
            )
            ok(mp["ok"] is True and mp["total_arquivos"] == 3 and len(mp["itens"]) == 4, "manifesto palco estrutural")
            arqs = {a["arquivo"]: a for a in mp["arquivos"]}
            ok(
                arqs["story-18-12-01-capa.png"]["md5"] == _hashlib.md5(story).hexdigest()
                and arqs["story-18-12-01-capa.png"]["bytes"] == len(story),
                "manifesto palco deveria guardar bytes e md5",
            )
            item_legado = next(i for i in mp["itens"] if i["palacio_id"] == item_b["id"])
            ok(
                item_legado["arquivo"] == "story-legado.webp"
                and item_legado["ordem"] == 1 and item_legado["papel"] == "capa"
                and item_legado["grupo"] == "posts",
                "fallback de palacio_itens.foto sem publicacao_imagens devia entrar como capa",
            )
            ok(
                [a["arquivo"] for a in mp["ausentes"]] == ["ausente-local.png"]
                and mp["externos"][0]["palacio_id"] == item_d["id"],
                "ausentes e externos deveriam constar no manifesto",
            )

            r2 = ponte_muse.espelhar_imagens_palco_no_drive(drive)
            ok(
                r2["copiados"] == [] and r2["alterados"] == [] and r2["inalterados"] == 3
                and r2["manifesto_escrito"] is False,
                "segunda sincronizacao devia ser idempotente",
            )
            m_antes = json.loads(manifesto_entregas.read_text(encoding="utf-8"))
            r2_ent = ponte_muse.gerar_manifesto_entregas(drive)
            m_depois = json.loads(manifesto_entregas.read_text(encoding="utf-8"))
            ok(
                r2_ent["total_entregas"] == 3
                and m_antes.get("gerado_em") == m_depois.get("gerado_em"),
                "manifesto_entregas nao devia ser reescrito sem mudancas",
            )

            (palco / "carrossel-46-02-espantalho.png").write_bytes(b"corrompido")
            r3 = ponte_muse.espelhar_imagens_palco_no_drive(drive)
            ok(
                r3["alterados"] == ["carrossel-46-02-espantalho.png"]
                and r3["copiados"] == [] and r3["inalterados"] == 2
                and (palco / "carrossel-46-02-espantalho.png").read_bytes() == carrossel,
                "destino corrompido devia ser restaurado pelo md5",
            )

            (palco_entrega / "story-legado.webp").write_bytes(b"corrompido-02")
            r3b = ponte_muse.espelhar_imagens_palco_no_drive(drive)
            ok(
                r3b["alterados"] == ["story-legado.webp"]
                and (palco_entrega / "story-legado.webp").read_bytes() == legado,
                "destino corrompido na entrega 02 devia ser restaurado pelo md5",
            )

            r4 = ponte_muse.espelhar_imagens_palco_no_drive(pasta / "drive_ausente")
            ok(
                r4["drive_montado"] is False and r4["total_arquivos"] == 0
                and r4["erros"] == []
                and "pasta_entrega" in r4 and "manifesto_entrega" in r4,
                "Drive ausente nao pode falhar nem copiar",
            )
        finally:
            db.DB_PATH = db_orig
            ponte_muse.DRIVE_MERCURIO_PADRAO = drive_orig
            ponte_muse.CHAMADOS_FOTOS_PADRAO = fotos_orig


def testar_hora_local_atividades() -> None:
    ok(
        chamados_store._dia_hora_local("2026-12-15T18:01:00+00:00") == ("2026-12-15", "15:01"),
        "UTC +00:00 deve virar hora de America/Sao_Paulo nas atividades",
    )
    ok(
        chamados_store._dia_hora_local("2026-12-15T18:01:00Z") == ("2026-12-15", "15:01"),
        "sufixo Z deve converter igual",
    )
    ok(
        chamados_store._dia_hora_local("2026-12-15T15:01:00") == ("2026-12-15", "15:01"),
        "timestamp naive conta como hora local (formato historico)",
    )
    ok(
        chamados_store._dia_hora_local("2026-12-15T01:30:00+00:00") == ("2026-12-14", "22:30"),
        "virada de dia UTC->local deve ajustar a data junto",
    )


if __name__ == "__main__":
    testar_higiene_arquivo()
    testar_ponte_goblin_dialogo()
    testar_enriquecer_mesa()
    testar_rastreio_sino_goblin()
    testar_sino_destilacao_contexto()
    testar_regra_fecho_cao()
    testar_espelho_imagens_palco()
    testar_hora_local_atividades()
    correr_testes()
    print(f"OK — {VERIFICACOES} verificacoes da Ponte Mercurio passaram.")
