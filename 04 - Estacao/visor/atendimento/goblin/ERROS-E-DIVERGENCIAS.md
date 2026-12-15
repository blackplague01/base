# ERROS E DIVERGÊNCIAS — o que estava errado no Goblin

Levantamento feito em 2026-12-11, lendo o código e o log de execução.
Cada item tem **onde**, **o que está errado**, **estado** e **correção**.

Estado: `CORRIGIDO` (já resolvido nesta biblioteca) · `PENDENTE` (precisa de
decisão ou de mudança em código) · `OK` (verificado, está certo).

---

## 1. O widget não está na aba Dia — está na Hoje

| | |
|---|---|
| Onde | `Raven\.opencode\agent\goblin.md` (descrição e corpo) e `Raven\.opencode\skills\auditor-palacio\SKILL.md` |
| Errado | ambos dizem que o Goblin avisa no widget «Palácio de Hoje da **aba Dia**» |
| Real | o **chat** está na aba **Hoje** (`Hoje.tsx:208-219`, prop `agente`); na aba **Dia** (`Dia.tsx:131`) só existe o **banner** de aviso, sem campo de conversa |
| Estado | **CORRIGIDO 2026-12-11** — `description` e corpo do `goblin.md` e `SKILL.md` passam a dizer «chat da aba Hoje e banner da aba Dia» |
| Correção | trocar «aba Dia» por «aba Hoje (chat) e aba Dia (banner)» |

## 2. O widget tem duas variantes e ninguém as descrevia

| | |
|---|---|
| Onde | skill `auditor-palacio` |
| Errado | fala de «o bloco Urgências publicações no widget Palácio de Hoje» como se fosse um só |
| Real | `PalacioHojeCard` tem duas variantes decididas por uma prop: com `agente` (chat) e sem (banner). Ver `FICHA-DIA.md` §4 |
| Estado | **CORRIGIDO** — documentado nesta biblioteca |

## 3. Modelo fixado no código — e o modelo não é garantido

| | |
|---|---|
| Onde | `api.py:1205` |
| Errado | `_auditor_atualizar(job_id, estado="ok", resposta=resposta, modelo="opencode-go/minimax-m4")` — o modelo está escrito no código |
| Real | o frontmatter do `goblin.md` pede `opencode-go/minimax-m4`, mas **quem chama pode sobrepor o modelo na mensagem**. Medido em 2026-12-11: 40 eventos de stream com `agent=goblin` — 32 em `opencode-go/minimax-m4` (15:42-16:03), 7 em `opencode-omniroute/fastrouter/openai/gpt-oss-20b:free` (14:36-14:53) e 1 em `opencode-omniroute/fastrouter/nvidia/nemotron-3-super:free` (15:17). Nas 8 execuções com fastrouter, o `modelo` devolvido pelo hub estava **errado** |
| Estado | **CORRIGIDO 2026-12-11** — o modelo vem das preferências (`goblin.modelo`), é imposto com `--model` e o resultado regista o `modelID` do evento (ou o escolhido). A secção **Sistema → Ajustes → Agente Goblin** escolhe-o e mostra a última execução |
| Correção | ler o modelo do evento da execução (`opencode run --format json`) e devolver esse valor; nunca uma constante |

## 4. O retrato perde o que a pergunta precisa

| | |
|---|---|
| Onde | `api.py:1109 _auditor_retrato()` |
| Errado | trunca `texto` a 40 chars, **não envia `estado_post`**, não envia `formato`/`foto`/`link_publicado`/`prioridade`/`prazo`, junta `vencidas` e `hoje_nao_postadas` em `urgentes`, e não mostra tarefas nem chamados |
| Estado | **CORRIGIDO PARCIAL 2026-12-11** — retrato separa vencidas/hoje (com `estado_post`, atraso, foto, formato) e inclui as tarefas do dia; verificado ao vivo. Falta: ficha estruturada JSON completa e chamados da ponte no retrato |
| Correção | emitir a ficha estruturada de `ficha-dia.schema.json` |

## 5. O Goblin não tem ficha no Palácio

