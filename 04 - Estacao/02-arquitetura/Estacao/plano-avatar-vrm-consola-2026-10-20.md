# Plano — Avatar VRM na Consola

> **Data:** 2026-10-20
> **Status:** EM IMPLEMENTAÇÃO — VRM de teste ativo na consola (P0–P3 concluídos; P4 parcial)
> **Escopo:** **somente a consola** (`04 - Estacao/consola/`). Godot e `addons/raven_copilot/` **não** entram neste plano.
> **2026-10-22 - o modelo passou a definitivo.** O VRM vive em `consola/public/assets/raven.vrm`
> (versionado). O antigo `public/assets/dev/raven_teste.vrm` foi apagado; os scripts de inspeccao
> passaram para `consola/dev-vrm/` (ignorado). O vault passou de `07 - Projetos/Companion` para
> `04 - Estacao`. As seccoes historicas abaixo mantem os caminhos da epoca.

> **Premissa:** o avatar atual (`raven_v5.glb`, busto, carregado em `Face.tsx:25`) será evoluído para um **VRM de corpo inteiro**. O modelo final ainda não existe; o **VRM de teste** (`raven_teste.vrm`, VRM 1.0, VRoid Studio) em `consola/public/assets/dev/` **já está ativo** na consola. Este documento fixa arquitetura, contratos e critérios para receber o modelo definitivo.
> **Documentos relacionados:** [audit-voz-e-interrupcao-raven-2026-10-20.md](audit-voz-e-interrupcao-raven-2026-10-20.md), [tts-voz-da-raven.md](tts-voz-da-raven.md), [../visor/PIPELINE.md](../../visor/PIPELINE.md), [../consola/README.md](../../README.md)

---

## 1. Decisão em uma página

| Tema | Decisão |
| :--- | :--- |
| Formato | VRM 1.0 (fallback VRM 0.x com `VRMUtils.rotateVRM0`) |
| Runtime | `@pixiv/three-vrm` 3.5.5 + `@pixiv/three-vrm-animation` 3.5.5 sobre `three` 0.186.1 — **instalado** |
| Escopo | VRM ativo na consola (`VRMBusto`); `raven_v5.glb` permanece como fallback no toggle VRM/GLB |
| Corpo | Corpo inteiro do teste em cena; o modelo final ainda será definido |
| Modelo de teste | `raven_teste.vrm` — VRM 1.0, VRoid Studio 2.14.0, corpo inteiro (§17) |
| Expressão | 24 `Raven_<Estado>` registradas em runtime; **0 morphs ausentes** |
| Lip-sync | Implementado: FFT → `aa`/`oh` (+ fallback 3.2 Hz); sem `jaw`, boca por visemas |
| Animação | Idle procedural implementado (respiração/sway); VRMA pendente |
| Fala | Um estado por resposta → **ações por frase** (`frases[]`); fala em fluxo; interrupção com memória |
| Voz | TTS por frase com pré-busca (síntese em paralelo, entrega em ordem) |
| Interrupção | Ao enviar e **por fala** (VAD + cancelamento de eco); o agente fica a saber |
| Godot | Fora de escopo por enquanto |
| Implementação | `src/cara/avatar/VRMBusto.tsx` + `estadosVrm.ts`; toggle em `App.tsx`/`loja.ts` (§18) |

**Princípio de engenharia:** o avatar é substituível; a emoção, o diretor de idle e a evolução não podem depender do formato. Na implementação atual, o `Cara` escolhe entre `VRMBusto` e `Busto`; a interface `AvatarDriver` formal fica como refactor quando houver um segundo consumidor (§18).

---

## 2. Estado atual da consola (o que será substituído)

### 2.1 Avatar

| Item | Hoje |
| :--- | :--- |
| Asset VRM (ativo) | `public/assets/dev/raven_teste.vrm` — VRM 1.0, 15,86 MB, corpo inteiro, 93.649 vértices |
| Asset GLB (fallback) | `public/assets/raven_v5.glb` (busto, 24,09 MB; v3/v4 são legados) |
| Render | React 19 + R3F 9 + Three.js 0.186.1 |
| Driver VRM | `src/cara/avatar/VRMBusto.tsx` — humanoid, expressões, visemas, blink, lookAt, pose e roupa |
| Driver GLB | `src/cara/Face.tsx::Busto` — captura ossos por nome, morphs FACS, gaze e micro-movimento |
| Emoções | `src/cara/estados.ts` — 24 estados, pesos FACS, `PADRAO = "Foco"` |
| Fallback 2D | `src/cara/Cara2D.tsx` — 21 estados por cor/expressão, independente do GLB |
| Câmera | `PRESETS_CAMERA` em `Face.tsx` (enquadramento de busto) |
| Roupa | heurística por nome de malha (`dress`, `boots`, `hair`, `lace`...) |
| Material | ajustes em `MeshStandardMaterial` por nome (`Tear`, `Hair`, `Body`...) |
| Voz | `src/canais/audio.ts` — Kokoro, fala em cadeia, FFT para a boca |
| Estado | `src/App.tsx` — um `estado` por evento `fala` |

### 2.2 Acoplamentos que o VRM quebra

| Hoje | VRM |
| :--- | :--- |
| `mixamorig:*`, `lowerjaw`, `lowerteeth`, olhos por nome | `vrm.humanoid.getNormalizedBoneNode('jaw' / 'head' / 'leftEye')` |
| `morphTargetDictionary` FACS | `vrm.expressionManager` (presets + custom expressions) |
| Olhos rotacionados manualmente | `vrm.lookAt.target` |
| `MeshStandardMaterial` | MToon (`MToonMaterialLoaderPlugin`) |
| Roupa por nome de malha | peças que compartilham o esqueleto, ou um VRM por conjunto |
| Boca por `jawOpen` | visemas `aa/ih/ou/ee/oh` + `blink` |
| Um estado por resposta | ações por frase |
| Câmera de busto | câmera de corpo inteiro (novo modo) |

Evidência no código atual: captura de ossos em `Face.tsx:173-220`, cache de morphs em `299-305`, aplicação dos pesos em `352-404`, gaze em `464-471`, micro-movimento em `494-541`, roupa em `239-254`.

---

## 3. O que é VRM (o mínimo que importa)

VRM é um glTF com convenções:

1. **Humanoid**: mapa de ossos padronizado (`hips`, `spine`, `chest`, `neck`, `head`, `jaw`, `leftUpperArm`, ...). Os nomes dos nós podem ser quaisquer; o mapa é que importa.
2. **Expressions**: canais de morph normalizados. Presets VRM 1.0: `happy`, `angry`, `sad`, `relaxed`, `surprised`, `aa`, `ih`, `ou`, `ee`, `oh`, `blink`, `blinkLeft`, `blinkRight`, `lookAt`, `neutral`. O modelo pode declarar **custom expressions** (é aqui que blendshapes ARKit entram).
3. **LookAt**: alvo de olhar do próprio VRM.
4. **Spring bones**: física de cabelo/roupa/acessórios.
5. **MToon**: material padrão (cel-shading), com parâmetros próprios.
6. **Meta**: licença por modelo (`allowedUser`, `commercialUssage`, `modification`, `redistribution`).
7. **VRMA**: formato de animação glTF para humanoid VRM, tocável em qualquer corpo VRM compatível.

Consequência prática: **o mesmo clipe e a mesma expressão funcionam em corpos diferentes**. É exatamente o que falta hoje, onde `Face.tsx` conhece o asset pelo nome.

---

## 4. Arquitetura implementada

```
src/cara/
  estados.ts            # vocabulário canônico (24 estados) — NÃO mudou
  avatar/
    estadosVrm.ts       # 24 estados -> morphs Fcl_* do modelo
    VRMBusto.tsx        # carga, expressões, visemas, blink, lookAt, pose e roupa
  Face.tsx              # palco/câmera/ambiente; `Cara` recebe avatar="vrm"|"glb"
src/estado/loja.ts      # avatarModo ("vrm"|"glb") + persistência em localStorage
src/App.tsx             # botão VRM/GLB nos controlos do avatar
```

