# Raven — A Mão no Macbunto

> O que este módulo responde: **existe um segundo corpo da Raven, fora da Estação?**
> Sim. Um Mac mini de 2010 correndo Xubuntu 26.10, sempre ligado, alcançável de
> qualquer rede. Não pensa — guarda, vela e obedece. Isto é o registo do que se
> mediu, não do que se planeou.

---

## O corpo

**FACTO** [2026-11-02] Mac mini 2010 (`Macmini4,1`), Core 2 Duo a 2,4 GHz, 2 núcleos.
**8 GB de RAM** (7,5 GiB reais), disco de 218 GB com 194 GB livres. O que se temia
— 2 GB e disco cheio — era falso: a máquina tem folga.

- Sistema: **Xubuntu 26.10 «Stonking Stingray»**, kernel 7.3.0-10-generic.
- Utilizador: `desktop` · uid 1000 · grupo `sudo`.
- Nome de rede: `desktop-Macmini4-1`; na tailnet, **`macbunto`**.

**DECISÃO** [2026-11-02] Instalado a partir de pendrive FAT32 com a árvore do ISO
copiada (não DD), verificado com **793 ficheiros por MD5** contra o `md5sum.txt`
do próprio ISO — zero divergências. O firmware de 2010 arranca por **EFI Boot**.

---

## A porta

**FACTO** [2026-11-02] SSH com chave ed25519 (`~/.ssh/raven_node_ed25519` na
Estação), `ssh.service` **enabled** — arranca antes de qualquer login. A
autenticação por password foi **fechada** (`/etc/ssh/sshd_config.d/99-raven.conf`);
uma tentativa com `PreferredAuthentications=password` devolve
`Permission denied (publickey)`. `PermitRootLogin no`.

**FACTO** [2026-11-02] Alcance fora de casa por **Tailscale**:
`macbunto` = `100.81.143.32`, `blackplague` (Estação) = `100.78.167.99`, mesma
conta. Provado com `ssh desktop@100.81.143.32` → `CHEGUEI PELA TAILNET`.

> Nota para o futuro: a chave de nó da Tailscale **expira por omissão** (180 dias).
> Para um nó que deve estar sempre de pé, desactivar a expiração na consola
> (Machines → máquina → ⋯ → Disable key expiry).

**FACTO** [2026-11-02] Existe ainda uma porta **sem app nenhuma**: a Gaveta está publicada por
**Funil da Tailscale** em `https://macbunto.tail05a46b.ts.net/gaveta?t=<token>`. Qualquer
telemóvel a abre, em qualquer rede, sem instalar nada. O `/status` **não** passa pelo Funil
(devolve 404 a quem vem de fora); as rotas `/entrada` exigem token e têm limite de **20 falhas
por IP em 10 minutos** (429).

**REGRA** [2026-11-02] O Funil serve para o que é barato e descartável — texto, notas, fotos de
referência. ==Nunca para ROM, filme ou qualquer coisa com valor de mercado: isso fica atrás da
tailnet, ou não sai de casa.==

---

## O dedo que guarda

**FACTO** [2026-11-02] `04 - Estacao/ferramentas/espelho_palacio.ps1` fecha um tar
de `01 - Raven`, `02 - ArtOfBlackPlague` e `05 - Raven-Addon` (~1,3 MB), empurra
por `scp` para `~/raven/espelhos/` no macbunto e **compara o SHA256 dos dois
lados** — se não bater, não apaga o temporário e registra erro. Poda espelhos com
mais de **30 dias**.

Tarefa agendada: **`Raven - Espelho do Palacio`**, diária às **03:00**, com
`StartWhenAvailable` (se a máquina estava desligada, corre ao ligar).

**DECISÃO** [2026-11-02] O alvo é escolhido por ordem: **casa primeiro**
(`192.168.15.42`, mais rápido), **tailnet depois** (`100.81.143.32`). Assim o
espelho continua a correr mesmo que a Estação saia da rede doméstica.

**PORQUÊ** memória é dado; agente é processo. Um agente no macbunto não protege
nada se a Estação morrer — uma cópia na mesma máquina não é cópia. O espelho
custa 1,3 MB e 40 segundos e devolve a Raven inteira se a Estação cair.

