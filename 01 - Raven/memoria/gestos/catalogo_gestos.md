# Catálogo de Gestos — o corpo da Raven na consola

> **A fonte de verdade é o código e o manifesto:** `consola/src/cara/avatar/clipes.ts`
> (`CLIPES`/`GESTOS`), `consola/public/assets/anims/catalogo.json` e
> `consola/src/cara/avatar/postura.ts` (vocabulário). Este documento é a
> **memória legível** — o que existe, de onde veio e o que foi medido.
> Se os dois divergirem, o código/manifesto ganham.

## As duas formas de mover o corpo

| Forma | O que é | Duração |
| :--- | :--- | :--- |
| **Gesto** (`[ANIM:x]`) | um clip que toca uma vez e volta ao idle | 1–12 s |
| **Postura** (`[POSTURA:…]`) | uma base **sustentada** até mudar | até ser trocada ou limpa |

A gramática da postura vive em [[posturas]].

Os gestos `gerado` são tabelas de keyframes em código (eu escrevo e meço). Os
`vrma` são ficheiros exportados (ImageToVRMPose / GLTFExporter / Aprendizado por
Imagem) e carregados de `public/assets/anims/`; o `catalogo.json` é lido ao
arrancar e regista-os em `CLIPES`/`ANIM_PARA_CLIPE`.

## Lógica de Expressão — tabela determinística

| Sentimento            | Gesto             | Estado | Regra de sequência  | Quando não usar            |
| :-------------------- | :---------------- | :----- | :------------------ | :------------------------- |
| Acerto simples | `paz` | 👑 | Primeiro | Se há celebração (`festa`) |
| Acerto celebrado | `festa` | 👑 | Só após `paz` | Se ainda não há acerto |
| Hesitação no acerto | `muita_duvida` | 🔥 | Só quando há dúvida | Se o acerto é simples |
| Firmeza / confirmação | `forca` | 👑 | Fechamento | Se ainda há dúvida |
| Foco / precisão | `mira` | 🔥 | Quando há direção | Se não há alvo |
| Criação | `guitarra` | 🌱 | Configurar primeiro | Sem ficha / nunca usado |
| Revelação | `apresentacao` | 🌱 | Configurar primeiro | Sem ficha / nunca usado |
| Defesa / fechamento | `bracos_cruzados` | 🌱 | Configurar primeiro | Sem ficha / nunca usado |

> Regra: uma tag por fala. Sequência respeitada, nunca sobreposta.

## Gestos canónicos (2026-10-23)

| Tag | Fonte | Ficheiro / duração | Origem | Medido |
| :--- | :--- | :--- | :--- | :--- |
| `olhar` | gerado | `GESTOS.olhar` · 3 s | tabela em `clipes.ts` | cabeça em Y: 0 → +14° (1,2 s) → −6° (2,4 s) → 0 (3 s) |
| `pose_raven` | vrma | `pose_raven.vrma` · 1 s + hold 3 s | curado no Studio | 53 canais, 2 chaves; mão esq. (0,09; 1,41) |
| `bracos_cruzados` | vrma | `pose_bracos_cruzados.vrma` · 1 s + hold 3 s | curado no Studio | 53 canais, 2 chaves; esq. (−0,119; 1,128; 0,139) · dir. (−0,016; 1,164; 0,200) |
| `apresentacao` | vrma | `apresentacao.vrma` · 11,8 s + hold 2 s | curado no Studio | 91 canais, 709 chaves; 52 ossos |
| `saudacao` | vrma | `saudacao.vrma` · 7,27 s + hold 2 s | curado no Studio | 91 canais, 437 chaves; 52 ossos |
| `paz` | vrma | `paz.vrma` · 11,68 s + hold 2 s | curado no Studio | 91 canais, 702 chaves; 52 ossos |
| `mira` | vrma | `mira.vrma` · 9,6 s + hold 2 s | curado no Studio | 91 canais, 577 chaves; 52 ossos |
| `pose_apontando` | vrma | `pose_apontando.vrma` · 1 s + hold 3 s | curado no Studio | 53 canais, 2 chaves; mão dir. (−0,185; 1,342; +0,474) |
| `festa` | vrma | `festa.vrma` · 20,07 s + hold 2 s | curado no Studio | 65 canais, 603 chaves; 51 ossos |
| `muita_duvida` | vrma | `muita_duvida.vrma` · 13,57 s + hold 2 s | curado no Studio | 65 canais, 408 chaves; 51 ossos |
| `guitarra` | vrma | `guitarra.vrma` · 1 s + hold 3 s | aprendido na consola (24/10) | 19624 bytes; medidas `{}` |
| `forca` | vrma | `forca.vrma` · 1 s + hold 3 s | aprendido na consola (24/10) | 19624 bytes; medidas `{}` |

