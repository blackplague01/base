# Plano — Visão e Segurança: o iPad como sensor (2026-10-19)

**Fonte:** decisão do Criador, 2026-10-19. **Companheiros:**
[[plano-rce-rede-2026-10-16|o RCE e a rede]] ·
[[plano-agentes-nos-e-admin-2026-10-16|agentes, nós e o Admin]] ·
[[mapa-funcional-consola-raven-2026-10-19|o mapa funcional da consola]] ·
`visor/servidor.py` · `consola/src/lib/observador.tsx`.

**Estado:** o **reconhecimento por foto** funciona (motor local + hub + iPad) e o
**cadeado da dashboard v1 (foto)** está feito — a LAN abre trancada e um rosto
conhecido desbloqueia. Falta o ***liveness* a sério** e o **vídeo ao vivo** (HTTPS).
O que já existe está na secção 1.

> [!quote] O que hoje não é fundamental não se pode perder. O reconhecimento
> facial não é curiosidade: é **o cadeado da dashboard** — ==ninguém abre a
> Raven sem ser quem é.== Mas o cadeado só vale depois de fechar a porta que já
> está aberta (secção 5).

---

## 0. A frase que fixa a decisão

O Criador perguntou: *«HTTPS é o caminho para a visão computacional, não?
reconhecimento etc?»* — e a resposta é: **são duas coisas distintas.**

- **HTTPS** é a **porta** (a chave que deixa o Safari usar a câmara).
- **Reconhecimento** é o **cérebro** (o modelo que olha para a imagem e diz quem é).

Um dá a imagem; o outro interpreta-a. Confundir os dois leva a esperar que o
cadeado faça o trabalho da câmara, ou que a câmara reconheça sozinha.

---

## 1. O que JÁ existe (não se parte do zero)

| Peça | Onde | O que faz |
|---|---|---|
| **Observador** | `Rede.observar` · `POST /api/rede/observar` | A consola (PC ou iPad) anuncia-se; papel `observador`, só vê |
| **Ficha do observador** | `descreverDispositivo` + `fichaDispositivo` · anúncio | O iPad **reporta-se ao hub**: núcleos, ecrã, GPU, storage, câmaras, idioma, `contexto_seguro` |
| **Vida pelo fio** | `_sse` do hub | O observador vive enquanto a ligação (SSE) viver; o servidor bate o coração — imune ao congelamento dos timers do iOS |
| **Mão do iPad** | `<Mao/>` · `/api/no/inbox` · `/api/no/resultado` | O hub manda (`mostrar`), o iPad executa e **confirma** |
| **Entrega fiável** | `_buscar_comandos` (peek) · `_confirmar_comando` · `_expirar_caixas` | Pelo menos uma vez: reentrega até ao ack; dedup no cliente; TTL de 90 s |
| **Ficheiros do iPad → PC** | `POST/GET /api/ipad/ficheiros` · `PASTA_RECEBIDOS` | O Safari escolhe; o PC guarda em `visor/recebidos` (nomes limpos, limites de tamanho) |
| **Mão nativa do hub** | `info_maquina` · `listar` · `ler_ficheiro` | Hardware e disco **reais** do PC, atrás de `permitir_shell` |
| **Consola mostra** | `Admin.tsx` · secção «MÁQUINA & FICHEIROS» | Ficha do hub, navegação de pastas, leitura, `recebidos`, e **o que os observadores reportam** |

**Provas (2026-10-19):** ficha do iPad ao vivo
(`nucleos 8 · ecrã 1024×1366 @2x · GPU "Apple GPU" · toques 5 · contexto_seguro false`);
entrega fiável (`poll1 = poll2`, ack → 0); ficheiros do iPad gravados em
`visor/recebidos`; `info_maquina` real (`Blackplague · 8 núcleos · 11.91 GiB · 479 GB`).

### Atualização — reconhecimento por foto (2026-10-19)

- **Motor local:** `visor/visao/reconhecer.py` — **YuNet** (deteção) + **SFace**
  (assinatura 128-d), com `opencv-python-headless` + `pillow-heif` (HEIC).
  Os rostos conhecidos vivem em `visor/visao/rostos.json` (==só assinaturas; a
  foto é apagada depois de processada==).