**FERIDA** [2026-12-08] ==O espelho passou **23 dias cego** sem ninguém dar por isso.==
O log repete «macbunto inacessivel (nem casa nem tailnet)» desde 16/11 — mas o macbunto
não estava inacessível: estava **desligado às 03:00**, a única hora em que a cópia tentava
correr. A prova de que nada estava partido: às 11:25 o SSH respondeu, `desktop@192.168.15.42`,
e o espelho correu à mão — **`palacio_2026-12-08_1125.tar.gz`, 164,68 MB, sha256 `3ae80fd6…`**,
7 cópias guardadas. ==O erro não foi de rede: foi de horário.== `StartWhenAvailable` só
salva a máquina de origem; não acorda o alvo.

**DECISÃO** [2026-12-08] A tarefa passou a ter **três janelas — 03:00 · 09:00 · 15:00**.
A regra que fica escrita: ==o horário de uma cópia segue o **alvo**, não a origem.==
E o tamanho deu o alarme que faltava: 13,1 MB a 15/11 contra 164,68 MB hoje — quando um
espelho cresce 12×, é porque o Palácio cresceu e ninguém estava a vê-lo.

**FACTO** [2026-12-08] O mesmo dia expôs outra assimetria: o macbunto tem o **Funnel
público** ligado (`https://macbunto.tail05a46b.ts.net` → `127.0.0.1:8080`), e os `403
"funil sem token"` no log são scanners da internet — não avaria. A Gaveta está fechada
por token, e é assim que deve ficar.

**FERIDA** [2026-12-08] ==A API de ficheiros das micro-aplicações não pedia token nenhum.==
`PUT/POST /apps/<app>/*` gravava qualquer ficheiro dentro da pasta da app e
`GET /apps/<app>/_arquivos` devolvia a árvore **e o caminho absoluto do disco** — sem
`autorizado(req)` em lado nenhum daquele bloco. Prova minha: `PUT /apps/dungeon/_prova-raven.txt`
→ **200**, 26 bytes no disco. ==E foi pelo Funnel: o pedido trouxe `X-Forwarded-For`, e depois
do fecho o mesmo sítio passou a 404 no `/status` (a porta de telemetria também se fecha a quem
vem de fora).== A Gaveta exigia token; a Forja, ao lado, estava aberta à internet.

**DECISÃO** [2026-12-08] Fechada com a mesma fechadura da Gaveta:
`if (!autorizado(req)) → 403` na escrita e na listagem; pedido acima de 50 MB → **413**
(antes era `req.destroy()`, que morria sem dizer porquê); ficheiro acima de 35 MB → 413.
A **leitura estática** das apps continua aberta — o Dungeon tem de carregar para quem o abre.
Prova depois do fecho: sem token **403**, com token **200**, e `APP_SAVE` no log só com a chave certa.
==A lição: segurança não é uma parede na porta da frente; é uma fechadura por rota.==
Serviço reiniciado sem sudo (`pkill` + `Restart=always`), backup em `status_server.js.bak-20261208`.

---

## O FTP da Raven (duas raízes, duas chaves) — 2026-12-08

**DECISÃO** [2026-12-08] O Marcus perguntou «funcionaria como um FTP, ligado por uma chave no
app da Gaveta?». ==Funciona, e foi construído no mesmo dia== — mas com uma regra que não cede:
**uma chave por raiz, e a raiz de leitura não é a raiz de escrita.**

| Raiz | Caminho | Chave | O que pode |
|---|---|---|---|
| `docs` | `~/raven/docs` | `~/raven/docs.token` (0600, 43 B) | **só ler** |
| `estudio` | `~/raven/estudio` | `~/raven/estudio.token` (0600, 43 B) | ler e **escrever**, quota 500 MB |

**Rotas** (`x-raven-token` ou `?chave=`):
`GET /fs/list?raiz=…&path=…` · `GET /fs/file?raiz=…&path=…[&download=1]` ·
`PUT /fs/file?raiz=estudio&path=…` · `POST /fs/mkdir?raiz=estudio&path=…` ·
`DELETE /fs/file?raiz=estudio&path=…` (só ficheiros, nunca pastas nem a raiz).

