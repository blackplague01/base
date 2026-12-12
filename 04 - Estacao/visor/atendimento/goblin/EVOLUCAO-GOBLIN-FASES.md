# EVOLUCAO-GOBLIN-FASES — as duas fases da evolução do Goblin

> [!quote] ==Plano de evolução do Goblin em duas fases sequenciais, com portão duro entre elas: a Fase 2 só começa quando a Fase 1 estiver completa e provada.== Escrito pela Raven (Professora) a 2026-12-12, por ordem do Marcus. Este documento é a biblioteca do professor: o Goblin não o lê em corrida. O que entra no prompt dele continua a ser só retrato + contexto (+ skill), pelo método de `DISTILACAO-CONHECIMENTO.md`.

---

## 0. Tese

O Goblin já é um ser da casa (nome, ofício de vigia/auditor, corpo no widget, sentidos no retrato/pulso/conectores, limites claros, aprendizagem com rasto). A evolução dele não é dar-lhe outra identidade: é dar-lhe **duas capacidades em ordem** — primeiro trabalhar quente (Fase 1), depois aprender e auditar-se (Fase 2).

**Regra do portão (inviolável):** a Fase 2 não se executa, não se infiltra e não se prova antes de a Fase 1 estar completa. Completar a Fase 1 significa cumprir todos os critérios do §3 com prova ao vivo registada em `ENSINO.md`. Sem prova, não há portão aberto — só intenção registada.

---

## 1. Fase 1 — Bancada do Pulso (trabalhar quente)

### 1.1. O que é

A bancada de trabalho do Goblin. A cada batida do pulso (zero-token, ~30s, `GET/POST /auditor/pulso`), o hub percorre, dentro do tempo estimado para essa travessia:

- **conectores** — canal de chamados, ponte, agenda/palácio, preferências;
- **pasta** — os ficheiros de estado do módulo (nunca segredos, nunca PII em texto corrido);
- **vocabulário** — os termos da casa já destilados no contexto (estados, blocos, fluxos, portas);
- **conhecimento** — o que a Raven já destilou do Atendimento e da casa para o prompt dele.

O resultado da travessia é o **retrato quente**: formado uma vez, guardado, com o **diff** face à batida anterior (o que mudou) e as **conexões computadas** (ligações chamado↔publicação, emergências). Pergunta normal usa esse snapshot; em emergência (provider lento ou mudo), a resposta é formada só dos segmentos do pulso, rotulada como emergência.

### 1.2. O que já existe (base provada)

- `_pulso_bater()` / `_pulso_retrato()` / `_pulso_resposta_emergencia()` em `api.py` (snapshot + diff por segmento + emergência rotulada);
- rotas `GET/POST /api/atendimento/auditor/pulso` em `servidor.py`;
- provas ao vivo de 2026-12-12: pulso forçado 200 (retrato 7092 chars), “quais as pendencias” e “quais as emergencias?” respondidas do pulso quente com factos exatos (commit `4687477`, linha no `ENSINO.md`).

### 1.3. O que falta para fechar a Fase 1

1. **Batida automática da tela:** o widget chama o pulso a cada ~30s (polling zero-token já existente da auditoria), para o snapshot estar sempre quente sem depender de clique manual.
2. **Travessia completa e estimada:** cada batida declara o que percorreu (conectores/pasta/vocabulário/conhecimento) e o tempo gasto; travessia que exceda o estimado fica registada como lacuna de tempo, não como erro de conhecimento.
3. **Emergência em todas as vias de falha:** timeout do provider **e** corrida sem texto já cobertos; falta cobrir erro de modelo/cota com a mesma resposta rotulada do pulso.
4. **Diff consumível:** o diff da batida aparece na view (Sistema → Ajustes ou painel do widget) para o Marcus ver o que mudou sem abrir o JSONL.
5. **Reconferência dos 55 inconclusivos:** os 55 tiros sem resposta do ciclo de 1000 são refeitos um a um (1 worker, teto generoso) — só então se sabe o conhecimento real deles. Latência continua a não contar como erro de conhecimento.
6. **Prova final da fase:** bateria curta ao vivo (saudação, pendências, emergências, uma ligação, uma pergunta fora dos segmentos) com modelo a bater certo ou emergência rotulada do pulso, registada no `ENSINO.md`.