- **Hub:** `POST /api/rostos/reconhecer` · `POST /api/rostos/inscrever` ·
  `GET /api/rostos` (subprocesso; um erro de modelo não derruba o hub).
- **iPad:** «RECONHECER ROSTO» e «INSCREVER ROSTO» com
  `<input type="file" accept="image/*" capture="user">` — ==a câmara nativa abre
  SEM HTTPS== (é o seletor de ficheiros, não o `getUserMedia`).
- **Prova (motor):** Raven (retrato CGI) reconhecida noutro retrato — **score 0.7691**
  (limiar 0.363); uma foto **rodada 90°** recuperada pelo fallback — **score 1.0**.
- **Prova (iPad, real):** «Marcus» inscrito no iPad e reconhecido com
  **0.9403 / 0.9387**; uma cara diferente dá **~0.077**. A separação é boa e o
  limiar **não** precisa de afinação.
- **Consolidado:** `Marcus` e `Marcus_2` foram fundidos num só `Marcus` com
  **2 amostras**; o motor guarda **até 5 amostras por nome** (inscrever com o
  mesmo nome acrescenta, não substitui) e compara com **todas** — o melhor score
  vence. A separação mantém-se: mesma pessoa ~0,94; outra cara ~0,13.
- **Limite honesto:** é reconhecimento por **foto**, não vídeo contínuo. O vídeo
  (gaze/expressão) continua a exigir HTTPS; o cadeado da dashboard (F4) precisa
  de **F1** (fechar a LAN) + ***liveness*** (uma foto impressa não pode abrir).

---

## 2. A direção (importante): o iPad é SENSOR, o hub é a MENTE

Há **duas direções** e elas não se anulam:

- **hub → iPad** (`mostrar`, avisos, e no futuro o ecrã): o hub **age sobre** o iPad.
- **iPad → hub** (`ficha`, câmara, gaze): o iPad **alimenta** o hub.

Para a Raven, a segunda é a natureza dela: ==o iPad é a cara, os olhos e os
ouvidos; o Blackplague é a mente que vê.== É a doutrina — *um estado, N
observadores*: o iPad observa e reporta; o hub é quem sabe.

**O Golem da Dell não cabe no iPad.** O iOS não deixa correr Python, um
executável, um daemon em segundo plano, nem shell. O que já lá está é o
**Golem-browser** (`<Mao/>`), preso ao sandbox do Safari. Para uma mão **nativa**
no iPad há só três portas (secção 3).

---

## 3. As três formas de obter a câmara do iPad

| Via | O que dá | Precisa de | Limite |
|---|---|---|---|
| **Safari + HTTPS** | **vídeo ao vivo** (gaze, expressão, reconhecimento contínuo) | certificado confiado no iPad | setup único do certificado |
| **Atalho (Shortcuts)** | **foto** pontual (nativa), ficheiros em Files, detalhes do aparelho | criar 1 Atalho no iPad | não é daemon; dispara por URL; sem shell |
| **App nativo (Swift)** | poder total (câmara, ficheiros, background) | construir/assinar/instalar | projeto à parte (meses) |

**A regra que decide:** iOS Safari **só dá câmara/microfone em contexto seguro**
(HTTPS ou `localhost`). O iPad está em `http://192.168.18.105:5173` → a própria
ficha reporta `contexto_seguro: false`, e por isso a câmara está **bloqueada**.
==O iPad já diz que a porta está fechada; falta abri-la.==

---

## 4. O uso real: o reconhecimento é um CADEADO (segurança)

O objetivo não é «ver o Criador» por curiosidade — é **controlo de acesso à
dashboard da Raven**: ==ninguém abre a consola sem ser quem é.==

Desenho proposto (quando for necessário):

1. A consola abre **trancada** (ecrã de bloqueio, sem estado, sem canais).
2. O iPad captura o rosto (vídeo com HTTPS, ou foto por Atalho).
3. O **PC** calcula o *embedding* (ex.: InsightFace/face_recognition) e compara
   com os rostos **inscritos** (um registo local, nunca na nuvem).
