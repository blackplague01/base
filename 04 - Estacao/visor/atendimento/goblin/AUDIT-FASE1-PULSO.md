# AUDIT-FASE1-PULSO — auditoria da Bancada do Pulso do Goblin

> [!quote] ==Auditoria executada por partes, a pedido do Marcus, para fechar a Fase 1 antes de abrir a Fase 2.== Chamado: `chm_1797087645_a7155b` (Raven → Mercúrio, informativo; execução da Raven). Critérios-mestre: `EVOLUCAO-GOBLIN-FASES.md` §2. Método: `DISTILACAO-CONHECIMENTO.md`.

---

## Chamado e divisão

- **Chamado:** `chm_1797087645_a7155b` — “AUDIT Fase 1 — Bancada do Pulso do Goblin”.
- **Execução:** Raven (código/painel/hub). Mercúrio apenas acompanha; nenhuma ação externa sem aprovação do Marcus.
- **Índice lido antes de agir:** `I:\Meu Drive\mercurio\00 - Ponte\INDEX_OPERACIONAL.md` (atualizado 2026-12-12T10:33:11Z no ficheiro) + estado vivo do hub.
- **Regra de prova:** latência e emergência do pulso são resiliência, não conhecimento. Só contam como conhecimento: resposta real do provider com modelo a bater certo, ou consulta prévia rotulada quando a intenção é por desenho zero-token. Cada classe fica separada.

## Parte 0 — Baseline na fonte viva (2026-12-12)

| Fonte | Estado |
|---|---|
| Hub | `GET /health` 200; processo `servidor.py --porta 8770` |
| Modelo configurado | `opencode-go/muse-ember-1.1-free` (catálogo 802) |
| Pulso | batidas a crescer; última leitura 101 antes desta auditoria; duração ~0,29s vs 5,0s estimados; retrato 7092 chars |
| Segmentos do pulso | VENCIDAS, PARA HOJE, CHAMADOS, LIGACOES, EMERGENCIAS, FASES, PRECISA DO MARCUS |
| Diff | por segmento face à batida anterior; “sem mudanças” quando quieto |
| Emergências persistidas | `sem_texto: 3`, `timeout: 1` |

### Baseline dos 55 reconferidos

Resultados crus em `C:\Users\marcu\AppData\Local\Temp\opencode\professora_reconferencia55.jsonl` (55 linhas, 55 `#n` únicos):

| Classe | N | Significado |
|---|---:|---|
| Provider real (modelo Muse) | 8 | #944, #945, #950, #960, #995, #996, #999, #1000 — sem erro factual evidente |
| Emergência do pulso | 40 | Serviço respondeu do snapshot; não prova conhecimento |
| Erro sem texto (antigos) | 5 | #2, #5, #7, #11, #12 — registos anteriores ao fallback completo |
| Timeout de sondagem | 2 | #863, #940 — script abandonou aos 150s |

**Não-provedores a relançar:** 47 = 55 − 8 provados pelo provider.

## Parte 1 — Rerun dos 47, um a um

Objetivo: medir conhecimento real com o modelo atual, sem concorrência e sem que o pulso mascare a resposta.

- Ferramenta: `scratch/auditoria_fase1_rerun47.py`.
- Saída retomável: `C:\Users\marcu\AppData\Local\Temp\opencode\auditoria_fase1_rerun47.jsonl`.
- Classificação por registo:
  - `provider`: texto real, sem marcador de emergência/consulta prévia, modelo devolvido = configurado;
  - `previa_pulso`: marcador “Do meu pulso … sem provider”;
  - `emergencia_pulso`: marcador “Resposta de emergencia do pulso”;
  - `sem_resposta`: erro/timeout de sondagem.
- Só falhas de conteúdo em respostas `provider` viram lacuna de ensino. `previa_pulso`/`emergencia_pulso` voltam à Parte 2 como cobertura do pulso, não como erro do Goblin.

## Parte 2 — Ensinar pelo pulso e pelo diff

Ordem de ensino, sempre da fonte para a frase:

1. **Corrigir o roteamento de intenção** da emergência/consulta prévia: só a pergunta final conta (transcrições formais não sequestram), emergências antes do genérico “estado”, atrasadas com segmento próprio.
2. **Cobrir identidade/comandos no pulso:** onde vive, estados/cores, `/oi`, `/clear`, agente vs consulta e limites — resposta curta rotulada, formada de facto estático já destilado, com batida/quando.
3. **Segmentos que faltam:** expor `ATRASADAS ABERTAS` (e governança se o corte ficar limpo) no snapshot, no diff e nas pastas da view.
4. **Rótulo fiel da via:** a emergência diz a causa real (`timeout`, `sem_texto`, `sem_binario`, `lancamento`, `cota_modelo`), não sempre “o provider demorou”.
5. **Só depois** infiltrar no contexto do provider as lacunas de conteúdo provadas na Parte 1, pelo método de 8 passos, e reverificar as mesmas perguntas.

## Parte 3 — Bateria final e portão

Bateria curta e mista, com classificação por classe e modelo:

- conversa/saudação;
- pendências;
- emergências;
- uma ligação;
- uma fase;
- identidade/comando;
- porta/dados/conector;
- diff/novidades;
- uma pergunta fora dos segmentos (fronteira honesta).

Fecho exige:

- [ ] Parte 1 concluída com os 47 classificados;
- [ ] Lacunas de conteúdo (se houver) destiladas e reverificadas;
- [ ] `ENSINO.md` corrigido (linhas dos 55 e do pulso) e linha desta auditoria;
- [ ] `ciclos.json` atualizado;
- [ ] `README.md` e `EVOLUCAO-GOBLIN-FASES.md` sincronizados com o estado real;
- [ ] `PulsoGoblin.tsx` sem estado do portão desatualizado;
- [ ] Commit do lote.

Se algum item ficar por cumprir, a Fase 2 continua fechada.
