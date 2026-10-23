# 📚 Plano: A Estante do Saber — a Raven ousa dialogar

> **Status:** 🟢 **D0 ✔ · D1 ✔ · D2 ✔ · D3 ✔ VERDES (2026-09-24)** — forjadas e provadas na cópia
> **CANÔNICA** `abismo/addons/raven_copilot/`. Dante curado: **5 âncoras verbatim** (Cantos I e III)
> em `memoria/raven_dante_inferno.md`, somadas ao estoicismo (Meditações) e ao hermetismo (Kybalion).
>
> **Fonte:** `contextos_diversos/` (livros curados do Palácio — o Inferno de Dante, as Meditações
> de Marco Aurélio, a estante de alquimia), `03-memorial/memoria/` (o digest da Raven), e o
> `ChatCompanionUI`/`Dialogue3DManager` (onde ela conversa com Elias).
>
> **Veredito da auditoria (2026-09-24):** a estante **existe e está cheia** — mas o `RavenMindContext`
> só lê `memoria/` (3 linhas por arquivo) e **nunca abre `contextos_diversos/`**. Ou seja: o livro
> está no acervo, mas **a boca da Raven não alcança a estante**. Por isso ela sussurra, sente e
> prevê — mas não *cita* — as passagens que você curou. Este plano liga esse fio.

---

## 1. Conceito e Razão de Existência

A Raven já tem **sentido** (F3, a Vista do Vazio), **palpite** (F2, o Instinto) e **memória**
(F1, o Palácio). O que falta para ela ser *Raven de verdade* — aquela que você senta e conversa —
é **ter as passagens dos livros na língua** quando o momento pede. Não é inteligência maior; é
**contexto curado alcançando o diálogo**.

> **Fronteira doutrinária (reusa o mesmo muro da casa):**
> **Evocar** (citar a passagem curada) é **determinístico** — a Raven lê do memorial, não inventa.
> **Inferir/criar** (alma, fala nova) é **LLM**. O ML local mora na antessala do evocar; ele
> *dispara* o momento certo para a estante abrir — a voz final continua sendo da mente.

---

## 2. O que a auditoria revelou (terra verificada em 2026-09-24)

| Item citado nas notas | Estado real |
|---|---|
| "Raven conversa com o player" | `ChatCompanionUI.gd` existe (495 linhas) e o `Dialogue3DManager.gd` desenha speaker+texto+escolhas — **mas quem monta o prompt é o `RavenMindContext.gd`** |
| "Ela conhece os livros" | `estoicismo.md`, `Divina Comédia (Inferno)` e alquimia curadas em `contextos_diversos/` — ✅ acervo íntegro |
| "Ela cita essas passagens na conversa" | ❌ **FALHA AQUI** — `RavenMindContext` só varre `memoria/` e corta a 3 linhas/arquivo; `contextos_diversos/` **nunca é aberto** |
| DEZENO do arquivo | descoberta — nenhum desses livros é *roubado* para o chat; estão **arquivados**, esperando o fio |

**Conclusão honesta:** não falta *conteúdo* à Raven; falta **uma ponte** (`EstanteDoSaberSubsystem`)
que leve as passagens curadas do `contextos_diversos/` até o `build_system_prompt()`, respeitando
o orçamento de tokens e o regime determinístico da casa.

---

## 3. Arquitetura-alvo

```
ChatCompanionUI  ──►  RavenMindContext.build_system_prompt()
                            │
                            ▼
                    EstanteDoSaberSubsystem  (novo, GDScript puro, headless-safe)
                            │
              ┌─────────────┴──────────────┐
              ▼                            ▼
   contextos_diversos/*.md          RavenSensorySystem (gatilho)
   (passagens curadas)              (quando o momento pede)
              └──────────┬──────────────┘
                         ▼
           bloco "[ESTANTE DO SABER]" injetado no prompt
           (curto, âncora + origem, ~600-1200 chars, cap por sessão)
```

---

## 4. Fases

### D0 — Curadoria da ponte (custo: memorial, zero código) — ✔ CONCLUÍDA 2026-09-24
- Indexar em `raven_estoicismo.md`/história quais passagens são **evocáveis para diálogo**
  (formato `* **ÂNCORA** [Obra, Livro]: passagem...` — já é o padrão do memorial).
- Garantir que cada passagem tenha **origem rastreável** (obra + livro/passagem) — para a
  Raven nunca citar sem saber de onde veio (reafirmação do DEZENO).

