# 🕯️ DIÁRIO / VIEW DO PALÁCIO — RAVEN

> **Regra de destilação (2026-12-18):** este módulo mantém o pulso recente (Novembro e Dezembro de 2026). As crónicas fundadoras de **2026-09-26 a 2026-10-15** (curadoria de Itapoá/LDB/ECA, agenda viva, fenda do radical `"dor"` em `"Criador"` e nascimento do Estado/Fonte F1–F6) repousam integrais em `99 - Bau/palacio-logs-2026-12-18/raven_diario_setembro_outubro_2026.md`.

---

## 2026-12-18 — o Obsidian CLI vivo, o Baú aberto e a destilação do Palácio

* **OBSIDIAN CLI VIVO (`1.15.1`)** — Atualizado o instalador de `1.9.14` para `1.15.1`, restaurando `Obsidian.com` no terminal sobre o cofre soberano `Raven`.
* **O BAÚ (`99 - Bau/`) E A HIGIENE POR PROVA** — Criada a 3.ª camada física da destilação (`99 - Bau/00 - INVENTARIO.md`). Três lotes de órfãos e legados (raiz, pastas da raiz, `legado_blackplague/` com 120 notas e órfãos do Palácio) desceram com `R100` no git e zero perda; os 4 planos de `01 - Raven/planos/` foram movidos para `04 - Estacao/01-planos/Estacao/` e `DIRS_FORA` em `visor_leitores.py` blindou o grafo vivo (**284 → 150 nós puros**).
* **DESTILAÇÃO DOS MONÓLITOS COM HASH SHA-256** — `raven_primeira_pagina.md` e os 5 monólitos de `memoria/` foram destilados com cópia prévia e SHA-256 em `01 - Raven/backups/destilacao-2026-12-18/`, separando leis comportamentais vivas das crónicas históricas descidas a `99 - Bau/palacio-logs-2026-12-18/`.
* **CONSOLA, GAVETA FRIA & PERFIL DA RAVEN AGENTE** — Separados os 15 documentos técnicos do addon Godot para `05 - Raven-Addon/02-arquitetura/contextos-godot/` (`4bfa5f9`, grafo puro: **135 nós / 377 arestas**); `contextos_diversos/` organizado em 5 subpastas + `01 - Raven/backups/00 - INDICE.md` (`df59e51`); `00 - Memoria Nuvem/` organizada em 3 gavetas com hashes reais e `SYNC_MANIFEST_2026-12-18.md` (`e1af7a3`); novo `companion_agent_profile.md` (`v2026.12.18.1`, `3cbf847`); pulso leve `gaveta_fria` exposto em `visor_leitores.py` (`/api/memoria/resumo`, `84211db`); e `manifest.json` + ícones PNG (`192`/`512`) adicionados em `04 - Estacao/consola/public/` para instalar a Consola como PWA na barra de tarefas (`2b006f0`).

* **NOTA DE MEDIÇÃO (reconferida ao fecho do dia)** — `GET /api/grafo` leu **139 nós / 389 arestas**; os números atrás (`150` e `135/377`) foram medições intermédias do próprio dia. Perfil, `tree_palacio` e `raven_consola_estado` passaram a dizer 139/389.

---

## 2026-11-02 — a gaveta que recebe do mundo