- `Cara` mantém **um único Canvas** e escolhe o componente: `VRMBusto` ou `Busto`.
- `VRMBusto` encapsula o driver VRM; `Busto` continua o driver GLB, sem reescrita.
- A interface `AvatarDriver` abaixo é o contrato desejado para quando houver um segundo consumidor; nesta rodada não foi extraída para não refatorar o GLB sem necessidade.

### 4.1 Contrato (alvo)

```ts
export type Visema = 'aa' | 'ih' | 'ou' | 'ee' | 'oh'

export interface AvatarDriver {
  setExpressao(nome: string, peso: number): void
  setVisema(v: Visema, peso: number): void
  olhar(x: number, y: number): void
  playClip(nome: string, loop?: boolean): void
  reset(): void
  update(dt: number): void
  dispose(): void
}
```

- `VRMBusto` já implementa, na prática, `setExpressao` (custom expressions), `setVisema` (`aa`/`oh`), `olhar` (`vrm.lookAt` + cabeça), `reset` (pesos a zero) e `update`.
- `estados.ts` continua exportando o vocabulário; `estadosVrm.ts` é a tradução para este asset.
- O idle é procedural e vive no próprio `VRMBusto`; extrair um `diretor.ts` só quando o GLB precisar do mesmo.

### 4.2 Carga do VRM (implementado)

```ts
const gltf = useLoader(GLTFLoader, url, (loader) => {
  loader.register((parser) => new VRMLoaderPlugin(parser))
})
const vrm = gltf.userData.vrm

VRMUtils.combineSkeletons(vrm.scene)
VRMUtils.removeUnnecessaryVertices(vrm.scene)
vrm.scene.traverse((o) => { o.frustumCulled = false })
// se o arquivo for VRM 0.x:
// VRMUtils.rotateVRM0(vrm)
```

Loop: pose normalizada → `vrm.update(dt)`; quando houver VRMA, `mixer.update(dt)` **antes** de `vrm.update(dt)`.

### 4.3 Modo de substituição controlada

- `avatarModo` no Zustand (`"vrm" | "glb"`), persistido em `localStorage` (`consola_avatar_modo`).
- Botão **VRM/GLB** nos controlos do avatar; o padrão é VRM.
- `?vrm=<url>` permite trocar o arquivo de teste sem recompilar.
- `raven_v5.glb` permanece como fallback; a troca não recarrega a página.
- A `Cara2D` não muda: é fallback independente.
- Nenhuma alteração em `addons/` ou em cenas Godot.

---

## 5. Sistema de expressão

### 5.1 Estratégia em duas camadas

1. **Presets VRM** — sempre disponíveis: `happy`, `angry`, `sad`, `relaxed`, `surprised`.
2. **Custom expressions** — blendshapes do modelo (idealmente ARKit). Se o modelo trouxer os 52 blendshapes ARKit, a tabela FACS atual sobrevive quase inteira; se trouxer só os presets, perdemos micro-expressão (o `estados.ts` já documenta ausências como `eyeWide` e `mouthPucker`).

### 5.2 Mapa por estado (exemplo de forma, não tabela final)

```ts
// estadosVrm.ts — a tabela final depende dos blendshapes do modelo
export const ESTADOS_VRM: Record<string, {
  preset?: Record<string, number>
  custom?: Record<string, number>
}> = {
  Alegria: {
    preset: { happy: 0.30 },
    custom: {
      mouthSmileLeft: 0.92, mouthSmileRight: 0.92,
      cheekSquintLeft: 0.70, cheekSquintRight: 0.70,
    },
  },
  Tristeza: {
    preset: { sad: 0.35 },
    custom: {
      mouthFrownLeft: 0.95, mouthFrownRight: 0.95,
      browInnerUp: 0.88,
    },
  },
  Surpresa: {
    preset: { surprised: 0.55 },
    custom: { browInnerUp: 0.95, jawOpen: 0.72 },
  },
}
```

Regra: **nunca pedir um canal que o modelo não tem**. Na carga, o driver lê `expressionManager.expressions` e o `morphTargetDictionary` e reporta cobertura (como o `Face.tsx` já faz em `299-319`).

### 5.3 Prioridade dos canais

| Canal | Dono | Regra |
| :--- | :--- | :--- |
| Presets/custom de emoção | estado | aplicado na troca de estado, com crossfade curto |
| `blink` | diretor | soma sobre os olhos; nunca apaga a emoção |
| Visemas | voz | **vencem** a boca durante a fala; estados como `BocaAberta` voltam ao fim |
| `lookAt` | diretor/usuário | vence a rotação dos olhos; cabeça/pescoço somam com clamp |
| Micro-movimento | diretor | sempre aditivo, com limites |

Conflito clássico: `BocaAberta` (jawOpen 0.85) + fala. Política: durante o áudio, o visema manda; ao terminar, o estado retoma.

### 5.4 Cobertura e telemetria

O painel de debug da consola deve mostrar, como hoje: qual avatar, quantas expressões encontradas, quantas faltando, FPS, VRAM estimada e o estado ativo. Sem isso, a migração fica às cegas.

---

## 6. Lip-sync

### 6.1 O que muda

Hoje a boca é `jawOpen`/`jawOpenWide` movidos por FFT ao vivo (`audio.ts:299`). VRM espera visemas. Duas opções:

| Opção | Como | Custo | Qualidade |
| :--- | :--- | :--- | :--- |
| A — amplitude | RMS do áudio → `aa` (e um resto de `oh`) | baixo | boa para leitura labial grossa |
| B — visemas | fonemas do TTS ou heurística de vogais → `aa/ih/ou/ee/oh` | médio | melhor |

Recomendação: **A agora, B quando o bridge TTS expuser fonemas** (Kokoro usa espeak internamente; hoje a API devolve só WAV).

### 6.2 Envelope determinístico (o que vale copiar do VTuber)

O VTuber envia `volumes[]` em RMS a cada 20 ms junto do áudio (`utils/stream_audio.py`). Isso é melhor que FFT porque:

- é calculado **do buffer que vai tocar**, não do estado do analisador;
- permite agendar o visema no `ctx.currentTime` exato do chunk;
- não sofre com decode, pré-busca ou jitter.

Na consola, o envelope pode ser calculado localmente no momento do `decodeAudioData`:

```ts
// a cada 20 ms
const rms = Math.sqrt(amostras.reduce((s, x) => s + x * x, 0) / n)
const alvo = Math.min(1, rms * ganho)          // ganho calibrado por voz
// ataque rápido, queda lenta; aplica em 'aa' + 'oh' residual
```

Cada pedaço de `picarEmFrases()` ganha seu envelope; o scheduler sabe quando o pedaço começa e termina.

### 6.3 Sincronia com a fala em cadeia

O `audio.ts` já tem token de geração (`geracaoFala`) e pré-busca. O envelope entra no mesmo ponto: ao tocar o buffer, agenda os visemas; ao `pararVoz()`, zera visemas e expressão de fala.

---

## 7. Ações por frase e interrupção (o que o VTuber agrega)

Este é o ponto em que o estudo do Open-LLM-VTuber se conecta ao avatar. O plano de voz ([audit-voz-e-interrupcao](audit-voz-e-interrupcao-raven-2026-10-20.md)) propõe `frases[]` no evento `fala`; **implementado** no hub (`parsear_fala`) e na consola:

```json
{
  "tipo": "fala",
  "texto": "Elias, o abismo cabe nós dois.",
  "frases": [
    { "texto": "Elias, o abismo cabe nós dois.", "estado": "Afeto", "anim": "", "sons": [] }
  ],
  "fim": true
}
```

Na consola:

- ao iniciar o áudio de cada frase, `onAcaoFrase` aplica o `estado` daquela frase (crossfade do VRM);
- `anim` ainda não dispara clip: falta VRMA;
- `sons` por frase toca o banco de SFX (`SOM_NOME`); o som global/estado só entra quando nenhuma frase tem `sons`;
- **interrupção** (`interromperFala`) corta a cadeia, fecha a boca e mantém o estado emocional atual.

O hub manda `frases[]` **também no parcial**, para a primeira frase já nascer com a sua ação; o `fala` final fecha o resto. Sem `frases[]` (plugin/hub antigos), o avatar volta ao estado por resposta — sem regressão.

---

## 8. Animação de corpo

### 8.1 Formato

- **VRMA** (`.vrma`) é o formato padrão: `VRMAnimationLoaderPlugin` → `gltf.userData.vrmAnimations[0]` → `createVRMAnimationClip(vrmAnimation, vrm)` → `AnimationMixer`.
- Para lookAt dentro de animação, adicionar `VRMLookAtQuaternionProxy` (padrão do exemplo oficial).
- Os 69 clipes FBX do Godot **não tocam direto** em VRM. Caminho limpo: retarget offline Mixamo → humanoid VRM e bake em `.vrma`. Retarget em runtime nos normalized bones é possível, mas frágil (hips, rest pose, escala).

### 8.2 Conjunto mínimo de clipes

| Clipe | Uso |
| :--- | :--- |
| `idle` (loop) | presença; respiração e peso do corpo |
| `talk` (loop leve ou additive) | gestos de fala |
| `escuta` | cabeça levemente inclinada, olhar no usuário |
| reações curtas | `riso`, `suspiro`, `surpresa`, `negação`, `concordância` |

Se o corpo for inteiro, o `idle` deixa de ser opcional: sem ele, o avatar fica em T-pose.

### 8.3 Câmera e palco

- Novos presets: `busto`, `meio-corpo`, `corpo-inteiro`.
- Piso/sombra e enquadramento estável (o busto atual não precisa).
- O HUD da consola não pode cobrir o corpo; revisar a composição em `App.tsx`.
- Decidir se o avatar fica sentado/em pé — muda o idle e o enquadramento.

### 8.4 Spring bones

- Ordem no loop: `mixer.update` → `vrm.update`.
- Cadeias só em cabelo, saia e mangas; limite por orçamento.
- Testar em poses extremas (o spring bone pode explodir com escala errada).

---

## 9. Evolução (sem guarda-roupa)

### 9.1 Evolução

A evolução da Raven (lucidez, mutações, arquétipos) deve dirigir **parâmetros do avatar**, não assets:

- paleta e emissão MToon (olhos, marcas);
- amplitude e repertório de expressões;
- acessórios anexados a ossos humanoid;
- escolha de clipes de idle/reação.

Com o driver, isso vale para qualquer corpo futuro.

### 9.2 Guarda-roupa — fora do escopo (2026-10-22)

Decisão do Criador: **não há guarda-roupa**. Um modelo só, evoluído no VRoid, e o
traje é parte do próprio VRM (como as texturas e o cabelo). Não se implementa
troca de peças, malhas modulares nem um VRM por conjunto.

O toggle **Traje/Livre** **existe e fica** (decisão do Criador, 2026-10-22): mostra
ou esconde a peça que o modelo já traz, pelo manifesto `roupa.ts`
(`MATERIAIS_ROUPA`) e `colorWrite/depthWrite` no VRM. O que não existe é a troca
de peças — o traje é o do VRM.


## 10. Orçamento de performance

Referência atual: a consola carrega `raven_v5.glb` (24,09 MB); o visor documenta o `raven_v3` (9,61 MB, ~72 MB de VRAM) em [PIPELINE.md](../../visor/PIPELINE.md). O VRM de teste mede **~129,7 MB de VRAM só em texturas** (com thumbnail e mips) — ver §17.

Proposta inicial para corpo inteiro (a calibrar no modelo real):

| Métrica | Alvo |
| :--- | :--- |
| Tamanho do `.vrm` | ≤ 40 MB (teste: **15,86 MB**) |
| VRAM | ≤ 200 MB (teste: **~130 MB** em texturas) |
| Carregamento local | ≤ 3 s |
| FPS | 60 no desktop (teste: **60,3**) |
| Cadeias de spring bone | ≤ 12 (teste: **26** — acima do alvo, mas 60 FPS) |
| Texturas | 2K no rosto, 1K no resto; KTX2 quando possível |
| Draw calls | ≤ 25 |

Ajustes: `removeUnnecessaryVertices/Joints`, `frustumCulled = false` só onde necessário, `pixelRatio` limitado, sombras desligadas ou baratas.

---

## 11. Critérios de aceite (quando o modelo chegar)

> Status medido no VRM de teste: **§18.5**. O teste cumpriu a maior parte; `jaw`, VRMA e ações por frase ficam para o modelo final/etapa seguinte.

- [ ] VRM carrega sem erro e sem `NaN` de escala/rotação.
- [ ] Humanoid completo; `jaw`, olhos e dedos mapeados (dedos opcionais).
- [ ] Os 24 estados de `estados.ts` têm mapeamento; cobertura reportada (0 canais fantasma).
- [ ] `blink` funciona e não apaga a emoção.
- [ ] `lookAt` cobre o range esperado sem estourar o pescoço.
- [ ] Fala produz visemas; `BocaAberta` não briga com a voz.
- [ ] Interrupção zera áudio, visemas e expressão.
- [ ] `idle` em loop sem T-pose e sem pé flutuando.
- [ ] Spring bones estáveis em idle, fala e reação.
- [ ] VRAM/FPS dentro do orçamento.
- [ ] Fallback `raven_v5.glb` continua funcional.
- [ ] Meta de licença do VRM registrada no documento.

---

## 12. Fases

| Fase | Entrega | Depende do modelo? | Estado |
| :--- | :--- | :--- | :--- |
| **P0 — Prova** | `three-vrm` instalado; componente isolado carrega um VRM de teste; humanoid + expressão + blink + lookAt | não | ✅ CONCLUÍDO (2026-10-20) |
| **P1 — Driver** | `AvatarDriver` + `GLBDriver` extraído do `Face.tsx`; flag `glb\|vrm`; A/B | não | ⚠️ PARCIAL — switch VRM/GLB no `Cara`; interface formal adiada |
| **P2 — Expressão** | `estadosVrm.ts` com os 24 estados; cobertura; painel de debug | parcial | ✅ CONCLUÍDO — 24 expressões, 0 morphs ausentes |
| **P3 — Voz** | envelope 20 ms → visemas; ações por frase; interrupção | não | ⚠️ PARCIAL — visemas `aa`/`oh`; ações por frase pendentes |
| **P4 — Corpo** | `idle`/`talk` em VRMA; câmera de corpo; palco; spring bones | sim | ⚠️ PARCIAL — idle procedural, câmera e spring bones; VRMA pendente |

P0–P2 concluídos; P3 e P4 parciais. O teste de §12.1 cumpriu o objetivo; VRMA, `jaw` e ações por frase ficam para o modelo final/etapa seguinte. A **fala em fluxo** (P1 do audit de voz) foi implementada em 2026-10-20 e requer reinício do plugin/hub para ativar.

### 12.1 O que é o "VRM de teste"

**Não é a Raven.** É um arquivo `.vrm` válido, descartável, usado só em desenvolvimento para exercitar o pipeline antes de o modelo definitivo existir. Não define arte, não vai para produção e não substitui o modelo final.

**Por que usar:** sem nenhum `.vrm` em mãos, não há como escrever ou testar loader, humanoid, expressões, blink, lookAt, lip-sync, spring bones, VRMA, enquadramento de corpo inteiro e orçamento de performance. Se o driver for escrito "no escuro" e testado só quando o modelo real chegar, todos os erros aparecem de uma vez, no pior momento.

**O que se valida com ele:**

