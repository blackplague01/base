# Biblioteca do Goblin — Atendimento

Pasta de consulta do **Goblin** (o Auditor do Palácio) no módulo de Atendimento.
Foi escrita para três leitores ao mesmo tempo:

1. **o próprio Goblin** — para saber o que existe, onde está e o que pode fazer;
2. **a Raven master** — para saber quem são Mercúrio e Goblin e quem é soberano de quê;
3. **o Marcus** — para decidir o que muda.

Regra herdada do `MAPA_E_REGRAS.md` (regra 9): **uma fábrica de dados, uma ficha.**
O que é «quem ele é» vive no Palácio (`01 - Raven\memoria\agentes\`); o que é
«onde está e como opera» vive aqui.

---

## Ordem de leitura

| # | Ficheiro | Para quê |
|---|---|---|
| 1 | `README.md` (este) | quem é quem, canais, soberanias |
| 2 | `FICHA-DIA.md` | o dia, o widget do Goblin nas duas variantes, o que o retrato atual perde |
| 3 | `ficha-dia.schema.json` | contrato JSON da ficha do dia (o que o backend devia emitir) |
| 4 | `PAINEIS.md` | todos os painéis: o que se lê, o que se escreve, rotas reais e rotas mortas |
| 5 | `LIMITES-E-GAMIFICACAO.md` | cota de 1 ação/hora (2, 3 por gamificação), o que nunca se faz |
| 6 | `PLANO-VISUAL-V2.md` | evolução visual dos dois widgets: avatar, estados, chips, proposta de ação |
| 7 | `ERROS-E-DIVERGENCIAS.md` | o que estava errado, o que já foi corrigido, o que continua pendente |
| 8 | `DISTILACAO-CONHECIMENTO.md` | **método de ensino**: como o conhecimento entra no Goblin (retrato/contexto/skill), pipeline de 8 passos, instrumentos e checklist para continuar noutro contexto |
| 9 | `TOM-DUNGEON.md` | os 20 temperos de voz do Goblin (objetos/adjetivos/expressões/mânias da casa) e as regras de dose: exatamente um em gosto/placar/conversa, nunca em vez de factos |
| 10 | `PAGINA-PULSO-PLANO.md` | plano (registado, não executado) da página em pulso: leitura Piaget/Vygotsky do método, mapa inicial de ZPD por tema, persistência que falta (pulso, lacunas no hub, resumo de ciclos) e critérios de aceite |
| 11 | `DESTILAR-GOBLINXX-PLANO.md` | plano do primeiro GoblinXX local destilado a partir do compilado v0.1.0 (`compilado.json`): corpus dos ciclos aprovados, candidatos a modelo-base, gates de aceitação e troca gradual com rollback |

---

## Registro de agentes

| Agente | Onde roda | Provider / modelo | Papel | Soberania |
|---|---|---|---|---|
| **Marcus** | humano | — | decide, aprova, publica | aprovações, agenda, Git, textos de campanha. Nada sai sem ele. |
| **Raven** (master) | local, TUI opencode no PC de Marcus | `opencode/big-pickle` no `agent/raven.md`; a consola escolhe e envia o modelo na mensagem | mente do Palácio, dona do código e do banco | código, painel, Ponte, `atendimento.db`, testes, memória |
| **Mercúrio** | **externo**, nuvem Meta Muse | agente da Meta (fora do opencode) | arauto e olhar nas redes: vitrine `@artofblackplague`, métricas, leads, campanhas | Drive dele, DMs, campanhas, conectores Meta/Muse |
| **Goblin** | **local**, dentro do hub do Atendimento | **escolhido no painel** (Sistema → Ajustes) e imposto com `--model`; padrão atual `opencode/deepseek-v4.1-flash-free` | auditor do Palácio: lê, cruza, avisa — e, por decisão do Marcus, pode agir com cota | leitura de todos os painéis; escrita **só com cota** (ver `LIMITES-E-GAMIFICACAO.md`) |
| **Golem** | nó da Dell (`no:DESKTOP-SKS8FD7`) | não é LLM | mão nomeada da segunda máquina: instala, organiza, abre | obedece ao hub; não pensa, não decide |

### Fichas de identidade (quem é)

- Mercúrio: `01 - Raven\memoria\agentes\mercurio.md`
- Golem: `01 - Raven\memoria\agentes\golem.md`
- Arquitetura Raven ↔ Mercúrio: `01 - Raven\memoria\agentes\arquitetura_comunhao_raven_mercurio.md`
- **Goblin: `01 - Raven\memoria\agentes\goblin.md`** (ficha criada a 11/12/2026; fecha o item 5 de `ERROS-E-DIVERGENCIAS.md`). A definição operacional dele é `Raven\.opencode\agent\goblin.md`.

### Definição operacional do Goblin (verificada)

Ficheiro: `C:\Users\marcu\Raven\.opencode\agent\goblin.md`

| Campo | Valor |
|---|---|
| `mode` | `primary` |
| `model` | `opencode/deepseek-v4.1-flash-free` (reserva: o hub impõe o modelo escolhido no painel) |
| `temperature` | `0.1` |
| `top_p` | `0.9` |
| `permission` | `edit: deny` · `bash: allow` · `skill: allow` |
| skill | `auditor-palacio` (`Raven\.opencode\skills\auditor-palacio\SKILL.md`) |

### O modelo do Goblin é escolhido no painel

Desde 2026-12-11 o modelo **não** depende do frontmatter: a secção
**Sistema → Ajustes → Agente Goblin** lista o catálogo do `opencode models`
(850 modelos na medição), grava a escolha em `preferencias_painel.json`
(`goblin.modelo`) e o hub impõe-na com `opencode run --model <id>`.

A mesma secção mostra a **última execução** (modelo, hora e erro) e tem
**Testar modelo guardado**: erros de cota/limite (`429`, `rate limit`, `quota`,
`espera`) aparecem classificados como *limite/cota do provider*, e modelos
inexistentes como *modelo indisponível*.

Histórico anterior à mudança (log do opencode, 2026-12-11, 40 eventos com
`agent=goblin`, horas UTC) — serve para lembrar que o frontmatter nunca foi
garantia:

| Modelo | Eventos | Janela |
|---|---|---|
| `opencode-go/minimax-m4` | 32 | 15:42 → 16:03 |
| `opencode-omniroute/fastrouter/openai/gpt-oss-20b:free` | 7 | 14:36 → 14:53 |
| `opencode-omniroute/fastrouter/nvidia/nemotron-3-super:free` | 1 | 15:17 |

**Regra:** quem mostra o modelo lê o que está guardado nas preferências (ou o
`modelID` do evento da execução), nunca uma constante. Ver
`ERROS-E-DIVERGENCIAS.md`, item 3.

---

## Canais — como os agentes se entendem

| Canal | Endereço | Quem usa | Natureza |
|---|---|---|---|
| **Hub do Atendimento** | `127.0.0.1:8770` (`04 - Estacao\visor\servidor.py`) | painel, Goblin (via widget) | rotas `/api/atendimento/*`; escrita exige origem local ou `X-Panel-Token` |
| **Ponte Mercúrio** | `127.0.0.1:8776` (`atendimento\ponte_muse.py`), público em `https://blackplague.tail05a46b.ts.net/muse` | Mercúrio, painel | OpenAPI 3.1, `Authorization: Bearer <MUSE_TOKEN>`; `*/delete` responde 403; `/ponte-admin/*` rejeita Funnel |
| **Painel humano** | `https://blackplague.tail05a46b.ts.net:8443/atendimento/#/hoje` | Marcus (PC/Android/iPad) | tailnet only, `atendimento_token` ou `?token=` |
| **MCP local** | `http://100.78.167.99:8790/mcp` (`visor\mcp_raven\servidor_mcp.mjs`) | Mercúrio | 7 ferramentas **só-leitura**; Bearer expirável; auditoria JSONL sem PII. **Não estava a escutar a 2026-12-10** — não contar com ela sem a subir |
| **Drive** | `I:\Meu Drive\mercurio` (`00 - Ponte`, `01 - Raven para Mercurio`, `02 - Mercurio para Raven`, `03 - Atendimento`) | Raven ↔ Mercúrio | assíncrono; `I:` montado é condição, não garantia (`drive.montado` é a única prova) |
| **Execução do Goblin** | `opencode run --agent goblin --format json <pedido>` | hub (`api.py:1157`) | `cwd` = raiz do Raven, timeout 240 s, sem janela |

### O que cada agente pode tocar

| Recurso | Raven | Mercúrio | Goblin |
|---|---|---|---|
| Código do painel / Git | sim | não | não (`edit: deny`) |
| `atendimento.db` direto | sim | não | não — só por rota do hub |
| Rotas `/api/atendimento/*` | sim | não (usa `/muse`) | leitura; escrita só com cota |
| Rotas `/muse/*` | sim (dona) | sim | leitura |
| Drive `I:\Meu Drive\mercurio` | lê e escreve | organiza o dele | não |
| Palácio (`01 - Raven`) | sim | leitura via MCP | não |

---

## Fontes canónicas que esta biblioteca não duplica

- `MAPA_E_REGRAS.md` — caminhos, portas, donos e regras do painel (lido pelo hub em `/api/atendimento/mapa`, aba **Mercúrio → Mapa & Regras**).
- `PONTE_MUSE_RAVEN.md` — contrato da Ponte.
- `AGENTS.md` — regras de engenharia do módulo.
- `GUIA_PLANO_GERAL.md` · `PLANO_REFORMA_ATENDIMENTO.md` — as quatro casas e a reforma do painel.
- `Raven\.opencode\skills\auditor-palacio\SKILL.md` — a rotina fixa do Goblin.

Se um destes ficheiros e esta pasta discordarem, **o ficheiro canónico vence** e
regista-se a divergência em `ERROS-E-DIVERGENCIAS.md`.