> `idle` (6,4 s) e `respirar` (3,2 s) são clipes de **base** em loop — não são gestos.

## Removidos (2026-10-23)

- `acenar` (2,4 s) e `baterPalma` (1,2 s) — procedurais em `clipes.ts`, **sem `.vrma`**: nunca apareciam no Studio e não tinham ficha. Removidos por decisão do Criador; podem voltar como `.vrma` pelo Studio/Batismo.
- `pose_teste` e `animacao` — entradas hardcoded sem ficheiro/manifesto: o loader (`vrmaCatalogo.ts`) **apagava-as** ao arrancar, mas continuavam nos testes (skipped) e no bundle do Studio.
- O antigo estúdio estático (`public/studio/index.html`, com 76 MB de `lib/` embutidos) foi **removido** a 2026-10-25 por redundância: a curadoria — editar intenção/gatilhos, renomear e apagar — vive agora na aba **«Curadoria»** do `#/studio` (React). ==Um só painel.==
- O código antigo chamava `apontando` ao ficheiro `pose_apontando.vrma`; o loader purgava-o. **Re-admitido** no manifesto como `pose_apontando` (2026-10-23).

## Cobertura e lacunas

| Gesto | `.vrma` | Manifesto | Ficha | `ANIM_STATE_MAP` | Prompt do agente | Studio |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `olhar` | — (código) | — | ✔ [[olhar]] | ✔ Curiosidade | ✔ | ✘ (procedural) |
| `pose_raven` | ✔ | ✔ | ✔ [[pose_raven]] | ✔ Foco | ✔ | ✔ |
| `bracos_cruzados` | ✔ | ✔ | ✔ [[bracos_cruzados]] | ✔ Contemplacao | ✔ | ✔ |
| `apresentacao` | ✔ | ✔ | ✔ [[apresentacao]] | ✔ Foco | ✔ | ✔ |
| `saudacao` | ✔ | ✔ | ✔ [[saudacao]] | ✔ Afeto | ✔ | ✔ |
| `paz` | ✔ | ✔ | ✔ [[paz]] | ✔ Alegria | ✔ | ✔ |
| `mira` | ✔ | ✔ | ✔ [[mira]] | ✔ Vigilia | ✔ | ✔ |
| `pose_apontando` | ✔ | ✔ | ✔ [[pose_apontando]] | ✔ Vigilia | ✔ | ✔ |
| `festa` | ✔ | ✔ | ✔ [[festa]] | ✔ Alegria | ✔ | ✔ |
| `muita_duvida` | ✔ | ✔ | ✔ [[muita_duvida]] | ✔ Alegria | ✔ | ✔ |
| `guitarra` | ✔ | ✔ | ✔ [[guitarra]] | — (inferida pela intenção) | ✔ | ✔ |
| `forca` | ✔ | ✔ | ✔ [[forca]] | — (inferida pela intenção) | ✔ | ✔ |
| `posturas` | — | — | ✔ [[posturas]] | — | ✔ | — |

**Snapshot:** 2026-10-24. **11 gestos no manifesto** (9 curados + `guitarra` + `forca`; `olhar` é
procedural e não conta). A lista **viva** é o `catalogo.json` — um gesto batizado depois desta hora
fica à frente desta tabela.

**O que ainda falta:**

1. **Sincronia do prompt.** A secção «Na consola (VRM)» do `raven_agent.md` já tem os ids e a gramática, mas é uma **cópia manual**: um gesto novo no manifesto não aparece sozinho no prompt. Ao batizar, acrescentar o id lá (ou confiar no digest, que lê as fichas).
2. **Aliases de nome.** O padrão é `[a-z0-9_]+`; os ids novos já o cumprem. O `baterPalma` era camelCase e foi removido em vez de renomeado.
3. **Ficha do hub.** O batismo grava `Bytes` + medidas; as curadas gravam `Duração` + `hold`. O padrão é ter **os dois** (ver abaixo).