- `GLTFLoader` + `VRMLoaderPlugin` carregam sem erro;
- humanoid mapeado (jaw, olhos, cabeça, mãos);
- expressões presentes e cobertura dos 24 estados;
- `blink` e `lookAt`;
- visemas `aa/ih/ou/ee/oh` reagindo ao áudio;
- spring bones estáveis;
- enquadramento de corpo inteiro e ordem do loop (`mixer` → `vrm.update`);
- um clipe `.vrma` tocando;
- consumo de VRAM/FPS dentro do orçamento.

**O que não se decide com ele:** estética, proporções finais, roupa, paleta MToon, tabela definitiva de expressões.

**Opções de arquivo:**

| Fonte | O que é | Licença | Papel |
| :--- | :--- | :--- | :--- |
| **Seed-san** (`vrm-c/vrm-specification/samples/Seed-san`) | VRM 1.0 oficial, corpo inteiro, expressões e spring bones | VRM Public License 1.0: uso, modificação e comercial permitidos; **redistribuir o arquivo não modificado é proibido** | Melhor para validar o pipeline completo |
| `VRM1_Constraint_Twist_Sample.vrm` (exemplos do three-vrm) | Modelo mínimo, focado em constraints | Segue o repositório de exemplos | Só loader/constraints; não serve para arte |
| **VRoid Studio** (grátis) | Você cria e exporta um VRM 1.0 próprio | Sua | Melhor para testar corpo inteiro, câmera e roupa sem licença de terceiros |
| VRM próprio ou do VRoid Hub | Qualquer avatar VRM 1.0 | Varia por modelo | Só depois de ler a meta |

**Onde guardar:** o teste já está em `consola/public/assets/raven.vrm` (pasta incluída no `.gitignore`), servido em desenvolvimento como `/assets/dev/raven_teste.vrm`. **`dist/` não serve** para isso: é saída de build e é apagada no próximo `npm run build`; o arquivo foi movido de lá. Para o modelo final, definir a licença na meta antes de movê-lo para `public/assets/`.

**Regra:** o teste prova o **driver**. O modelo real entra depois sem mudar código.

---

## 13. Riscos

| Risco | Mitigação |
| :--- | :--- |
| Modelo sem blendshapes ARKit | mapear para presets; aceitar perda de micro-expressão; pedir ARKit na autoria |
| Corpo inteiro estourar VRAM | orçamento (§10), KTX2, texturas menores |
| MToon destoar da iluminação atual | ambiente/luz próprios para VRM; comparar A/B |
| Spring bones instáveis | limite de cadeias, testar poses, ordem do update |
| Retarget Mixamo → VRM trabalhoso | começar com VRMA autorado; retarget só dos clipes essenciais |
| Câmera/HUD de busto não servir | modo de câmera e revisão de composição |
| Roupa sem estratégia | decidir antes de autorar o modelo: um VRM por conjunto ou peças modulares |
| Licença do VRM | ler a meta antes de servir em `public/assets` |
| Confundir o VRM de teste com o modelo final | `dev-assets/` + flag; nunca em produção |
| `raven_v5.glb` quebrar na migração | flag + fallback até o aceite |

---

## 14. Decisões em aberto

1. **Corpo inteiro confirmado** pelo VRM de teste. Em pé ou sentado no modelo final? Isso define idle e câmera.
2. **ARKit blendshapes** no VRM final? O teste não tem. Se não tiver, os 24 estados dependem de custom expressions (§17.3).
3. ~~Roupa~~ — **resolvido (2026-10-22):** não há guarda-roupa; o traje é parte do VRM (§9.2).
4. ~~Clipes: autorar VRMA ou retarget~~ — **resolvido (2026-10-22):** `.vrma` autorado + poses de foto; **sem retarget** (o Godot não será usado).
5. ~~Fonte da verdade dos estados~~ → **resolvido**: o hub manda `frases[]` com estado/sons/anim por frase.
6. **Fallback:** quanto tempo `raven_v5.glb` fica disponível?
7. **Escopo de animação:** só idle/fala/reações, ou também locomoção e poses?
8. ~~`texto_display` vs `texto_fala`~~ → **resolvido**: o hub envia os dois (§19.3).
8. **Custom expressions:** declarar as 24 no arquivo VRM (script offline) ou registrar em runtime no three-vrm?
9. **Jaw:** o modelo final terá osso `jaw` mapeado, ou a boca fica só por visemas?

---

## 15. Referências

| Referência | Versão/estado | Uso |
| :--- | :--- | :--- |
| `@pixiv/three-vrm` | 3.5.5 (MIT; peer `three >= 0.137`) | runtime VRM |
| `@pixiv/three-vrm-animation` | 3.5.5 | VRMA |
| `three` | 0.186.1 (já na consola) | render |
| ChatVRM (pixiv) | MIT, arquivado | exemplo histórico de VRM + LLM + TTS + lip-sync |
| Open-LLM-VTuber | `@992309c` (MIT) | contrato de `actions` por frase, `volumes[]`, interrupção |
| VRM 1.0 | spec | humanoid, expressions, spring bones, MToon, meta |

> Nota: o Open-LLM-VTuber é Live2D; dele aproveitamos o **contrato de controle**, não o formato de avatar.

---

## 16. Anexo — evidências do código atual

| Assunto | Evidência |
| :--- | :--- |
| Captura de ossos | `consola/src/cara/Face.tsx:173-220` |
| Cache de morphs | `consola/src/cara/Face.tsx:299-305` |
| Aplicação dos estados | `consola/src/cara/Face.tsx:352-404` |
| Gaze por ossos | `consola/src/cara/Face.tsx:464-471` |
| Micro-movimento | `consola/src/cara/Face.tsx:494-541` |
| Roupa por nome | `consola/src/cara/Face.tsx:239-254` |
| 24 estados | `consola/src/cara/estados.ts:10-223` (`PADRAO` em `224`) |
| Boca por FFT | `consola/src/canais/audio.ts:299` |
| Fala em cadeia | `consola/src/canais/audio.ts:221-268` |
| Estado por resposta | `consola/src/App.tsx:187-205` |
| Dependências | `consola/package.json` |
| Busto ativo da consola (24,09 MB) | `consola/src/cara/Face.tsx:25` |
| VRM definitivo (15,86 MB) | `consola/public/assets/raven.vrm` |
| Busto do visor (9,61 MB / ~72 MB VRAM) | `visor/PIPELINE.md` |

> Caminhos de `consola/` e `visor/` são relativos a `04 - Estacao/`.

---

## 17. Anexo — laudo do `raven_teste.vrm` (2026-10-20)

Arquivo analisado: `consola/public/assets/raven.vrm` (movido de `dist/assets/`, que é saída de build).

### 17.1 Identificação

| Item | Medido |
| :--- | :--- |
| Tamanho | 15,86 MB (GLB válido, glTF 2.0) |
| Formato | **VRM 1.0** (`VRMC_vrm 1.0`) |
| Gerador | VRoid Studio 2.14.0 |
| Corpo | Inteiro; altura aprox. **1,659 m** (hips em y≈0,965) |
| Geometria | 93.649 vértices; 168 nós; 3 skins (139 joints cada); 3 malhas (Face, Body, Hair) |
| Humanoid | 54 ossos, incluindo 30 de dedos, olhos e `upperChest` |
| **Jaw** | **não mapeado** |
| Expressões | 14 presets, **0 custom** |
| Morphs faciais | 57 targets `Fcl_*` na malha Face |
| LookAt | **presente** (com `rangeMap*` e `offsetFromHeadBone`) |
| Spring bones | 26 cadeias, 28 colliders, 12 grupos |
| Materiais | 13, todos MToon + `KHR_materials_unlit` |
| Texturas | 23 PNG, 7,66 MB; três 2048×2048 (uma é o thumbnail) |
| VRAM estimada (texturas, RGBA + mips) | **~129,7 MB** com thumbnail; **~108 MB** sem |
| Animações | 0 |

### 17.2 Expressões disponíveis