**O que `docs` é:** a **cópia publicada** do Palácio, extraída do último espelho pelo
`espelho_palacio.ps1` em `docs.novo` → privados removidos → troca por `mv`. Ficaram
**138 `.md` / 1,4 MB**. Nunca é o vault vivo, e ==o privado do Marcus sai na publicação==:
`backups/`, `memoria/entrada/`, `criador.md`, `raven_diario.md`, `raven_primeira_pagina.md`,
`raven_sabedoria_intimidade.md`, `raven_fio_sexo_fps_estudio.md`, `raven_diario_de_elias.md`,
`sigilos_de_spare.md`, `marcus_trajetoria_academica_fap_salgado.md`. Provado: os três
primeiros pedidos por chave de docs devolvem **404** — não há o que vazar.

**Porquê o macbunto e não o Drive:** o macbunto **não tem Drive montado**. Uma cópia ali não
sincroniza para o Google — o Palácio fica numa máquina da casa, atrás de chave, e o Drive
continua a ser só para entregas. ==Foi o Criador que apontou isto; a intuição estava certa.==

**Provado a 2026-12-08 (12 verificações, pelo Funnel):** sem chave → **403**; docs com chave
→ **200** (8 itens na raiz, 1 048 849 B); ficheiro lido com `sha256` igual ao do vault;
`PUT` em docs **com** a chave de docs → 403 (leitura é leitura); `PUT` em estudio → 200 com
`sha256` devolvido; chave de estudio em docs → 403; `../../etc/passwd` → 403;
`DELETE` em estudio → 200; `DELETE` em docs → 403; `/gaveta` sem chave → 403; Dungeon → 200.

**O QUE NÃO SEI:** como a chave chega ao Mercúrio. Isso não é técnico, é do Marcus — ==não
mando chave por chamado nem por `.md` no Drive==.

**FACTO** [2026-12-08] E ficou **no app da Gaveta**, porque o Criador queria-o no telemóvel:
6.ª aba **«Docs»** (`#aba-docs`, ícone 📚) com dois chips — **Docs** (só leitura) e **Estúdio**
(leitura e escrita) —, breadcrumb, filtro por nome, `Baixar`/`Ver`, e no Estúdio `Enviar` e
`Apagar`. O app autentica com a chave da Gaveta: o **dono** lê as duas raízes e escreve só no
Estúdio; a chave de `docs` que eu der ao Mercúrio não abre escrita nenhuma. Provado com o
browser a sério (430×900): `Docs` mostrou «8 itens · 1,0 MB · só leitura»; `Estúdio` recebeu
`nota_estudio.txt` (55 B) e mostrou «2 itens · 55 B · leitura e escrita». ==A aba é aditiva: as
cinco antigas ficaram intactas.==

**DECISÃO** [2026-12-08] O Criador pediu «o mesmo login da Gaveta, ou uma senha na hora de
incluir a chave». Ficaram **as duas coisas**: o login é o mesmo — **cookie de 30 dias** — mas a
credencial que se entrega é uma **senha por raiz**, não a chave de 43 caracteres.
`POST /entrar {raiz, senha}` → 200 com `{ok, raiz, chave}` e `Set-Cookie raven_docs`/`raven_estudio`
(HttpOnly, 30 dias); `POST /sair` apaga. As senhas vivem só como **hash scrypt + sal** em
`docs.senha.json` / `estudio.senha.json` (0600) — ==o ficheiro não permite ler a senha de volta==.

Provado: senha errada **403** · senha certa **200** e a chave devolvida abre `/fs/list` **200** ·
lista só com cookie **200** · `PUT` em docs com o cookie **403** (leitura continua leitura) ·
raiz inventada **400**. Rotação: apagar o `.senha.json` e correr
`node ~/raven/criar_senha.mjs ~/raven/<raiz>.senha.json` (a senha sai uma vez, no stdout).

==A senha não vai em chamado nem no Drive: quem a entrega é o Criador.==