---

## 2. O portão (condição para abrir a Fase 2)

A Fase 2 só abre quando **todos** estiverem verdadeiros e registados:

- [ ] Batida automática da tela ativa e snapshot quente permanente (`batidas` a crescer sem clique).
- [ ] Travessia com tempo estimado declarada por batida; excedentes registados como lacuna de tempo.
- [ ] Emergência do pulso cobre timeout, corrida sem texto **e** erro de modelo/cota — sempre rotulada, nunca invenção.
- [ ] Diff visível na view para o Marcus.
- [ ] 55 inconclusivos reconferidos um a um; falhas de conteúdo (se houver) destiladas e reverificadas pelo método de 8 passos.
- [ ] Bateria final da Fase 1 aprovada e escrita no `ENSINO.md` como “Sabe”.

Enquanto um item estiver por cumprir, a Fase 2 permanece **desenho** (§3) e qualquer trabalho nela é considerado fora de ordem.

---

## 3. Fase 2 — Oficina Soberana do Goblin (aprender e auditar-se)

> **Pré-condição:** portão do §2 aberto. Sem isso, este capítulo não se executa.

### 3.1. O que é

A oficina própria e persistente do Goblin, onde o que ele aprende fica com rasto:

- **caderno de vocabulário** — termos e conjugação que ele já domina, com a fonte de cada um;
- **livro de lições** — o que a Raven destilou, quando, e a prova ao vivo correspondente;
- **registo de lacunas** — o que não sabe (ou não pode fazer), com a gaveta do método (retrato/contexto/voz/fora do desenho);
- **diário de pulsos** — batidas, diffs e emergências, para auditar a própria formação instantânea.

### 3.2. Como trabalha

1. **Local primeiro:** responde do que já sabe (pulso quente + caderno) sem provider; só chama o provider quando a pergunta sai do que está formado.
2. **Auto-auditoria:** declara o que sabe, o que não sabe e onde procurou — a regra de conjugação aplicada a si mesmo.
3. **Aprendizagem governada:** nenhuma lição entra no contexto sem destilação da Raven (método de 8 passos) e aprovação do Marcus. O Goblin propõe; não se auto-edita.
4. **Economia:** menos corridas ao provider por pergunta; o pulso continua a ser o coração, a oficina é a memória de trabalho dele.

### 3.3. Limites que não mudam

- Não publica, não fecha chamados, não posta menções sem aprovação explícita do texto pelo Marcus;
- Não lê a vault nem a base completa em corrida — só retrato + contexto destilado;
- Núcleo (`api.py`, `servidor.py`, `memoria/`) só muda com aprovação; a oficina vive na pasta `goblin/` e nos sítios do método.

---

## 4. Ordem de execução (resumo para o professor)

| Ordem | Passo | Prova exigida |
|---|---|---|
| 1 | Batida automática da tela (~30s) | `batidas` a crescer sozinhas; snapshot sempre quente |
| 2 | Travessia estimada por batida | tempo declarado; excedente = lacuna de tempo registada |
| 3 | Emergência em todas as vias | timeout/sem-texto/modelo-cota → resposta rotulada do pulso |
| 4 | Diff na view | Marcus vê o que mudou sem JSONL |
| 5 | Reconferência dos 55 | 1 a 1; só falhas de conteúdo viram lição |
| 6 | Bateria final da Fase 1 | escrita no `ENSINO.md` como “Sabe” |
| — | **PORTÃO** | todos os itens do §2 verdadeiros |
| 7 | Oficina Soberana (Fase 2) | caderno/lições/lacunas/diário; local primeiro, provider depois |

**Fontes vivas deste plano:** `api.py` (`_pulso_*`, `_auditor_retrato`, `_widget_contexto`), `servidor.py` (rotas do pulso), `ENSINO.md` (provas), `DISTILACAO-CONHECIMENTO.md` (método), `CONHECIMENTO-RAVEN.md` (destilado da casa). Se este documento contradizer o código, o código vence e a prosa corrige-se.