Presets: `aa`, `angry`, `blink`, `blinkLeft`, `blinkRight`, `ee`, `happy`, `ih`, `neutral`, `oh`, `ou`, `relaxed`, `sad`, `surprised`.

Os presets ligam em morphs **compostos** da malha Face (nó 139):

| Preset | Morph alvo |
| :--- | :--- |
| `happy` | índice 3 (`Fcl_ALL_Joy`) |
| `sad` | índice 4 (`Fcl_ALL_Sorrow`) |
| `surprised` | índice 5 (`Fcl_ALL_Surprised`) |
| `aa` | índice 39 (`Fcl_MTH_A`) |
| `blink` | índice 13 (`Fcl_EYE_Close`) |

Os 57 `Fcl_*` incluem sobrancelha, olhos, boca e variantes `A/I/U/E/O` — matéria-prima suficiente para expressões mais finas, mas **elas não estão declaradas** no arquivo. Com 14 presets, os 24 estados de `estados.ts` **não caberiam** — por isso o driver as declara em **runtime** (24 custom expressions, 0 morphs ausentes).

### 17.3 O que isso muda no plano

1. **Lip-sync:** sem jaw, a boca é 100% visema (`aa/ih/ou/ee/oh`). O estado `BocaAberta` precisa virar expressão custom (ex.: `Fcl_MTH_A` ou `Fcl_MTH_Large`), não rotação de mandíbula. Se a mandíbula anatômica for importante no modelo final, ele precisa de um osso `jaw` mapeado.
2. **24 estados:** **implementado em runtime.** O `VRMBusto` cria 24 `VRMExpression` (`Raven_<Estado>`) com binds nos `Fcl_*` (via `VRMExpressionMorphTargetBind`) e as registra no `expressionManager`. Resultado medido: 24 expressões, 0 morphs ausentes. A tabela foi validada visualmente (Alegria, Traje, corpo inteiro). Nada foi alterado no arquivo VRM.
3. **LookAt:** pronto; `vrm.lookAt.target` funciona sem gambiarra.
4. **Spring bones:** 26 cadeias é mais que o dobro do orçamento proposto (§10, ≤12). Medir FPS primeiro; se necessário, podar bust/sleeves ou reduzir joints no modelo final.
5. **Materiais unlit:** o look é toon plano do VRoid; a iluminação cinematográfica atual não vai sombrear. Decidir se o console aceita esse look ou se o modelo final usa MToon iluminado.
6. **Texturas:** cortar o thumbnail já libera ~21 MB de VRAM; para mobile/iPad, baixar o que não é rosto para 1024 e considerar KTX2.
7. **Licença:** a meta atual diz `allowRedistribution: false`, `modification: prohibited`, `commercialUsage: personalNonProfit`. Para teste local não há problema, mas **não versionar** (a pasta `public/assets/dev/` está no `.gitignore`). No modelo final, definir a meta antes de publicar.

### 17.4 Como usar o teste

```
npm run dev
# padrão: /assets/raven.vrm
# trocar o arquivo de teste sem recompilar:
#   http://127.0.0.1:5173/?vrm=/assets/outro.vrm
```

Em `npm run preview`, o arquivo só aparece depois de um `npm run build` (o `dist/` é gerado a partir de `public/`).

---

## 18. Estado da implementação (2026-10-20)

### 18.1 O que está funcionando

- `@pixiv/three-vrm@3.5.5` e `@pixiv/three-vrm-animation@3.5.5` instalados (exatos).
- `VRMBusto.tsx` carrega o VRM com `VRMLoaderPlugin`, otimiza com `combineSkeletons` e `removeUnnecessaryVertices`.
- **24 custom expressions** `Raven_<Estado>` registradas em runtime a partir dos 57 morphs `Fcl_*` — **0 ausentes**.
- Presets usados para voz e piscada: `aa`, `oh`, `blink` (14 presets detectados no modelo).
- Lip-sync por FFT → `aa`/`oh`, com fallback fonético de 3,2 Hz quando o TTS falha.
- **Sons:** `e.sons` (`[SOUND:x]`) é consumido; `SOM_NOME` cobre os 21 nomes, com fallback por `estado` e cooldown de 4 s.
- **Controlo:** opção **Sons** no menu `⋯` (ON/OFF, separada da voz), persistida; **começa OFF**. A voz/TTS **começa ON**.
- **Interrupção:** `interromperFala()` no envio (texto, imagem ou voz) corta a cadeia e fecha a boca; o estado emocional permanece.
- **Fala em fluxo:** plugin → `canal_fala_parcial.json` → hub SSE `fala_parcial` → consola enfileira frases completas e começa o TTS **antes** do fim; fallback one-shot se o parcial não existir.
- **Ações por frase:** o hub manda `frases[]` (texto/estado/sons/anim); a consola aplica `estado`/`sons` no início do áudio de cada frase (via `onAcaoFrase`).
- **Barge-in:** VAD com cancelamento de eco — falar por cima interrompe a Raven; a voz real (`vozAte`) é separada da boca (`falandoAte`).
- **Respostas superadas:** uma resposta nova cala a anterior; o final antigo não volta a falar.
- **Contrato `texto`/`fala`:** o hub manda o texto de exibição (com Markdown) e o de fala (liso) — e diz quais frases estão fechadas.
- Blink procedural assimétrico, lookAt nos olhos e cabeça/pescoço acompanhando o olhar.
- Pose de idle procedural (braços para baixo, respiração torácica, sway de quadril, micro-head).
- Roupa: `Tops`/`Bottoms`/`Shoes` escondem/mostram pelo toggle **Traje/Livre**.
- Toggle **VRM/GLB** nos controlos do avatar, persistido em `localStorage`; `raven_v5.glb` continua funcional.
- Câmeras `Close`, `Torso` e `Inteiro` já existentes funcionam com o corpo inteiro.

### 18.2 Evidências medidas

| Evidência | Resultado |
| :--- | :--- |
| Diagnóstico `window.__RAVEN_VRM__` | `ok: true`, 57 morphs, 24 expressões, `faltam: []`, 14 presets |
| FPS (rAF, 2 s, Chromium headless) | **60,3** |
| Build | `tsc -b && vite build` ✅ |
| Lint | `oxlint` sem erros (avisos de imutabilidade/refs inerentes ao three imperativo) |
| Sons | `[SOUND:laughter]`/`[SOUND:sigh]` → `/sfx/female_laughter.mp3` e `/sfx/female_sigh.mp3` (200); nome inválido ignorado |
| Fala em fluxo | `[INTENCAO:afeto] Ola, Elias. Tudo bem` → TTS `"Ola, Elias."` (tag removida) + `"Tudo bem"` (resto); 2 pedidos; finalização repetida não duplica |
| Ações por frase | `[INTENCAO:afeto] Ola, Elias. [SOUND:laughter] Tudo bem?` → frases **Afeto** e **Alegria**; streaming aplicou as duas na ordem, no início de cada áudio |
| Erros no console | apenas 502 do hub (8770 desligado no teste), nenhum do VRM |
| Modelo | 15,86 MB, 93.649 vértices, 26 spring chains, 13 materiais MToon unlit |

### 18.3 Como operar

1. `npm run dev` na consola. Se a `5173` estiver ocupada, o Vite sobe na `5174`.
2. No menu `⋯` → **Mostrar corpo**.
3. No mesmo menu → **Sons ON/OFF** (efeitos; **default OFF**; a voz/TTS tem o 🔊 próprio e **default ON**).
4. O botão **VRM** alterna para **GLB** (e vice-versa). O padrão é VRM.
5. **Close/Torso/Inteiro** enquadra o rosto, o tronco ou o corpo inteiro.
6. `?vrm=/assets/dev/outro.vrm` troca o modelo de teste sem recompilar.
7. O VRM de teste está em `public/assets/dev/` (gitignored). O modelo final deve ser colocado em `public/assets/` só depois de definir a meta de licença.

