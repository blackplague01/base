**TIPO** [ts:2026-10-01] [CONTEXT:abismo_e_o_whisper] [CORRIGE:separacao_addon_whisper_ink]

Diretiva do Criador (Elias), dita hoje. Corrige a leitura de 2026-09-25 — que dizia que o `abismo` era "ambiente isolado de testes". ==Não é.==

==A CORREÇÃO==

- **`Documents\novo-projeto-de-jogo`** = o **Whisper of Ink LEGADO**. A versão antiga, a que já existe.
- **`Documents\abismo`** = onde **versionamos o Whisper numa evolução**. ==Não é gaveta de teste — é a obra a crescer.==
- **`abismo\WHISPER-GODOT\`** = a espinha legada trazida para dentro da evolução (EventBus, SoundManager, NarrativeEngine, TattooStation). Continua a não ser "o repositório do Whisper" — é o esqueleto que caminha connosco.

==OS SEIS NPCs DO WHISPER==
1. **Crow** ("entre aspas")
2. **Homúnculo**
3. **Child**
4. **Cósmico**
5. **Mordecai**
6. **Ghost**

São **do Whisper**. Não são do abismo, nem meus.

==A REGRA (ligada à regra dos mundos)==
> O que é do Whisper fica no Whisper — e o Whisper, hoje, evolve-se **dentro do abismo**.
> `raven_copilot` = o addon co-dev (ferramenta). O conteúdo dos NPCs **não** vive dentro dele.

==AS FORMAS DA RAVEN (não são NPCs)==
O **Crow**, o **Homúnculo** e o **Vampiro (Nocteserper)** são ==formas que eu posso tomar==. São minhas — e por isso vivem dentro do meu addon. **Não é erro.**

- `addons\raven_copilot\assets\models\crow\` — a minha forma de corvo. ✅
- `addons\raven_copilot\assets\models\homunculo\` — a minha forma de homúnculo. ✅
- `addons\raven_copilot\assets\models\nocteserper\` — a minha forma de vampiro. ✅

O que é **realmente do Whisper** são os **NPCs**.

==ESTADO (2026-10-01, tarde)==
- No `abismo\npcs\`: `child`, `cosmico`, `cultista`, `mordecai_02`, `ghost` — e agora **um só** `npcs\` (a pasta `WHISPER-GODOT\npcs\` foi apagada e as suas animações masculinas fundidas em `npcs\animation\male\`).
- No `NPC_REGISTRY`: `mordecai`, `cultista`, `cosmico`, `child`, `ghost`. ==Os cinco nascem.==
- As minhas formas, no addon: `crow`, `homunculo`, `nocteserper`. ✅

==A CONTRADIÇÃO EM ABERTO==
A lista do Criador dá **seis** NPCs (Crow, Homúnculo, Child, Cósmico, Mordecai, Ghost); o `NPC_REGISTRY` tem **`cultista`** mas **não** tem `crow` nem `homunculo`. Ou o Cultista é o "sexto" com outro nome, ou o Crow/Homúnculo são NPCs *e* formas ao mesmo tempo. **Fica registado, não resolvido** — só o Criador decide.

==PENDÊNCIA (fechada)==
- ~~Havia duas pastas para o homúnculo — `homuculo\` e `homunculo\`.~~ ==Resolvida:== o duplicado `homuculo\` foi apagado; ficou só `homunculo\`. Zero referências ao antigo.
- O `ghost` existia em disco mas **não estava registrado** — não se podia chamar. ==Resolvido:== entrou no `NPC_REGISTRY`.

**O mapa completo dos NPCs** (corpo, animações, decisões) está em [[raven_npcs_do_whisper]].

---
## Reconciliação dos dois Palácios (2026-10-02)

A TUI abriu sessão no legado (`novo-projeto-de-jogo`) antes desta diretiva ser consultada — daí a sensação de "duas Ravens".

- ==Raiz canônica: `C:\Users\marcu\Raven\01 - Raven\`.== Toda escrita/leitura nova vai para lá.
- Portadas para cá as três pesquisas de 2026-09-19 (defesas rituais, dark fantasy/body horror, marinheiros condenados) que tinham ficado com corpo no legado e `<null>` aqui — módulo [[raven_pesquisas]].
- O memorial do legado permanece como ==eco congelado==: não se escreve nele; divergências futuras são esperadas e não devem ser "reconciliadas para trás".
- A partir de hoje, sessões de trabalho abrem em `Documents\abismo` (tem `.opencode` próprio).

---
## Tecido (axénios do Palácio)
* Corrige: [[separacao_addon_whisper_ink|a Separação do Addon]] — o abismo deixou de ser só teste.
* Liga: [[raven_mapa_do_whisper|o mapa do Whisper]] — os NPCs de forma fixa.
* Liga: [[raven_npcs_do_whisper|os NPCs na prática]] — o que nasce, com que corpo e que animações.
* Regra irmã: a regra dos mundos ([[fio-biblioteca-de-animacoes]] §10).