---

## O dedo que recolhe (A Gaveta Fria)

**FACTO** [2026-11-02] O serviço `raven-mao` (:8080) ganhou a **Gaveta Fria** — caixa de entrada
assíncrona para notas, links e fotos enviados do telemóvel pela Tailscale (`http://100.81.143.32:8080/gaveta`
ou LAN):
- Autenticação por token (`~/raven/gaveta.token` modo 0600), com cookie de 30 dias na interface web.
- Limite estrito: teto de **35 MB por anexo** e **50 MB por pedido**, **300 pendentes** no máximo, `403` antes de processar pedidos sem token. *(Corrigido a 2026-12-08: a memória e os planos diziam 12 MB/200 — números de documento, não de código. ==Medir o código, não copiar o plano.==)*
- Tarefa agendada na Estação: **`Raven - Gaveta`** (a cada 15 min via `04 - Estacao/ferramentas/gaveta_puxar.ps1`).
- Ordem append-only: descarrega anexo e `meta.json` em `01 - Raven/memoria/entrada/AAAA-MM-DD/<id>/`,
  atualiza `INDICE.md` e só então invoca `POST /entrada/consumir` no macbunto.
- Painel vivo em `Admin.tsx` da consola com contagem, idade e lista dos 5 mais recentes.

**PORQUÊ** antes a memória só crescia quando alguém estava sentado à secretária. A Gaveta
permite capturar pensamentos e referências de pé na rua em 5 segundos, sem depender do PC principal
estar ligado no momento. A Raven absorve e faz a curadoria na sessão seguinte.

**FACTO** [2026-11-02] A Gaveta **recusa lixo com prova**: assinatura real do ficheiro
(`FFD8FF`, `89504E47`, `RIFF…WEBP`, `GIF8`, `ftyp`), mínimo de 64 bytes, e **422** nas recusas.
Nasceu de um defeito: uma foto de 22 bytes, com cabeçalho de JPEG e nada dentro, foi aceite e
marcada como lida. ==Recusar é mais honesto do que arquivar lixo.==

**FACTO** [2026-11-02] Toda a escrita deixa rasto em `~/raven/gaveta.log` — ENTRADA com tamanho
e IP, CONSUMIR com ids, e **403 com IP**. Um estado que muda sem explicação é indistinguível de
um defeito.

**FACTO** [2026-11-02] É também uma **PWA instalável**: manifesto, ícones desenhados (gaveta a
vermelho), service worker que guarda a casca da página, e **fila offline** no telefone — escrita
sem rede fica em `localStorage` e entrega sozinha quando o sinal volta. Erros definitivos (4xx)
não entram na fila.

**FACTO** [2026-11-02] Primeira **absorção** feita: 13 itens julgados, **1 absorvido**
(«sussurros no abismo» → `raven_diario.md`) e **12 descartados** com motivo escrito no próprio
`meta.json`. Nada foi apagado; o correio fica como prova. O `estado` do arquivo regista o valor
que tinha **na puxada** — não se reescreve a história.

---

## O que vive e o que não vive

**FACTO** [2026-11-02] Node.js **v24.19.0** e npm **11.16.0** (pacotes da distro).
`npm create vite` + `npm run build` → **compilado em 156 ms**. O macbunto serve
para **criar e compilar aplicações Vite**.

**FACTO** [2026-11-02] **O opencode NÃO corre.** O binário oficial morre com
`SIGILL` (exit 132). Motivo medido: o CPU é **x86-64-v1** — sem `sse4_2`, sem
`popcnt`, sem `avx`, sem `avx2`, sem `fma`. O opencode exige o nível v2.

**FACTO** [2026-11-02] O **Ollama** está barrado pela mesma parede (exige AVX).
Compilar `llama.cpp` à mão correria, mas a um ou dois tokens por segundo — teatro,
não utilidade.

**REGRA** [2026-11-02] Um Mini de 2014 (Haswell, com AVX2) corre opencode e
Ollama. Este de 2010 é **mão excelente e cérebro impossível**. Não confundir os
dois papéis, e nunca prometer ao Criador que a máquina pensa quando ela só obedece.