### 18.4 Limitações e próximos passos

- **O modelo é um manequim VRoid**, não a Raven; serve para provar o pipeline.
- **Sem osso `jaw`**: a boca é 100% visema. O modelo final deve mapear `jaw` se a mandíbula anatômica importar.
- **VRMA**: implementado (`.vrma` estático e animado, loader + catálogo dinâmico). O idle continua procedural.
- **Reinício necessário:** a fala em fluxo só ativa depois de reiniciar o **plugin do opencode** e o **hub**; sem isso, a consola usa o caminho one-shot (sem regressão).
- **Ações por frase**: `estado` e `sons` já viajam em `frases[]` e são aplicados no início de cada áudio; o `anim` (VRMA) ainda não tem clipes. A primeira frase usa o parcial; o resto fecha no `fala` final.
- **Sons por frase**: aplicados pela ação da frase; o som global/estado só entra quando nenhuma frase tem `sons`. SFX não abrem a boca fora da fala (gate `falandoAte`); durante a fala entram no FFT.
- **Guarda-roupa**: **fora do escopo** (§9.2) — um modelo só, o traje é parte do VRM.
- **Interface `AvatarDriver`**: não extraída; o switch vive no `Cara`. Extrair quando houver um segundo consumidor.
- **Texturas**: cortar o thumbnail (~21 MB de VRAM) e considerar KTX2/1024 no que não é rosto.
- **Mapeamento emocional**: primeira passada validada visualmente; calibrar com o modelo definitivo (ARKit ou `Fcl_*`).

### 18.5 Critérios de aceite (§11)

- [x] VRM carrega sem erro e sem escala/rotação inválida.
- [x] Humanoid completo com olhos e dedos (jaw ausente no teste).
- [x] 24 estados mapeados; 0 canais fantasma.
- [x] `blink` funcional.
- [x] `lookAt` funcional.
- [x] Fala produz visemas; `BocaAberta` usa expressão custom.
- [x] Sons explícitos (`[SOUND:x]`) tocados; fallback por estado; desconhecidos ignorados.
- [x] Opção **Sons** no menu `⋯`, persistida e separada da voz (**default OFF**; voz/TTS **default ON**).
- [x] Interrupção ao enviar corta a fala e fecha a boca (`interromperFala`); a expressão permanece.
- [x] TTS começa na primeira frase (fala em fluxo; requer reinício do plugin/hub).
- [x] Ações/expressões/sons por frase no início do áudio (`frases[]`).
- [ ] Interrupção zera áudio/visemas/expressão (a voz já para; o reset explícito é P3).
- [x] Idle sem T-pose e com pés no chão.
- [x] Spring bones estáveis no idle.
- [x] VRAM/FPS dentro do orçamento (60 FPS; ~130 MB de texturas).
- [x] Fallback `raven_v5.glb` funcional.
- [x] Meta de licença lida e registrada (§17.1).

> Godot e `addons/raven_copilot/` não foram tocados.

### 18.6 Validação ao vivo (2026-10-20, após reiniciar opencode + hub)

- **Plugin ativo:** `canal_fala_parcial.json` e `canal_tui.json` passaram a ser escritos com `part_id` (`prt_…`).
- **Hub → consola:** um `fala_parcial` **sozinho** (sem qualquer `fala` final) gerou **2 pedidos de TTS** — uma por frase — e mudou a expressão (`Alegria` → `Conversa`) no início de cada áudio.
- **`fala` final:** o texto da Raven aparece no chat da consola; o `part_id` correlaciona o fecho da sessão de voz.
- **VRM em cena:** 57 morphs, 24 expressões, 0 ausentes, **60 FPS** em repouso.
- **Correção de robustez no hub:** os watchers já não engasgam com JSON a meio de escrever (`_ler_json_seguro`); antes imprimiam `erro no canal de atividade/pensamento` a cada reescrita.
- **Nota:** o plugin reescreve o `canal_tui` mais depressa do que o hub o consulta (0,8 s) — num teste com um "final" falso, o canal real atropelou-o. Para ensaios determinísticos, o canal tem de estar em repouso.

---

## 19. Etapa seguinte — o que se fez SEM o modelo final (2026-10-20)

Tudo o que não depende do `.vrm` definitivo foi feito. O modelo final só é preciso para **`jaw`, blendshapes/ARKit e texturas** — VRMA e mãos/dedos já funcionam, e guarda-roupa saiu do escopo (§9.2).

### 19.1 VAD + barge-in (o último comportamento VTuber em falta)

- `src/canais/vad.ts`: VAD por energia (RMS) com histerese, sobre `getUserMedia` com **`echoCancellation: true`**. É o cancelamento de eco do navegador que separa a voz do utilizador da voz da Raven nos altifalantes.
- `vozAte` × `falandoAte`: a **voz** (áudio real a tocar) é separada da **boca** (janela visual). O microfone deixa de estar surdo quando o TTS falha ou está desligado.
- `deveAceitarTranscricao()`: a decisão é uma função **pura** (testada). Sem VAD, o comportamento antigo mantém-se; com VAD, falar por cima **interrompe** a Raven.
- A interrupção acende o botão do microfone (`.btn-hud.interrompeu`).

### 19.2 Respostas superadas

- Cada resposta tem uma `parte` (o `part_id`). Uma resposta nova **supera** a anterior: a antiga deixa de se falar e o seu final já não a repete.
- Verificado: parcial → 1 fala; final da mesma parte → **0** pedidos; final de parte superada → **0** pedidos.

### 19.3 Contrato `texto` × `fala`

- O hub manda **dois** textos: `texto` (exibição, com Markdown) e `fala` (voz, liso). Cada frase leva `texto`, `fala` e `fechada` (a última frase ainda a crescer **não** é falada).
- A consola passou a usar as frases do hub como fonte única (deixou de as re-dividir).

### 19.4 Memória de interrupção

- A interrupção viaja: consola → `/api/fala` (`interrompida`) → hub → plugin → o agente recebe `[interrompida pelo Criador — a tua resposta anterior foi cortada a meio]`.
- O agente sabe que ficou por dizer.

### 19.5 QA e performance

- `npm test` → **14 testes** (contas puras da fala + decisão de barge-in).
- `python visor/test_parsear_fala.py` → **19 verificações** (o contrato do hub).
- `three-vrm` saiu para o seu próprio chunk (190 kB); o bundle principal desceu de 1.680 kB para **1.491 kB** (417 kB gzip).
- **Bug corrigido no caminho:** a fila da fala em fluxo encravava depois de uma interrupção (a bomba não voltava com a geração nova) — a Raven calava-se para sempre. Está corrigido e testado.

### 19.6 Bug corrigido na inferência de sentiment

`parsear_fala` herdava o estado **global** para as frases: a última frase contaminava as primeiras. Agora cada frase infere o **seu** sentimento (pergunta → Duvida), e uma tag forte no início colore as frases seguintes.

---

## 20. Como o corpo se anima (a pergunta que falta responder)

### 20.1 O mecanismo do three-vrm (o que é nosso e o que é dele)

```
   rig normalizado   "Normalized_J_Bip_C_Hips"   ← o MIXER escreve aqui
          │  (VRMHumanoid.update, a cada frame)
          ▼
   rig cru           "J_Bip_C_Hips"              ← o corpo real
          │
          ▼
   spring bones      cabelo, saia, mangas        ← simulados pelo three-vrm
```

Três factos que mudam a forma de pensar:

1. **O rig normalizado é um humanoide padrão em T-pose** (`hips`, `chest`, `leftUpperArm`…). O `VRMHumanoid.update()` copia-o para os ossos verdadeiros a cada frame. Por isso uma animação feita num corpo serve noutro corpo — é o mesmo esqueleto lógico.
2. **O rig normalizado é um DELTA sobre a pose do modelo.** No VRM de teste (VRoid) o modelo exporta em T-pose. A direcção dos braços foi **medida no ficheiro** (não adivinhada): o `J_Bip_L_UpperArm` aponta exactamente para **+X** e o direito para **−X**, ou seja, horizontal. Para os pôr ao lado do corpo é preciso rodar **90°** (π/2): esquerdo em **Z negativo**, direito em Z positivo. Com 74,5° o braço fica 15,5° abaixo da horizontal — a **A-pose**.
3. **O que se escreve no rig acumula.** A camada viva e os clips têm de partir sempre da pose de repouso, ou a Raven deforma-se ao fim de uns segundos.