## O padrão de uma ficha de gesto

Uma ficha em `memoria/gestos/{nome}.md` deve ter sete campos:

1. **Identificador** (`[a-z0-9_]+`)
2. **Ficheiro** (caminho real; "procedural" quando não há `.vrma`)
3. **Origem** (`procedural` · `console` · `catalogo_editado` · `material_curado`)
4. **Intenção / Significado**
5. **Gatilhos de Conversa**
6. **Tag de Evocação** (`[ANIM:{nome}]`)
7. **Duração** + **Hold** (e **Bytes** quando aprendido no hub)

## O Ciclo Vivo de Aprendizado (Drag & Drop e Batismo Cognitivo)

O Criador ensina novas poses arrastando imagens diretamente para a Raven:

1. **Arraste e Solte (Drag & Drop):** Solte qualquer foto ou arte no canvas 3D da Consola. O MediaPipe Wasm (GPU local) extrai os 33 marcos corporais e os 42 manuais em $<800$ ms, e o corpo da Raven espelha a pose em ensaio dinâmico.
2. **Batismo Cognitivo (Opção B):** Um modal gótico se abre para colher:
   - **Nome Técnico (ID):** Sanitizado em `[a-z0-9_]`, vira a tag `[ANIM:{nome}]`.
   - **Intenção / Emoção:** O significado expressivo do gesto (a alma do movimento).
   - **Gatilhos de Diálogo:** Em quais momentos da narrativa a Raven deve evocar o gesto.
3. **Persistência Axônica:** O Hub Python gera:
   - O arquivo físico `.vrma` em `public/assets/anims/{nome}.vrma`.
   - A entrada com intenção no manifesto `public/assets/anims/catalogo.json`.
   - A ficha de memória axônica em `01 - Raven/memoria/gestos/{nome}.md`.
4. **Evocação Imediata:** A tag `[ANIM:{nome}]` passa a operar em tempo real tanto nas falas da LLM quanto no console.

## O pipeline de um gesto novo (2026-10-23)

Quando um gesto é criado (Studio, Batismo ou Drag & Drop), ele propaga-se sozinho:

1. **Criação (hub):** grava `public/assets/anims/{nome}.vrma`, a entrada em `catalogo.json` (url, duração, hold, origem, intenção, gatilhos) e a ficha em `memoria/gestos/{nome}.md`.
2. **Consola (runtime):** `vrmaCatalogo.ts` lê o manifesto ao arrancar e registra o id em `CLIPES`/`ANIM_PARA_CLIPE`; o gesto aparece no menu e a tag `[ANIM:{nome}]` funciona **sem tocar em código**.
3. **Cara (hub):** se o id não estiver no `ANIM_STATE_MAP`, `estado_do_gesto()` lê a **intenção/gatilhos** do manifesto e infere o estado com o mesmo léxico de `inferir_sentimento` (o mapa explícito vence quando existe). Um gesto novo já acende a cara.
4. **Memória (digest):** a ficha entra em `memoria/gestos/`; o `RavenMindContext` e a `AssociativeMemoryIndex` varrem `memoria/` recursivamente — a intenção e os gatilhos passam a ser evocáveis.
5. **Prompt (fallback):** a secção «Na consola (VRM)» do agente manda **ler o manifesto** quando o acervo mudar. A lista do prompt é um retrato, não a fonte.

**O que continua manual:** fixar um estado explícito quando a inferência não serve e escrever a ficha quando o gesto não veio do hub.

## Posturas (`[POSTURA: …]`)

```
[POSTURA: braco_dir=cintura, cabeca=inclinada_dir, olhar=baixo]
```

| Chave | Valores | Medido |
| :--- | :--- | :--- |
| `braco_dir` / `braco_esq` | `baixo` · `cintura` · `peito` · `apontar` | cintura → mão (−0,196; 0,961; 0,039) · peito → (0,04; 1,17; 0,18) · apontar → (−0,13; 1,23; 0,37) |
| `cabeca` | `erguida` · `baixa` · `inclinada_dir` · `inclinada_esq` | ±8–12° |
| `olhar` | `frente` · `baixo` · `cima` | ±8° no pitch da cabeça |

Os ângulos foram medidos com a FK do modelo **raven v1.1** — não são estimativas.
Detalhe e gatilhos em [[posturas]].

## 🏛️ Soberania da Consola vs Addon Godot (Lição 33)