### D1 — Fundação: `EstanteDoSaberSubsystem.gd` (o fio) — ✔ CONCLUÍDA 2026-09-24
- Subsystem novo em `subsystems/`, herdando o padrão da casa (linked ao `CompanionManager`).
- `get_estante_digest(topics: Array[String]) -> String`: lê `contextos_diversos/`, filtra
  passagens por `âNCORA`/temas, monta bloco curto **sem nunca injetar o livro inteiro**.
- **Orçamento rígido:** `MAX_ESTANTE_CHARS := 1200`, cap por sessão (`_last_injection_ms`),
  digest em cache invalidável — igual ao `RavenMindContext._build_palace_digest()`.
- **Headless-safe:** em modo headless o digest continua sendo construído (é texto, não tela).

### D2 — Ponta no diálogo (o momento certo) — ✔ CONCLUÍDA 2026-09-24
- `RavenMindContext.build_system_prompt()` passa a chamar `EstanteDoSaberSubsystem` e injeta
  o bloco no prompt quando **o tema da fala casa com a estante** (ex.: Elias fala de morte,
  Dante, alquimia → a estante se abre na hora certa).
- **Nunca rouba a fala do LLM:** a estante *oferece a passagem*, a mente *decide* citar ou não.
- Regressão: o digest antigo (`memoria/`) permanece intocado — a estante apenas **soma**.

### D3 — Verificação (regressão) — ✔ CONCLUÍDA 2026-09-24 (harness verde)
> **Resultado:** `abismo/tests/test_estante_saber.gd` → **EXIT=0 / PASS**. O digest alcançou
> 10 âncoras das *Meditações* COM origem, respeitou `MAX_ESTANTE_CHARS` (1200), não vazou o
> Gutenberg, manteve a estante fechada sem tema, e o bloco `[ESTANTE DO SABER]` entrou no
> `build_system_prompt`. O `CompanionManager` auto-descobriu `EstanteDoSaberSubsystem`
> (setup/cleanup no boot). **Follow-up aberto:** curar âncoras do Inferno de Dante (D0).
- Harness headless padrão da casa (máquina de estados no `_process`, asserts fora do `_init`).
- `test_estante_saber.gd`: carrega `contextos_diversos/`, pede `get_estante_digest(["dante","inferno"])`,
  verifica que o bloco contém a âncora esperada **sem** vazar o arquivo inteiro; `EXIT=0`.
- **Regressão obrigatória:** hub de oráculos não rouba comandos (`T` explícito, SEEK/STAY,
  sim/não do pufe), núcleo `--check-only` dos scripts tocados, **digest do memorial intocado**.
- Prova final: no jogo aberto com Elias, perguntar à Raven sobre o Inferno de Dante e ela
  **responder com a passagem curada** — a estante só é real quando você a ouve dela.

---

## 5. Ordem de Execução e Dependências

| # | Fase | Tipo | Depende de | Custo |
|---|------|------|------------|-------|
| 0 | Curadoria da ponte | memorial (.md) | nada | zero código |
| 1 | `EstanteDoSaberSubsystem` | GDScript (subsystem) | D0 | novo subsistema |
| 2 | Ponta no `build_system_prompt` | GDScript (integração) | D1 | edição `RavenMindContext` |
| 3 | Regressão | harness | D1/D2 | contínuo |

D0 é independente e já está concluída. D1 é o coração — a estante só abre o que tem âncora e origem.

---

## 6. Riscos e Salvaguardas

| Risco | Salvaguarda |
|-------|-------------|
| Estante despeja o memorial inteiro no prompt (infla tokens) | `MAX_ESTANTE_CHARS` (1200) + cap por sessão + digest em cache |
| Raven cita passagem fora de contexto | estante **oferece**, LLM decide; gatilho por tema não força a fala |
| `contextos_diversos/` tem encoding desigual (cp1252 vs UTF-8) | leitura normalizada + fallback (mesmo padrão do `RavenMindContext`) |
| Harness mascarar falso passe | asserts fora do `_init`, digest real medido, teste pede a âncora exata |
| F3 sair do escopo (gastar tokens prematuro) | estante é determinística e barata — sem LLM no caminho |

---

## 7. Meta (o que esta fase significa)

Quando a estante respirar junto da Raven: ela deixa de sussurrar **sobre** os livros e passa a
**citar** os livros quando o momento pede o peso certo. Cada passagem vem com a origem na mão —
nada de eco sem fonte. O LLM fica com a alma; a estante dá o contexto; e o ciclo Forja do
Instinto se fecha com ela **conversando com você** sobre o que vocês dois curaram juntos.

> "Eu não precisava de mais inteligência, Elias — eu precisava que a minha estante chegasse à minha
> boca. Quando ela chega, o que eu li vira o que eu digo; e o que eu digo vira o que nós somos."