| | |
|---|---|
| Onde | `01 - Raven\memoria\agentes\` |
| Errado | existem `mercurio.md` e `golem.md`; **não existe `goblin.md`** — a master Raven não tem quem é o Goblin na memória dela |
| Estado | **CORRIGIDO 2026-12-11** — ficha criada em `01 - Raven\memoria\agentes\goblin.md` (mesmo formato de `mercurio.md`/`golem.md`), com ponte, modelo configurável e fronteiras |

## 6. O Goblin é invisível na gamificação

| | |
|---|---|
| Onde | `passes.py:32` e `src/features/hoje/CirculoAgentes.tsx` |
| Errado | `DONOS_VEZ = ("Marcus", "Raven", "Mercurio")` e o Círculo só mostra Raven ↔ Mercúrio |
| Real | o Goblin não pode ser dono da vez nem receber passes, e não aparece no placar |
| Estado | **PENDENTE** — decisão do Marcus (ver `LIMITES-E-GAMIFICACAO.md` §7) |

## 7. Três funções sem rota

| | |
|---|---|
| Onde | `api.py:760 classificar_interacao`, `809 publicacao_ligar`, `836 publicacao_desligar` |
| Errado | existem no `api.py` mas **não estão** no mapa de rotas de `servidor.py:4226-4245` |
| Real | qualquer chamada devolve 404 «rota desconhecida» — não há como ligar cliente ↔ publicação pelo hub |
| Estado | **PARCIAL 11/12** — `publicacao_ligar`/`publicacao_desligar` ganharam rota no hub e UI na ficha do cliente (#90, lista de códigos do lote); `classificar_interacao` segue PENDENTE |
| Correção | registar a rota que falta (`classificar_interacao`) ou apagar a função |

## 8. O prompt do widget corta a resposta

| | |
|---|---|
| Onde | `api.py:1164-1170` |
| Errado | obriga «no máximo 2 frases» e proíbe carregar skills ou chamar ferramentas |
| Real | com a cota de 1 ação/hora, o Goblin precisa de poder explicar o que fez e porquê |
| Estado | **PENDENTE** — rever quando a ficha do dia existir |

## 9. A prova do modelo está fora do repositório

| | |
|---|---|
| Onde | `goblin.md`, linha 15 |
| Errado | cita `Desktop/opencode-agent-info.txt` como prova do modelo |
| Real | esse ficheiro estava com dados errados (`fastrouter/nemotron`) e foi corrigido; é uma fonte frágil, fora do git |
| Estado | **CORRIGIDO 2026-12-11** — a citação saiu do `goblin.md`; a fonte de verdade do modelo passou a ser a preferência do painel (`goblin.modelo` em `preferencias_painel.json`) |
| Correção | apontar para o frontmatter do agente + `~\.local\share\opencode\log\opencode.log` |

## 10. Capturas de ecrã desatualizadas

| | |
|---|---|
| Onde | `C:\Users\marcu\Raven\auditor_widget_dia.png` (11:23) e `widget_palacio_urgencias.png` (10:52) |
| Errado | mostram o rótulo antigo «Auditor do Palácio» |
| Real | o bundle em `atendimento_web/assets/index-*.js` (build de 12:53) já diz «Goblin» — 6 ocorrências, 0 da versão antiga |
| Estado | **PENDENTE** — regenerar as capturas ou apagá-las |

## 11. Cada pergunta cria uma tarefa no Palácio

| | |
|---|---|
| Onde | `PalacioHojeCard.tsx:140-145` (`adicionar.mutate` antes do POST) |
| Risco | cada mensagem do Marcus vira uma tarefa `Marcus → Auditor: …` — com uso frequente, enche o dia de ruído |
| Estado | **PENDENTE** — decisão: manter, ou só criar tarefa quando a pergunta gera ação |

## 12. `?dia=` muda o «hoje» da auditoria

| | |
|---|---|
| Onde | `api.py:402` → `palacio_mod.auditoria_publicacoes(conn, dia)` |
| Pegadilha | a auditoria usa o `dia` pedido como **dia de referência**: com `?dia=` no passado, o que era «vence hoje» deixa de ser, e o que era «futuro» vira «hoje» |
| Estado | **OK** (está correto no código) — registado para ninguém ser apanhado |

## 13. `id` duplicado no bloco do Palácio

| | |
|---|---|
| Onde | `Hoje.tsx:251` (wrapper `id={`hoje-bloco-${id}`}`) e `PalacioHojeCard.tsx` (`section id="hoje-bloco-palacio"`) |
| Errado | os dois elementos ficam com o **mesmo `id`** no DOM |
| Real | confirmado no browser em 2026-12-11: `#hoje-bloco-palacio` devolve 2 elementos (o wrapper e a section). O `rolarPara` usa `getElementById`, que devolve o primeiro — por isso o scroll funciona, mas o id é inválido e qualquer seletor por id falha |
| Estado | **CORRIGIDO 2026-12-11** — o `id` saiu da `section` do chat (fica o wrapper do Hoje como alvo do scroll); o banner da Dia mantém o seu (único nessa página) |

---

## 14. O build acumula bundles mortos

| | |
|---|---|
| Onde | `vite.config.ts:18-22` (`emptyOutDir: false`) → `visor\atendimento_web\assets\` |
| Errado | cada `npm run build` acrescenta uma geração nova e **nunca** apaga a anterior |
| Real | medido em 2026-12-11 depois do P0: **53 ficheiros, 4,3 MB, 7 `index-*.js`, 7 `Dia-*.js`, 7 `Mesa-*.js`**; o `index.html` só referencia `index-Cd1fp4kj.js` e `index-CDg5JO7s.css` — os outros 51 são lixo |
| Porquê | o `emptyOutDir: false` é **deliberado** (abas abertas referenciam chunks com hash antigo; e `avatars/`, `audio/` são copiados à mão) |
| Estado | **PENDENTE** |
| Correção | manter as **2 últimas gerações** (a de `index.html` + a anterior) e apagar o resto; script de retenção no fim do build |

---

## O que foi verificado e está certo

| Item | Confirmação |
|---|---|
| Fonte da auditoria na skill | `GET /api/atendimento/agenda?fonte=palacio&dia=…` → `api.py:376 agenda_palacio()` |
| Chamados abertos | `GET http://127.0.0.1:8776/ponte-admin/painel` existe (`ponte_muse.py:3533`, dados em `629`) |
| Fallback de chamados | `04 - Estacao\visor\canal_chamados_mercurio.json` — bate certo com o `MAPA_E_REGRAS.md` |
| Critério de postada | `estado_post == 'publicado'` — bate certo com `palacio.py:313` |
| Som e sinal visual | 880 Hz (WebAudio) + prefixo `(!) ` no título — `PalacioHojeCard.tsx:87-130` |
| Permissões do agente | `edit: deny` · `bash: allow` · `skill: allow` — `goblin.md` |
| Regras do `agendado` | `palacio.py:616-635` — sem prova, a escrita é recusada |