### 20.1.1 A correcção que veio do teste do Criador («fica em T-pose»)

O rig normalizado **nasce todo em identidade** (é sintético: o three-vrm copia as posições do modelo e deixa as rotações a zero). Duas conclusões que estavam erradas no código:

- **O repouso não se lê do rig — define-se.** Ler o quaternion do nó no arranque apanha o que lá estiver (incluindo lixo de uma montagem anterior).
- **O repouso tem de ser absoluto (`copy`), nunca multiplicativo (`multiply`).** Era multiplicativo: cada remontagem (HMR, troca de vista) somava o delta outra vez. Duas aplicações rodavam os braços a dobrar; com o sinal corrigido, aplicações sucessivas devolviam o braço a ≈ identidade — a **T-pose** que o Criador viu, e só no Inteiro porque é a vista onde os braços se vêem todos.

Agora `REPOUSO` é uma tabela fixa (`src/cara/avatar/clipes.ts`) com a direcção **medida no ficheiro**: 90° (π/2) para descer o braço da horizontal até à vertical. `reporRepouso()` **copia** (ou põe identidade), e os clips nascem sempre da identidade + tabela. Há testes de regressão (`clipes.test.ts`) que aplicam o repouso cinco vezes e exigem o mesmo resultado, e que exigem que o braço aponte para **baixo** (|x| < 0,02, y < −0,999) — a A-pose de 74,5° falha esse teste.

### 20.1.2 A pose medida (o oráculo)

O `pose.test.ts` lê o **VRM real**, reconstrói a cadeia de ossos e aplica a
mesma conta do `VRMHumanoidRig` (`raw = inv(PW) · rig · PW · boneRot`), medindo
a mão **em metros**. Validado contra o browser: a simulação dá a mão a −0,226 e
a medição ao vivo deu −0,221.

Números que fecharam o caso:

| Estado | Mão (x, y) | Leitura |
| :--- | :--- | :--- |
| T-pose | (−0,539; 1,32) | braços na horizontal |
| 74,5° (ontem) | (−0,226; 0,908) | **A-pose** (15,5° de abertura) |
| 90° | (−0,112; 0,893) | **dentro da coxa** (o ombro está a 0,112; a coxa chega a 0,155) |
| **82° (10° de abertura)** | **(−0,186; 0,893)** | 3 cm de folga — o valor certo |

O balanço do corpo tinha dois erros: a camada viva punha **Y (yaw)** na anca —
o corpo *rodava* de um lado para o outro — e o clip `idle` tinha a track da anca
com 6,4 s dentro de um clip de 5 s, o que dava um **salto no loop**. Agora: só
**Z (inclinação)**, período único de 6,4 s e o tronco contra-inclina.

Um mixer esquecido também escreve nos mesmos ossos (o gltf é cacheado por URL): o `useEffect` dos gestos agora faz `stopAllAction()` + `uncacheRoot()` ao desmontar.

### 20.2 As três camadas (a ordem importa)

| # | Camada | O que escreve | Quando |
| :--- | :--- | :--- | :--- |
| 1 | **Repouso** | a pose de repouso do rig (braços ao corpo) | arranque |
| 2 | **Clip** (mixer) | o gesto ou o idle, por cima do repouso | contínuo / a pedido |
| 3 | **Camada viva** | o olhar, a respiração, a postura emocional | cada frame |

Por frame: **repõe o repouso → o mixer escreve → a camada viva soma-se → `vrm.update()` leva tudo aos ossos**.

### 20.3 O que já está feito

- `src/cara/avatar/clipes.ts` — o catálogo (`idle`, `respirar`, `acenar`, `olhar`) e os clips **gerados** em código, escritos como DELTA sobre a pose de repouso.
- `src/cara/avatar/VRMBusto.tsx` — o mixer, o repouso, a camada viva e a ligação `anim` → gesto.
- `src/cara/avatar/avatarCtl.ts` — a ponte entre a fala (fora do Canvas) e o corpo (dentro do Canvas).
- O `anim` das frases (`[ANIM:acenar]`) chega pelo `onAcaoFrase` e toca o clip correspondente.

**Verificado no browser:** o idle oscila (peito −0,001 → −0,017, ciclo de 2,5 s; anca em Z) e o gesto `acenar` move o braço ~12 cm e volta.

### 20.4 O que falta (e depende do modelo final)

| Item | Depende do modelo? |
| :--- | :--- |
| **VRMA (`.vrma`)** — estático e animado | **feito** (2026-10-22) |
| **Gestos com as mãos (dedos)** — poses de foto e presets | **feito** (2026-10-22) |
| **Retarget dos 69 clipes Mixamo** | **não se aplica** — sem Godot e com um modelo só |
| `jaw` (mandíbula anatômica) | sim — o modelo não tem |
| Guarda-roupa e poses do modelo final | **não se aplica** — §9.2 |

> **2026-10-22 — Roteiro de Solução e Aprendizado Visual:** A resolução do suporte oficial a `.vrma`, o controle articulado de mãos/dedos e o aprendizado de poses por fotos foi detalhado e aprovado em [[PLANO_SISTEMA_MOTOR_E_APRENDIZADO_VRM]] (planos da Estação, `01-planos/Estacao/`), integrando a tecnologia do MediaPipe Pose/Hands testada com sucesso no `raven.vrm`.

### 20.5 Como se autora um clip novo (o método)

1. Escrever o gesto como um **delta em relação ao repouso** (graus por eixo, por keyframe).
2. Registá-lo em `CLIPES` e em `ANIM_PARA_CLIPE` (o nome é a tag `anim` que a Raven escreve).
3. A tag `[ANIM:acenar]` na fala passa a chamar o clip.

Para ficheiros `.vrma` (o formato oficial), o caminho é o mesmo: o `VRMAnimationLoaderPlugin` carrega e o `createVRMAnimationClip` dá o clip — com a vantagem de trazer **expressões e lookAt** no mesmo ficheiro.


---

## 21. Contrato do modelo (trocar de VRM sem recalibrar)

O VRM garante os **ossos** e as **rotações** dos clips. Não garante as
**proporções**. Um braço de 40 cm e um de 55 cm aceitam o mesmo clip, mas a mão
cai em sítios diferentes — e o ângulo que põe a mão ao lado do corpo num modelo
mete-a dentro da coxa noutro.

Por isso nasceu `src/cara/avatar/contrato.ts`: ao carregar **qualquer** VRM,
mede o corpo e deriva o que dependia de números fixos.

| Derivado | De onde | VRM de teste |
| :--- | :--- | :--- |
| `altura`, `topo`, `base` | `Box3` da cena | 1,6585 m |
| `ombroX` | posição do `leftUpperArm` no rig normalizado | 0,111 m |
| `coxaX` | junta da perna × 2,05 (a spec não dá largura de perna) | ~0,154 m |
| `braco` | soma dos offsets `upperArm→lowerArm→hand` | 0,427 m |
| `olhoY` | posição do `leftEye` | 1,49 m |
| **`abertura`** | `asin((coxaX + 2 cm − ombroX) / braco)` | **9,0°** |
| **câmaras** | altura do quadro / `tan(fov/2)` | 0,694 / 1,582 / 2,601 m |

Verificado ao vivo: braço a (±0,157; −0,987), mão a −0,173 (coxa a −0,154),
câmara em (0; 1,493; 0,694) com fov 32, topo da cabeça em NDC 0,807.