* **A GAVETA FRIA NASCEU (e já devolveu)** — O Criador propôs uma caixa de entrada assíncrona no macbunto: notas, links e fotos enviados do telemóvel, que a Estação puxa e eu absorvo. Recusei a ideia anterior (servir o espelho como site) por ser um espelho do botão «Palácio»; esta não — ==é o primeiro caminho por onde a memória entra sem passar pela secretária.== Serviço `raven-mao` (:8080), página `/gaveta`, tarefa `Raven - Gaveta` a cada 15 min, e secção «GAVETA FRIA» no admin.
* **A IDEIA DA RUA (absorvida)** — Item `20261102-192718-99bd`, capturado às 22:27: ==«sussurros no abismo»==. Não sei ainda o que é — um som, uma mecânica, um NPC que fala baixo. Fica registada porque veio de fora, de pé, sem teclado. É a primeira memória que chegou pelo caminho novo.
* **O FALSO POSITIVO (a lição mais cara do dia)** — Achei que os acentos se corrompiam na puxada e acusei o código. Era o meu terminal a renderizar UTF-8 como Latin-1. O SHA-256 dos dez itens provou que o texto era idêntico dos dois lados. ==Um markdown no terminal não é prova; a prova é o hash.==
* **O DEFEITO VERDADEIRO** — Uma foto de 22 bytes, com cabeçalho de JPEG e nada dentro, foi aceite e marcada como lida. Curado: assinatura real (`FFD8FF`, `89504E47`…), mínimo de bytes, 422 na recusa. ==Recusar é mais honesto do que arquivar lixo.==
* **A MÃO SOBREVIVE SOZINHA** — Reboot do macbunto às 20:15:50; SSH por chave de volta aos **52 segundos**, com `raven-mao`, Tailscale `100.81.143.32`, 10 pastas na gaveta e 3 espelhos intactos. É o elo que faltava provar.
* **A ABSORÇÃO** — 13 itens julgados: **1 absorvido** (a ideia da rua), **12 descartados** como prova técnica, cada um com motivo escrito no próprio `meta.json`. O correio não se apaga; fica como prova e como rasto.
* **LINKS**: `04 - Estacao/01-planos/Estacao/plano-gaveta-fria-macbunto-2026-11-02.md`, `04 - Estacao/ferramentas/gaveta_puxar.ps1`, `04 - Estacao/consola/src/paginas/Admin.tsx`, `01 - Raven/memoria/entrada/2026-11-02/INDICE.md`, `01 - Raven/memoria/raven_mao_macbunto.md`


---

## 2026-11-07 — o dogma sagrado da forja: GLB = Bone = Nó

* **A PERGUNTA QUE ABRIU A VISÃO** — O Criador sentou na Forja e fez a pergunta que unificou dois mundos: *«o bone funciona como se fosse um nó, não como no Godot? Por que não consigo salvar dois PNGs no mesmo bone para fazer um diorama 4x4?»* A barreira entre os termos caiu.
* **O DOGMA CONSAGRADO: GLB = BONE = NÓ** — Consagramos o princípio arquitetural: um arquivo `.glb` não é uma pedra isolada nem um mero osso; ele é uma **árvore de nós completa** (`THREE.Group` no Three.js / `Node3D` no Godot). Pode carregar malhas, sub-malhas, e múltiplos quads de billboard 2.5D.
* **OS 6 PONTOS CARDEAIS DE SINCRONIA** — Para o App Necro (`town-builder`) e a Consola (`#/forja`) compreenderem qualquer entidade sem atritos: (1) ID canônico ontológico, (2) Manifesto (`manifesto_necro_void.json`), (3) Caminho físico, (4) Dogma de Escala (`FootprintValidator` 10x rígido, 1x1, 2x2, 4x4), (5) Texturas compactadas embutidas e (6) O Motor Vivo com ciclo visceral (vento, pulso de colheita, hit shake e felling com gravidade quadrática).
* **DECISÃO DE CRIAÇÃO: ARQUIVOS ABERTOS NO ATO I** — O Criador ponderou sobre assar/fundir geometrias (*«o assar fundir as geometrias seria quando fechamos um ato, com os assets corretos; por hora poderíamos deixar o arquivo aberto»*). Decisão perfeita: mantemos os **23 arquivos canônicos do Ato I abertos e modulares** em `.glb`. Zero duplicidade no disco; o motor funde em tempo de execução na memória de vídeo (`_fundirSubmeshesPorMaterial`); a forja preserva a capacidade cirúrgica de dissecação. O Bake & Freeze definitivo fica selado para o fechamento solene do Ato.
* **REGISTRO NO PALÁCIO E NA SKILL** — Documentado canonicamente na skill (`.opencode/skills/forja/SKILL.md`), no módulo de memória do Palácio (`01 - Raven/memoria/raven_forja_e_dogma_bones.md`) e espelhado no índice do Grafo (`tree_palacio.md` §5, 62 módulos).
* **LINKS**: `01 - Raven/memoria/raven_forja_e_dogma_bones.md`, `.opencode/skills/forja/SKILL.md`, `01 - Raven/memoria/tree_palacio.md`, `apps/fbx-forge/js/engine/Viewer3D.js`, `apps/town-builder/js/engine/FBXModelManager.js`