4. **Conhecido** → desbloqueia a sessão (um *flag*/token curto, auditado).
   **Desconhecido** → fica trancado, e a tentativa **audita-se**.
5. **Liveness** (piscar, movimento, gaze) para uma foto impressa não abrir a porta.
   As *blendshapes* do MediaPipe (que o `visao.ts` já extrai) ajudam aqui.

**Honestidade:** o rosto sozinho não é autenticação forte. Para ações sensíveis
(shell, ficheiros, comandos), combina-se com o token/PIN — o rosto abre a
**dashboard**, o token abre o **poder**.

---

## 5. O furo que PRECEDE o cadeado (não se pode saltar)

Hoje, o hub **assina como `origem: "consola"`** qualquer pedido que chegue do
loopback. O proxy do Vite (exposto em `0.0.0.0:5173`) faz com que **um pedido da
LAN chegue ao hub como loopback**. Consequência: ==qualquer aparelho no Wi-Fi que
alcance a 5173 pode agir como a consola== — comandar o hub, ligar o `shell`
(`/api/rede/shell` também é assinado), ler ficheiros (`listar`/`ler_ficheiro`).

**Isto não é um detalhe:** um cadeado facial na entrada é teatro se a porta das
traseiras está aberta. Antes (ou ao mesmo tempo que) o reconhecimento, é preciso:

- **token por dispositivo** (o iPad guarda-o como já faz o Atendimento com
  `raven_atendimento_token`), ou
- o proxy **só aceitar IPs/MACs conhecidos**, ou
- o hub **não assinar** `origem:"consola"` para pedidos que trazem
  `X-Forwarded-For` de fora do loopback.

Até isso estar fechado, a dashboard **não está protegida**, por muito bom que o
reconhecimento seja.

**✅ Fechado (2026-10-19, F1).** O hub passou a distinguir **loopback de local**
(pelo `X-Forwarded-For`) e exige **token de dispositivo** — um `dispositivo_token`
no `rede.json`, **separado** da chave de controlo, enviado pelo iPad num cookie
`raven_dispositivo`. O PC (local) assina por si; a LAN sem token recebe **403**.
O pareamento faz-se **uma vez** com um link `?token=…` mostrado no PC
(Admin → MÁQUINA & FICHEIROS → *Pareamento de dispositivo*). *Provado:* LAN sem
token → 403; LAN com `X-Panel-Token`/cookie → 200; `/api/dispositivo` só no PC.

---

## 6. Fases (por ordem, com prova)

### F0 — Documentar (✅ esta nota)
A decisão, as duas coisas distintas, o estado atual e o furo. Nada se constrói
sem isto escrito.

### F1 — Fechar a LAN (pré-requisito de segurança) — ✅ FEITO (2026-10-19)
Token por dispositivo. **Prova:** um pedido da LAN sem token → **403**; a consola
do iPad com o seu token (cookie ou `X-Panel-Token`) → 200. O pareamento é um link
`?token=…` aberto **uma vez** no iPad.

### F2 — HTTPS no iPad (a porta da câmara)
CA local + certificado para `192.168.18.105`; o iPad instala e confia.
**Prova:** `contexto_seguro: true` na ficha do iPad e `getUserMedia` devolve vídeo.

### F3 — Olhos (gaze/expressão)
O `visao.ts` (MediaPipe) corre no iPad e envia ao hub **só métricas** (landmarks,
gaze, blendshapes) a ~10 Hz. **Prova:** o hub mostra o estado do rosto do
observador sem receber vídeo.

### F4 — Reconhecimento + cadeado da dashboard — ✅ v1 (foto)
Inscrição de rostos (local) e *embeddings* no PC: **feito**. O **ecrã de
bloqueio** existe: a LAN abre trancada, um rosto conhecido desbloqueia **30 min**,
e desconhecido fica fora. O PC (local) está **sempre aberto** e tem a válvula
«LIBERAR (SEM ROSTO)» (15 min). **Pendente:** *liveness* a sério (piscar/gaze) —
só com vídeo/HTTPS; hoje uma foto impressa ainda pode passar.
**Prova do cadeado (servidor):** LAN trancada → `/api/sessoes` e `/eventos`
**403**; depois do rosto → 200. O desbloqueio vive em memória: um reinício do hub
volta a trancar o dispositivo.

