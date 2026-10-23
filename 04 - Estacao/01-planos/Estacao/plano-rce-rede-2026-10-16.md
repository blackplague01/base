# Plano — O RCE e a Rede (um estado, N observadores)

> [!quote] ==O mesmo estado, N observadores — e agora os observadores também **agem**.== O RCE não inventa um estado novo: é o **hub** (a autoridade do estado) visto por **N** máquinas que o **leem** *e* o **controlam**. O que muda de máquina em máquina é o **observador**, nunca a verdade.

**Fonte:** decisão do Criador, 2026-10-16. **Companheiros:** [[raven_consola_estado|o Estado da Consola]] · [[raven_scripts_e_desenvolvimento|os scripts]] · `visor/servidor.py` · `.opencode/plugin/visor_raven.ts`.

---

## 1. A doutrina (confirmada)

* **UM estado, N observadores.** O hub é o **estado** (a autoridade); a consola, o jogo e os nós são **observadores**.
* O observador **lê** (SSE `/eventos`) e — no RCE — **age** (envia um comando com **alvo**).
* ==Nunca dois estados.== A rede multiplica os **olhos e as mãos**, não a verdade.

---

## 2. O que JÁ existe (a fundação — não se parte do zero)

* **O nervo ao contrário** — ==o RCE já existe no localhost:== `consola → POST /api/fala → fala_usuario.json → plugin → client.tui.submitPrompt → agente (corre `bash`/`edit`).` A consola **já executa código** — na máquina onde o agente corre.
* **O alvo** (`fala_usuario.json.alvo` = pid): um canal dirige **N** agentes — a semente do multi-nó.
* **O cadeado** (`fala_<id>.claim`, `O_EXCL`): só um entrega cada fala — sem resposta dupla.
* **O endereço** (`de` = pid de quem falou): o estado sabe a **origem**.
* **A autoridade** (`GET /admin/servidores` · `POST /admin/limpar` · `POST /admin/mordomo`): o hub já governa os processos.
* **A consola na LAN** (Vite em `5173`): o iPad já observa — ==o primeiro «N» da rede.==

---

## 3. O que FALTA (a base a construir)

1. **Transporte** — o hub só escuta em `127.0.0.1`. Para N máquinas: `--host 0.0.0.0` (escolha do Criador) **ou** um nó-ponte.
2. **Identidade** — não há **registo de nós** (quem está na rede).
3. **Segurança** — não há **token**: qualquer um que alcance o hub comanda. ==Inaceitável para RCE.==
4. **Canal de comando** — só existe a `fala`; falta o **comando com alvo** (executar uma *ação* num nó).

---

## 4. As fases

### F0 — A BASE (identidade · transporte · token)

* `visor/rede.json` — o **token** (gerado uma vez) e a lista de nós.
* `POST /api/rede/entrar` — um nó **anuncia-se** (`{token, id, nome, papel, capacidades}`); o hub guarda-o com **heartbeat** (TTL: um nó que cala morre).
* `GET /api/rede` — a lista dos **N observadores vivos**.
* O hub ganha `--host` (default `127.0.0.1`; expor na LAN é decisão **explícita** do Criador).
* ==A Administração deixa de dizer «planeado»: mostra os nós **vivos**.==

### F1 — O CONTROLO (as ações)

* `POST /api/comando` — `{token, alvo, acao, args}`. O hub **roteia** (grava um pedido, como a fala).
* **Ações declarativas** (==nunca shell cru==): `falar` · `mudar_modelo` · `abrir_programa` · `reiniciar_hub` · `correr_jogo` · `parar` …
* O nó declara as suas **capacidades** (allowlist); o hub só roteia o que o nó **suporta**.
* **Auditoria** — `visor/rede_auditoria.json` (quem pediu o quê, quando).

### F2 — A MALHA (N máquinas)

* Nós podem ser **hubs secundários** (o jogo numa máquina, a consola noutra).
* O estado é **um só** (o hub primário); os nós **observam** e **agem** por **alvo**.

---

## 5. A segurança (não negociável)

* **Token** obrigatório no **comando** (a leitura pode ficar aberta na LAN; ==a escrita, nunca.==).
* **Bind explícito** — `--host` é decisão do Criador (default local).
* **Allowlist de ações** — o hub **recusa** o que não está no contrato. ==Nunca shell arbitrário.==
* **Auditoria** de cada comando.
* O RCE **é** o agente (que já corre código); a rede só **estende o alcance**. A fronteira é o **token** + a **allowlist**.

---

## 6. A PRIMEIRA PEDRA (o que fazer já)

1. O **token** + `GET /api/rede` (o registo dos observadores) — ==o tijolo mais pequeno que torna o «N» visível.==
2. A **Administração** mostra a Rede (nós vivos) em vez de «planeado».
3. Só depois: o `POST /api/comando` (com a allowlist e a auditoria).

---

## Tecido (axónios do Palácio)

* Espelha: [[raven_consola_estado|o Estado da Consola]] · [[raven_scripts_e_desenvolvimento|os scripts e o desenvolvimento]].
* Fundamenta: [[raven_medida_da_felicidade|um estado, N observadores]].
* Decide: [[raven_mim_e_o_jogo|onde estou e onde não estou]].