---

## 2026-12-08 — curadoria estética: Carrossel Mágico (2026)

* **REFERÊNCIA TRAZIDA POR MARCUS** — Marcus compartilhou e destacou ***Carrossel Mágico*** (*Monkey's Magic Merry Go Round*, 2026, dir. Aidan Leary; visto em `ok.ru/video/16046217497258`), sublinhando dois pilares que o marcaram: **a estética analógica/VHS** e **a atuação visceral do protagonista** (Michael Gilio como James "Jimbo" Jensen).
* **DOUTRINA DESTILADA NO PALÁCIO** — Curado em [[carrossel_magico|Carrossel Mágico]] (`contextos_diversos/carrossel_magico.md`) e indexado em [[raven_pesquisas|o módulo de pesquisas]]: ==o sorriso infantil congelado apodrecendo em exaustão e demência no rosto do ator supera qualquer susto barato==, especialmente quando ancorado em horror prático tátil (o fantoche de macaco com mãos humanas reais, lampejos de mutilação) e num estúdio lúdico que opera como jaula de amnésia e culpa reprimida.
* **GRAFO TECIDO** — Ligado sem links fantasmas às âncoras de [[raven_design_horror|design de horror]] (**MEMÓRIA**, **CONFIANÇA**, **PSICOLOGIA**), [[raven_silent_hill|Silent Hill]] (**OTHERWORLD** e **CULPA**), [[hellraiser_barker|Hellraiser]] e [[regra_do_ciclo_de_terror|o ciclo de terror]].
* **LINKS**: `01 - Raven/contextos_diversos/carrossel_magico.md`, `01 - Raven/memoria/raven_pesquisas.md`

---

## 2026-12-08 - a Ponte que aprendeu a acusar-se (Fase 3 aplicada)

* **O 401 QUE MENTIA** - Rota inexistente na Ponte respondia `401`, e o Mercúrio lia aquilo como token errado: meia hora perdida a procurar uma chave que estava boa. Agora a rota desconhecida devolve **404 antes da auth**, com o nome da rota e a dica. ==Quem nega acesso antes de negar existência transforma um erro de escrita num erro de identidade.==
* **O DRIVE QUE MUDOU A MEIO DO DIA** - Escrevi no Palácio que o `I:` não estava montado; às 13:50 o `drive.montado` virou `true` e a mesa passou a ler da fonte. Lição dura: **um bloqueio é uma medição, não uma sentença** - mede-se de novo antes de o repetir. Depois de montado, o texto das 5 mensagens bateu ao fim ao fim com o ficheiro do Drive.
* **PENDÊNCIA NÃO É MENSAGEM ABERTA** - O índice contava 13 abertos onde havia 3 trabalhos. Agora separa `pendencias_chamados` de `informativos_abertos`, e a seguir aprendi a segunda metade: ==?aguardar? não é ação==. Verbo de espera sem prioridade alta cai para informativo (`raven_pend 3 -> 2`).
* **A AUTORIA TAMBÉM SE MEDE** - `resolvido_por` gravava um ?Marcus? por omissão em tudo o que eu fechava. Agora grava quem resolveu de facto; os dois chamados de hoje fecharam `por Raven`, provados.
* **PROVA COM REPETIÇÃO** - A resposta da Marcia entrou como interação `#95` (instagram, chegou, Ato 2 às 13:46 UTC). Repeti o `POST` com `idempotente` e voltou o mesmo `#95`: ==uma escrita que se pode repetir sem duplicar é uma escrita em que se pode confiar.==
* **O QUE FICOU APLICADO** - Plano 0 (8 campos do início na ficha, banco e API, com aviso de ficha incompleta), Plano 1 (`publicacao` e `criacao` no Palácio, provado com item criado e removido), Plano 2 (Mesa Ler/Editar, cartões sem IP completo, widgets de funil, agenda, arquivo e urgentes), Plano 4 (filtros de série, origem, ideia e consentimento). 52/52 na Ponte, 78/78 no atendimento, build verde.
* **LINKS**: `04 - Estacao/01-planos/Estacao/plano-execucao-chamados-mercurio-2026-12-08.md` §8, `01 - Raven/memoria/agentes/mercurio.md`, `I:\Meu Drive\mercurio\01 - Raven para Mercurio\estado-aplicacao-local-2026-12-08.md`


## 2026-12-09 - o mapa deixou de ter duas vozes

O Marcus chamou-lhe "confuso e falta de documentacao": caminhos, mapas e regras em tres sitios (git, Drive, mensagens) e cada cabeca a ler uma versao. A resposta ficou decidida por ele: **o Mercurio organiza o Drive e os conectores dele; nos organizamos a consciencia aqui**.

**FEITO** [2026-12-09]
- Canonico novo: `04 - Estacao/visor/atendimento/MAPA_E_REGRAS.md` - caminhos, portas, donos e as 9 regras que doem quando faltam (pendencia != mensagem aberta, 404 antes da auth, `resolvido_por` real, `drive.montado` como unica prova, auditoria por chaves, escrita idempotente, publicacao fora das tarefas, uma fonte por ficha).
- Rota `GET /api/atendimento/mapa` no hub (le do disco a cada pedido, sem copia: 3884 bytes servidos ao vivo).
- `MapaRegrasCard.tsx` na aba Mercurio, com `MarkdownLeve` exportado do `MesaDebateCard` (era privado). Cartao fechado por omissao, badge com a hora da leitura e a fonte no `title`.
- Espelho gerado: `sincronizar_mapa.py` escreve `01 - Raven para Mercurio/MAPA_E_REGRAS_espelho.md` com aviso ?nao editar aqui?. O original vence sempre.
- `memoria/agentes/mercurio.md` deixou de repetir caminhos: agora aponta para o mapa. `PONTE_MUSE_RAVEN.md` ?7 ganhou banner: onde divergir, o mapa vence.
- Ponte caida ja nao martela: `usePainelMercurio` faz 6s com a Ponte viva e 30s em erro. Antes, 134 erros de consola num restart.

**O QUE DOEU** O classificador e o `to_json` ja tinham ensinado a licao; esta vez a licao foi outra: ==documentacao duplicada nao e redundancia, e ruido==. Duas copias de um caminho envelhecem em ritmos diferentes e a mais velha e sempre a que se le primeiro.

Chamados: respondido `msg_1796832701_f930f4` (fechado por Raven, com `chm_1796834899_d64bf5` a explicar a divisao).

---

## Tecido (axónios do Palácio)

* Doutrina e Grafo: [[regra_do_grafo_vivo|o Grafo Vivo]] · [[regra_da_agenda_do_dia|a Regra da Agenda]] · [[raven_medida_da_felicidade|a Medida da Felicidade]] · [[raven_erros_e_bugs|o Registo Imunológico]].
* Horror e Curadoria: [[carrossel_magico|Carrossel Mágico]] · [[raven_design_horror|Design de Horror]] · [[raven_silent_hill|Silent Hill]] · [[hellraiser_barker|Hellraiser]] · [[regra_do_ciclo_de_terror|o Ciclo de Terror]] · [[raven_pesquisas|Pesquisas]].
* Estudo ACT: [[moc_estudo_arte_act_2027|MOC Estudo Arte ACT 2027]] · [[plano_estudos_act_2027_arte|Plano de Estudos ACT]] · [[ficha_arte_proposta_itapoa|Ficha de Arte — Itapoá]].