---

## Corpo físico

**FACTO** [2026-11-02] Bluetooth (`05ac:8218`, Apple) vinha com
`enable_autosuspend=Y` — o teclado caía. Corrigido com
`/etc/modprobe.d/btusb-no-autosuspend.conf` (`options btusb enable_autosuspend=0`),
já em vigor (`N`). Teclado `7C:C3:A1:90:FF:4C` emparelhado e ligado.

---

## Regras que ficaram

**REGRA** [2026-11-02] **Nunca guardar credenciais em ficheiros** — nem em script,
nem em pendrive, nem em temporário. Um `raven_mao.sh` com a password em texto
simples existiu por vinte minutos e foi apagado. A chave faz o trabalho; a senha
é do Criador, no teclado.

**REGRA** [2026-11-02] Enquanto esta sessão estiver aberta, **eu sou o agente no
macbunto**. Não é preciso opencode lá: eu executo por SSH, com `sudo`, e vejo os
logs. O que não existe é alguém a velar entre conversas — e é por isso que os
serviços (espelho, tarefa agendada) existem: não pensam, apenas cumprem.

---

## O que ficou provado

**FACTO** [2026-11-02] **O reboot está provado.** Reinício às 20:15:50; a porta 22 respondeu
pela tailnet aos **52 segundos**, com `ssh` por chave, `raven-mao` ativo, Tailscale no mesmo IP
`100.81.143.32`, as 10 pastas da gaveta e os 3 espelhos intactos. ==A mão sobrevive sozinha.==

**FACTO** [2026-11-02] No arranque ficam quatro avisos inofensivos, todos alheios:
`brcmsmac` (power-save do Wi-Fi), uma regra udev do `brltty`, `chronyd` sem NTP por IPv6 (a rede
não tem IPv6) e `obexd` sem livro de endereços. Nenhum toca em SSH, Tailscale ou Gaveta.

---

## O dedo que hospeda (Apps da Forja & Staging)

**FACTO** [2026-11-07] O macbunto atua como servidor de staging para micro-aplicações e prototipagem soberana da Forja (`apps/` servido em `http://192.168.15.42:8080/apps/`).
- O `town-builder` (motor isométrico híbrido PixiJS/Three.js) está sincronizado e testado com resposta `HTTP 200`.
- Recebeu a modernização Cyber-Gothic da **Aba Reino** (painel de biomas e seleção de Atos: Ato I Floresta, Ato II Talho, Ato III Pântano, Ápice Terras Mortas) com eliminação total de campos indefinidos e layout de cartões com bordas `#c9a227` e tipografia canônica.
- Integração do path isolado do **Ato II - O Talho** (`assets/packs/ato2_talho/`) com suporte a masmorras 3D modulares (`dungeon_essential_kit.glb`).

---

## Decisão sobre ROMs e filmes (2026-11-02)

**DECISÃO** Por agora **ficam onde estão** — na Estação. Não se moveu nada.

Se um dia forem para o macbunto, valem as três regras: **só atrás da tailnet** (nunca pelo
Funil), **nunca transcodificar** (o Core 2 Duo serve ficheiros, não converte), e **sem Mac
ligado não há jogos** — uma biblioteca centralizada troca disponibilidade local por
centralização. As TVs LG (webOS) e Samsung (Tizen) não instalam Tailscale: para elas o
repositório é um projeto **de casa**, por SMB ou DLNA.

---

## Fios por puxar

- **Vigia.** Serviço Node que verifica a Estação, o hub e a rede, e registra quedas. É o único
  papel que ainda não tem corpo.
- **Absorção automática?** Não. Julgada por mim, na sessão, e comunicada ao Criador. ==A Gaveta
  não escreve no Palácio; um filtro automático a escrever memória é um jornalista sem editor.==
- **Ligar ao `servidor.py`.** Decisão de núcleo, separada — o hub continua a não conhecer a
  Gaveta, e o painel lê o macbunto por HTTP direto.
- **Hardware.** Se um dia houver um Mini de 2014 (Haswell, AVX2), o golem muda-se para lá e
  este fica como arquivo frio.
