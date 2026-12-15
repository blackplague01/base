# AUDITORIA-FUNCIONALIDADES — Goblin, widget, Palco e chamados (12/12/2026)

> [!quote] ==Varredura de todas as funcionalidades com o Goblin a participar, e revisão dos chamados fechados/abertos das últimas 24h (Marcus e Mercúrio, agente Meta online das redes sociais).== Regra desta auditoria: resposta do Goblin acima de 90s conta como **ERRO** e fica registada para correção, nunca escondida.

## Chamados — o que os dados dizem (canal local, 369 mensagens, 109 fios)

- **Fechados nas últimas 24h: 18** (último autor: Mercúrio 15, Raven 3) — taxa de fecho saudável: 106 dos 109 fios estão fechados no total.
- **Abertos: só 3**, todos parados há >2h:
  1. `msg_1796838716_fdd27b` — o mais parado (17h, último: Marcus): aprovar o ambiente perfeito do Mercúrio (5 decisões). **Espera decisão do Marcus.**
  2. `chm_1797005434_27b339` (13h, último: Mercúrio): atualização da Estação; a divergência de commit aguarda resposta da Raven.
  3. `chm_1796989034_26e317` — **fio aberto mais longo: 32 mensagens** (último: Raven): o lote 11/12–15/01 inteiro numa thread só.
- **Resposta do Mercúrio** (90 pares): mediana **1,38h**, p90 **14h**, máx 33h — a rotina de “bater o cartão” 2×/dia explica a mediana; o p90 é a oportunidade.
- O Goblin auditou sozinho (via segmento CHAMADOS 24H do retrato) e acertou todos os números, propondo — com o rótulo “Ideia minha” — resumir o fio de 32 mensagens numa decisão única e cobrar primeiro o mais parado (texto proposto, **não postado**, aguarda aval).

### Oportunidades de melhoria (com a atividade do atendimento)

1. **Resumir e partir o fio de 32 mensagens** (`chm_...26e317`) por subitem (#109, M1/M2/M3) e fechar o que já está feito — fio longo é onde as decisões se perdem.
2. **Lembrar o mais parado ao Marcus** (`msg_...fdd27b`, 17h): já está em PRECISA DO MARCUS; a sugestão local do Goblin pode nomeá-lo.
3. **SLA do Mercúrio p90 14h**: a mediana é boa; os extremos vêm de fios à espera de decisão (Marcus/Raven), não de silêncio — distinguir “parado à espera de mim” de “parado à espera dele” no resumo.
4. **Chamados do Palácio (1 aberto) vs operacionais (3 abertos)**: o widget mostra o primeiro; a auditoria 24h mostra os dois universos sem os misturar.

## Funcionalidades — estado verificado

| Superfície | Estado | Evidência |
|---|---|---|
| Arranque único + mordomo + portas | ✓ | reinícios repetidos hoje, health 200 (hub/ponte) |
| Retrato (auditoria, governança, Mesa, financeiro, emergências, chamados 24h) | ✓ | payload ao vivo confere; modelo cita certo |
| Widget Hoje — banco local (saudação, conversa, identidade, onde, função, gosto, correção, fluxo, emergências×4, placar, sugestão, perguntas, post novo, campanha/story/post/carrossel) | ✓ | ciclo de 100 rodadas ao vivo, todas locais |
| /oi detalhado e /clear | ✓ | usados na sessão ao vivo |
| Banner Dia (mesmo card compacto) | ✓ verificado ao vivo: Goblin AO VIVO + lista de urgências + título `(!)`; a linha de texto das emergências fica no chat da Hoje (no banner contam para som/título) |
| Som de alerta (60s) e título `(!)` | △ assinatura e título verificados no DOM; áudio não auditado (sem saída neste ambiente) | — |
| F5 a meio de pergunta (retoma job) | ✓ provado antes; código intacto | — |
| Continuidade (histórico capado ao provider) | ✓ em uso nas sessões formais | — |
| Teatro zero-token (cena com callbacks e fecho) | ✓ 10 batidas ao vivo | `EMERGENCIA-CONVERSA-E-TEATRO.md` |
| Teatro provider (jogo formal 10 rondas) | ✓ | `JOGO-TEATRO-10.md` |
| Palco camadas: preview/salvar/versões (backend) | ✓ teste unitário (md5, sem escrita no preview) | `PESQUISA-PALCO-PILHAS.md` §execução |
| Palco camadas: painel no folhear | ✓ demo ao vivo: carta aberta → texto TESTE → Ensaio (preview no ecrã, nada gravado) → Salvar camadas gravou `01_sucubo_lampiao-post-camadas.png` versão 1 com matriz intacta (artefacto da demo limpo depois) |
| Skill `palco-composicao` | ✓ criada; invocação ao vivo pendente | — |
| MCP local (leitura) | ✓ exercitado via cliente: initialize com sessão, tools/list (7), `atendimento_status` e `palacio_listar` reais; servidor ficou a escutar na 8790 |
| Ponte/chamados (canal, Mesa, higiene) | ✓ contagens e segmentos conferidos | esta auditoria |
| Modelo/seletor no Sistema, timeout 90s classificado | ✓ timeouts observados classificados como erro | registo abaixo |

## Registo de erros (timeout = erro, sem esconder)

- **Provider >90s (ERRO→recuperado):** 9 timeouts nos 100 tiros de boas práticas (recuperados 1 a 1); C5 “categorias de pilhas” na 1ª tentativa (recuperado na auditoria seguinte); 3× “quais são as emergências?” durante a latência alta do provider (a via local/payload provou a função; o modelo confirmou depois pelos segmentos).
- **Resposta do Marcus (DEFEITO→corrigido):** endpoint da agenda a 500 por `timezone` não importado na primeira versão do resumo 24h — reproduzido localmente, corrigido, payload reverificado.
- **Regex `sugest` ≠ “sugeres”** — apanhado no teste ao vivo, corrigido para `suger|sugest`.
- **Ordem de intenções** (“como está” genérico roubava sinal/placar) — corrigido e retestado ao vivo.
- **Espaço comido no input** (onKeyDown das colunas sem guarda) — corrigido e provado pelo uso real do Marcus.

## Conclusão da auditoria

Funcionalidades nucleares provadas ao vivo nos dois modos (local zero-token e provider com contexto). Pendências honestas que restam: demo completa com o Marcus (aprovação de fundo/modelo numa matriz real), verificação audível do som, e invocar a skill `palco-composicao` numa sessão real de composição. Oportunidades imediatas nos chamados: resumir o fio de 32, cobrar o mais parado (#fdd27b) e distinguir “à espera de mim/dele” nos resumos.