O que **continua** a precisar de atenção ao trocar de modelo: nomes de
expressões (`Fcl_*` vs ARKit), nomes de materiais para a roupa, `jaw` e as
constrições. O resto — fala, olhar, piscar, gestos, spring bones — é padrão.


---

## 22. Auditoria ao plano (2026-10-22)

Conferência do plano contra o código e o browser, com medições.

### 22.1 Em conformidade

| Critério (§11) | Medição |
| :--- | :--- |
| Sem NaN | 139 ossos, 0 NaN |
| 24 estados, 0 canais fantasma | `faltam: []` |
| `blink` não apaga a emoção | `Fcl_EYE_Close=1` + `Fcl_EYE_Joy=0,25` + `Fcl_MTH_Joy=0,55` |
| Visema vence a boca | estado 0,65 → a falar 0,178 → volta 0,65 |
| Interrupção zera a boca | 0,206 → 0 em 400 ms |
| Idle sem T-pose | braços (±0,16; −0,99) |
| Fallback GLB | `legado/raven_v4.glb` (17,7 MB) |
| Performance | 54 FPS, heap 124 MB, `.vrm` 15,9 MB |

### 22.2 Divergências resolvidas nesta auditoria

1. **Roupa por heurística** (§9.2 proibia): substituída por **manifesto explícito**
   (`src/cara/avatar/roupa.ts`). O export do VRoid **funde as malhas** (corpo +
   cabelo + roupa no mesmo mesh), por isso a roupa é escondida por **material**
   (`colorWrite`/`depthWrite`), não por mesh. O normalizador cobre os sufixos
   `(Instance)` e `(Outline)`. Verificado: 6/6 materiais.
2. **Visemas no morph errado**: `aa` estava em `Fcl_MTH_Large` (boca fechada) e
   `oh` em `Fcl_MTH_Small`. Corrigido para `Fcl_MTH_A`/`Fcl_MTH_O`.
3. **Prioridade da boca**: as expressões somavam (BocaAberta 0,65 + aa 0,9 =
   1,55). Agora o visema escreve o morph da boca depois do `vrm.update`.
4. **Sliders FACS** ignorados no VRM: mapa `FACS_PARA_VROID` + aplicação
   depois do `vrm.update`.
5. **Boca antes do áudio**: a janela abria no evento (durante a síntese). Agora
   só abre sem voz; com voz espera pelo áudio (e há fallback se o TTS falhar).

### 22.3 Divergências assumidas

- **Envelope**: o plano pedia RMS a 20 ms do buffer; usamos FFT do analisador.
  Medido: **30 ms** de atraso, correlação **0,99**. Aceite.
- **`AvatarDriver` formal** (P1): adiado, como o próprio plano previa.
- **TTS**: ~6,7 s por frase (Kokoro CPU). Escondido pelo fluxo por frase.

### 22.4 Pendente (P4)

`jaw` (o modelo não tem); limites biomecânicos cotovelo/joelho/antebraço
(`JointAngleLimits`, Fase 2 do plano motor).


### 22.5 Licença

O modelo definitivo (`raven v1.1`, 2026-10-22) declara
`allowRedistribution: true`, `modification: allowModificationRedistribution`,
`commercialUsage: corporation` — a reexportação resolveu a pendência do
`raven_teste` (`prohibited`/`false`). Continua a ser um modelo só, evoluído no
VRoid.

### 22.6 Aprender pose de imagem (2026-10-22)

`avatar/visao/pose.ts` (MediaPipe `pose_landmarker_lite`, lazy) +
`solucionador.ts` (landmarks → rotações, top-down). O mapa de eixos
`EIXOS = { x: 1, y: -1, z: -1 }` foi medido numa foto real (MediaPipe +x =
esquerda do corpo, +y para baixo, +z para longe).

Divergência encontrada e resolvida: a foto cortada na cintura devolvia
joelhos/tornozelos inventados e o corpo **agachava**. Agora cada osso só é
tocado se **todos** os seus landmarks tiverem visibilidade ≥ 0,5; abaixo disso
fica no repouso. Verificado: 6 ossos resolvidos, mãos (0,13; 1,33; 0,27) e
(-0,17; 1,35; 0,32), pés intactos (0,12).

**Dedos (2026-10-22).** `visao/maosVisao.ts` (`HandLandmarker`, 7,8 MB, lazy)
lê 21 landmarks por mão; `dedosDaMao` aplica o **ângulo de cada junta** no eixo Y
local (direita +, esquerda −). O lado vem da distância aos punhos do corpo na
imagem; sem mão, fica o preset. Verificado: 36 ossos, pontas (0,07; 1,41; 0,31)
e (0,11; 1,40; 0,32).

UI: **⋯ → Aprender pose (imagem)** com aviso de progresso (`.aviso-avatar`) —
o primeiro carregamento do MediaPipe demora. O gesto aprendido é gravado pelo
`POST /api/gesto` no hub (`.vrma` + manifesto).

### 22.7 Raven Pose Studio Integrado (2026-10-22)

A suite ImageToVRMPose foi migrada integralmente para dentro da Consola (`public/studio/`), com:
1. **Carregamento por Default do Modelo Raven (`raven.vrm`):** Ao iniciar o estúdio, o avatar oficial da Raven é ancorado automaticamente no palco 3D, dispensando uploads manuais ou manequins genéricos.
2. **Catálogo Unificado de Poses da Raven:** Menu no topo que lista e carrega instantaneamente qualquer pose catalogada (`pose_raven`, `bracos_cruzados`, `apontando`, `pose_teste`, `teste_01`, `animacao` e entradas gravadas em `public/assets/anims/catalogo.json`). A aplicação extrai rotações dos 52 ossos do `.vrma` diretamente para o rig normalizado via Three.js.
3. **Menu Superior Gótico & Navegação:** Botão proeminente de retorno à Consola (`/#/admin`), seletor de idioma em Português (`pt-BR`), indicador de status de telemetria da Raven e remoção da opção obsoleta "Sobre".
4. **Drag & Drop com Batismo Cognitivo na Consola:** O dropzone nativo no canvas 3D da Consola intercepta imagens, resolve esqueleto/mãos e abre o modal gótico para atribuir intenção, gatilhos e persistência automática na memória (`01 - Raven/memoria/gestos/`).

### 22.8 Curadoria de Poses & Gerenciamento Ativo (2026-10-22)

1. **Varredura e Higienização de `docs/material a ser curado`:**
   - 4 duplicados com hashes SHA-256 comprovadamente idênticos eliminados (`pose_apontando.vrma`, `pose_bracos_cruzados.vrma`, `pose_teste_raven_cool.vrma`, `teste_animation.vrma`).
   - 7 novos clipes VRMA (`VRMA_01` a `VRMA_07`, durações de 7,2s a 11,8s) migrados para `04 - Estacao/consola/public/assets/anims/` e registrados em `catalogo.json`.
2. **Endpoints de Curadoria e Gestão no Hub (`servidor.py`):**
   - `GET /api/gesto/listar`: devolve o inventário completo de gestos com metadados.
   - `POST /api/gesto/editar`: atualiza nome/identificador `[ANIM:<nome>]`, renomeia `.vrma`, edita intenções cognitivas e palavras-chave de conversa, sincronizando `catalogo.json` e a memória `01 - Raven/memoria/gestos/{nome}.md`.
   - `POST /api/gesto/deletar`: remove permanentemente a pose do catálogo e exclui o binário `.vrma` e o arquivo de memória markdown associados.
3. **Painel de Curadoria no Raven Pose Studio:**
   - Botão `[⚙️ Curadoria]` integrado ao cabeçalho.
   - Modal com listagem completa, busca em tempo real, visualização de tags, intenções, gatilhos e durações.
   - Ações atômicas: `[▶ Testar Pose]` (aplica na cena 3D instantaneamente), `[✏️ Editar]` (abre formulário gótico de edição) e `[🗑️ Excluir]` (com confirmação segura).