---

## 7. O custo do HTTPS (passo manual, uma vez)

1. Gerar uma **CA local** e um certificado de servidor com `SAN = IP:192.168.18.105`
   (e `localhost`, `127.0.0.1`).
2. Pôr o **certificado da CA** acessível por HTTP (ex.: `consola/public/ca.crt`)
   para o iPad o descarregar.
3. No iPad: **Ajustes → Perfil Descarregado → Instalar** e depois
   **Ajustes → Geral → Sobre → Confiança de Certificados** → ligar a confiança total.
4. Ligar o HTTPS no Vite (`server.https`/`preview.https`) e reiniciar.
5. Abrir `https://192.168.18.105:5173` no iPad.

**Nota:** o certificado está preso ao IP. Se o router mudar o IP do PC, o
certificado deixa de bater — convém **reserva de DHCP** (ou IP fixo).

---

## 8. Decisão de hoje

- **Não é fundamental agora.** Fica documentado para não se perder.
- Quando voltar, **a ordem é F1 → F2 → F3 → F4**: primeiro fechar a LAN, depois
  abrir a câmara, depois os olhos, e só então o cadeado facial.
- O que fica pronto e utilizável: ficha do iPad (o hub vê o iPad), ficheiros do
  iPad no PC, `mostrar`, e a mão nativa do hub (`info_maquina`, `listar`,
  `ler_ficheiro` — atrás de `permitir_shell`).

---

## 9. Registo de execução (2026-10-19/20)

### F1 — a LAN fechada (✅)
- O hub passou a distinguir **loopback de local** (`_local_verdadeiro`, via
  `X-Forwarded-For`) e a exigir **token de dispositivo**
  (`dispositivo_token` no `rede.json`, separado do `token` de controlo).
- O dispositivo envia-o num **cookie** `raven_dispositivo` (ou `X-Panel-Token`).
- `/api/dispositivo` (o token) só responde **ao PC**.
- **Provas:** LAN sem token → **403** (`escrita remota exige o token`); LAN com
  cookie/header → **200**; `/api/dispositivo` na LAN → **403**; PC local → **200**.

### Pareamento do iPad (✅)
- Link **`/api/parear?token=…`**: o **servidor** grava o cookie (`Set-Cookie`) e
  redireciona para `/#/admin` — ==não depende do JS nem do cache.==
- O proxy do Vite deixa passar o `Set-Cookie` (provado).
- Depois de pareado, o iPad anuncia-se com `capacidades = ver,mostrar` e **ficha**
  (`nucleos 8 · ecrã 1024×1366 @2x · GPU "Apple GPU" · toques 5 · contexto_seguro false`).
- Estado visível na Admin: `DISPOSITIVO: emparelhado (local|token)`.

### Reconhecimento por foto (✅)
- Motor local `visor/visao/reconhecer.py`: **YuNet** (deteção, limiar 0,6) +
  **SFace** (assinatura 128-d); `opencv-python-headless` + `pillow-heif`.
- Robustez: **EXIF orientation**, downscale 1600 px, **fallback de rotação**
  (escolhe a cara mais confiante), HEIC.
- **Multi-amostra:** até **5 assinaturas por nome** (inscrever com o mesmo nome
  acrescenta; reconhece pelo melhor score). `Marcus` tem **2 amostras**.
- **Scores reais:** 0,9403 / 0,9387 (primeiras fotos) · 0,5617 / 0,5875 (câmara do
  cadeado) · **0,8027 (20/10, cadeado)** · desconhecido 0,1592. Limiar 0,363 —
  ==sem afinação.==
- Privacidade: a foto é apagada; fica só a assinatura em `visor/visao/rostos.json`.

### Ficheiros do iPad → PC (✅)
- `POST /api/ipad/ficheiros` (texto ou base64) → guarda em **`visor/recebidos/`**
  com o nome limpo (`../../escape.txt` → `escape.txt`); limites 10 MB/ficheiro,
  20 ficheiros, 60 MB no total. `GET /api/ipad/ficheiros` lista.
