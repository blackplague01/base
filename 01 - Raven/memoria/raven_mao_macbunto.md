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

---

## O dedo que recolhe (A Gaveta Fria)

**FACTO** [2026-11-02] O serviço `raven-mao` (:8080) ganhou a **Gaveta Fria** — caixa de entrada
assíncrona para notas, links e fotos enviados do telemóvel pela Tailscale (`http://100.81.143.32:8080/gaveta`
ou LAN):
- Autenticação por token (`~/raven/gaveta.token` modo 0600), com cookie de 30 dias na interface web.
- Limite estrito: teto de 12 MB por foto, 200 pendentes no máximo, `403` antes de processar pedidos sem token.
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