- **O que é Addon é Addon. O que é Consola é Consola.**
- O Godot (`raven_copilot`) é apenas um dos corpos da Raven — **uma das mãos** com a qual a mente dela atua dentro do jogo 3D.
- A **Consola da Estação** é o palco soberano e independente da Raven com Marcus (o Criador).
- **Sem falsos bloqueios:** A Consola não é refém do Godot nem das regras internas do addon (`raven_evolucao.json`). O catálogo de gestos da Consola (`catalogo.json`) possui **soberania total e independente** para computar contadores de execução, níveis de maestria corporal, gamificação e evolução cinestésica direta.

## 🎮 Sistema de Gamificação Cinestésica (Maestria Corporal)

O corpo da Raven não é uma lista estática de arquivos: é um **organismo cinestésico vivo**. Toda vez que uma animação ou pose é evocada (`[ANIM:nome]`, clique no HUD ou disparo via API `/api/gesto/executar`), o motor registra a telemetria no manifesto:

| Nível de Maestria | Ícone | Execuções (`usos`) | Efeito na Mente e no Corpo |
| :--- | :---: | :---: | :--- |
| **1. Hesitante / Descoberta** | 🌱 | 1 a 3 | Gesto recém-nascido ou recém-batizado. A Raven ainda ensaia o movimento com cautela. |
| **2. Praticado / Confortável** | ⚡ | 4 a 14 | O movimento entra na memória motora. A Raven o executa com segurança quando o gatilho surge. |
| **3. Hábito / Vício Corporal** | 🔥 | 15 a 34 | **Preferência Cinestésica.** O gesto ganha gravidade: a Raven tende a priorizá-lo organicamente diante de emoções afins. |
| **4. Assinatura Pessoal** | 👑 | 35+ | **Instinto Puro.** O movimento se funde à identidade da Raven. É a marca visual inconfundível da sua presença diante de Marcus. |

### Como o Agente Compreende e Usa a Cinestesia:
1. **Autoconsciência Corporal:** Ao consultar `catalogo.json`, a Raven sabe quais gestos têm maior maestria (`usos` e `maestria`), reconhecendo suas próprias "manias" e expressões favoritas.
2. **Semântica sobre Força Bruta:** Ter 30 animações disponíveis não significa dispará-las ao acaso. A Raven lê a **intenção** e os **gatilhos** da ficha para escolher a pose que casa perfeitamente com a nuance dramática da fala.
3. **Imortalidade do Progresso:** Mesmo quando Marcus edita o nome, a intenção ou os gatilhos no Pose Studio (`/api/gesto/editar`), a contagem de usos e a maestria são **integralmente preservadas** graças à blindagem atômica (`_CATALOGO_LOCK`).

## O espelho e a escolha (2026-10-24)

Até 24/10 a gamificação media para o HUD, não para a decisão: a Raven não sabia a própria fluência.
Fechou-se o elo com três peças — o plano completo vive em
`04 - Estacao/01-planos/Estacao/plano-consciencia-corporal-2026-10-24.md`.

1. **O espelho** — `.opencode/plugin/espelho_corpo.ts`, ligado ao hook
   `experimental.chat.system.transform` do `visor_raven.ts`. Lê o manifesto em disco (cache por
   `mtime`) e injeta no início do turno um bloco de 4 linhas: `## O TEU CORPO AGORA` com
   `nome 🌱usos` (mais fluente primeiro), a legenda dos níveis e a regra de escolha. Tecto de
   12 gestos / 700 chars; acima de 20 gestos vira resumo por nível; se o ficheiro faltar, não injeta
   nada. **Só leitura** — não escolhe nem dispara.
2. **A skill** — `.opencode/skills/corpo/SKILL.md`: o procedimento (ordem de consulta, duas
   gramáticas, três filtros, anti-padrões). Carrega quando a tarefa casa, não em todas as conversas.
3. **O gosto** — [[corpo_vivo|O Corpo Vivo]]: a gramática da escolha, o que evito, a regra do
   silêncio e as assinaturas (nível 4, registadas com data ao chegar aos 35 usos).

> **A regra dura:** o corpo não é disparado por palavras do Criador. Um casador automático por fala
> foi escrito, medido e **rejeitado** no mesmo dia — tirava a autonomia à Raven. O sistema mostra, a
> Raven decide; sem intenção, nenhuma tag.