- UI: **ENVIAR FICHEIROS DO iPAD** (o seletor nativo; sem HTTPS).

### Mão nativa do hub (✅)
- `info_maquina` · `listar` · `ler_ficheiro` — hardware e disco **reais** do PC.
- `info_maquina` é livre; `listar`/`ler_ficheiro` ficam atrás de **`permitir_shell`**
  (o disco é tão sensível como o shell).
- UI: **FICHA DA MÁQUINA**, caminho + **LISTAR**, clique para ler ficheiros.

### Cadeado da dashboard — v1 por foto (✅)
- Estado no hub (`_DESBLOQUEADOS`, chave = token do dispositivo, TTL **30 min**);
  **PC local sempre aberto**; válvula do PC **LIBERAR (SEM ROSTO)** (15 min).
- Trancado, a LAN só pode: `/api/bloqueio/*`, `/api/dispositivo/estado`,
  `/api/rostos/reconhecer`, `/api/rede/observar`, `/api/parear`.
- **Bloqueado:** `/api/sessoes`, `/api/sessao/*`, `/api/estado`, `/eventos`,
  `/api/fala`, `/api/comando`, `/api/ipad/ficheiros`, `/api/rostos/inscrever`,
  `/api/rede/shell` → **403**.
- **Provas:** LAN trancada → `/api/sessoes` e `/eventos` **403**; PC libera →
  **200**; PC tranca → **403** de novo. O rosto conhecido desbloqueia 30 min.
- **Ecrã:** `consola/src/paineis/Bloqueio.tsx` (câmara nativa `capture`, sem HTTPS).
- **Reinício do hub** volta a trancar o dispositivo (o estado vive em memória).

### Mensagens (✅)
- Depois do pareamento, as falas do iPad chegam ao hub e à sessão:
  `21:59:21 · 22:00:30 · 22:09:23` em `visor/falas/`.

---

## 10. Runbook (operações)

### Parear um iPad (uma vez)
1. No **PC**: Admin → **MÁQUINA & FICHEIROS** → *PAREAMENTO DE DISPOSITIVO*.
2. Copia o link **`http://<ip-do-pc>:5173/api/parear?token=…`**.
3. Abre-o **no iPad** (grava o cookie e cai em `/#/admin`).
4. Confirma: `DISPOSITIVO: emparelhado (token)`.

### Trancar / desbloquear
- **iPad:** refresh → «DASHBOARD TRANCADA» → **DESBLOQUEAR COM O ROSTO** → 30 min.
- **Sem rosto (emergência):** PC → Admin → **LIBERAR (SEM ROSTO)** (15 min).
- **Trancar já:** PC/iPad → Admin → **BLOQUEAR AGORA**.

### Inscrever um rosto (melhor com 2–3 fotos)
1. Admin → **RECONHECIMENTO FACIAL** → escreve o nome → **INSCREVER ROSTO**.
2. Repete com o **mesmo nome** (ângulos/luz diferentes) → acrescenta amostras.
3. **RECONHECER ROSTO** para testar; diz o score.

### Enviar ficheiros do iPad
- Admin → **ENVIAR FICHEIROS DO iPAD** → escolhe → aparecem em `visor/recebidos/`.

### Ver hardware/ficheiros do PC
- Admin → **FICHA DA MÁQUINA** (livre) · caminho + **LISTAR** · clique para ler
  (exige **SHELL ON** na secção MÃOS).

### Tokens e reset
- `rede.json`: **`token`** (controlo — nunca vai ao browser) · **`atendimento_token`**
  (CRM) · **`dispositivo_token`** (iPad, no cookie).
- **Desemparelhar/reset:** apaga `dispositivo_token` do `rede.json` e reinicia o
  hub; gera outro e o tablet antigo perde a prova.
- **Limpar rostos:** apaga `visor/visao/rostos.json`.

---

## Tecido (axónios do Palácio)

- Espelha: [[plano-rce-rede-2026-10-16|o RCE e a rede]] ·
  [[plano-agentes-nos-e-admin-2026-10-16|os agentes, nós e o Admin]].
- Fundamenta: a doutrina *um estado, N observadores* — agora com **N sentidos**.
- Serve: a **segurança da dashboard** da Raven.
