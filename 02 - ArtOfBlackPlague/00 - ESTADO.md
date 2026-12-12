# 02 — ArtOfBlackPlague · o ofício

> **Quem:** Marcus — **tatuador**. `ArtOfBlackPlague` é o nome de **artista**.
> ==Aqui vive o profissional: o desenho, o processo, o portfólio. As **pessoas** não moram
> aqui — moram no Atendimento.==
>
> **Estado a 2026-10-21:** a casa existe; as gavetas nascem **com conteúdo** — uma pasta
> vazia é ruído, não organização.

---

## O que é deste domínio

| Gaveta | O quê | Estado |
|---|---|---|
| `criacoes/` | desenhos, flash, referências, estudos de traço | **ativa** — `flash-instagram/` (3 posts, 25 slides, [2026-11-02]) · `cobertura-gustavo/` · `lora-dataset/` (31 peças core + 4 papel + 1 biomecânico + 8 fora do núcleo, [2026-11-27]) |
| `processo/` | higiene, materiais, cicatrização, orçamento, consentimento | **ativa** — `cobertura.md`, `orcamento.md` |
| `portfolio/` | trabalhos feitos — só com consentimento de quem os tem na pele | **ativa** — `instagram.md`, `CV_Marcus_Vinicius_Zerma.pdf` |
| `historico/` | a agenda antiga, *se* se decidir que é ofício | a criar |

## A fronteira dos dados (não se toca)

Clientes, sessões, pagamentos e mensagens vivem em **SQLite** —
`visor/atendimento/atendimento.db` — servidos pelo **Atendimento** da estação, com token
fora do loopback.

> ==O vault guarda o **processo** e as **criações**; nunca as **pessoas**.==
> Uma foto de trabalho publicado exige consentimento. O portfólio não é um arquivo de clientes.

## O que **não** é deste domínio

| O quê | Onde vive |
|---|---|
| O **estudo** para o concurso de professor de Artes | `03 - Estudo-ACT/` |
| O jogo **Whisper of Ink · Abismo** | `Docs_abismo/` |
| A **estação** (consola · hub · plugin) | `04 - Estacao/` |
| A **memória** da Raven | `01 - Raven/` |

> **Regra-mãe:** um projeto não escreve dentro de outro. O `ArtOfBlackPlague` é um domínio
> **de trabalho** — não é o Palácio, não é a estação, não é o jogo.

---

## A cópia de dados de clientes (registada a 2026-10-23)

> **Decisão do Criador (2026-10-23):** ==estas informações são importantes para o sistema — **não se apagam**; documentam-se aqui.==

Existe uma cópia de dados de clientes **dentro do Palácio**, e isso é uma **excepção declarada** à regra «o vault nunca guarda as pessoas»:

| | |
| :--- | :--- |
| **Caminho** | `01 - Raven/backups/atendimento-2026-10-19/` |
| **Origem** | commit `46867fe` — *«memoria: Palacio em 01 - Raven, planos por dono, estudo unificado»* |
| **Estado no git** | **versionada** (os 5 ficheiros estão em `git ls-files`) |
| **Remoto** | **nenhum** (`git remote -v` vazio) — a cópia não saiu deste disco |

**O que contém** (medido, dados pessoais não transcritos aqui):

| Ficheiro | Conteúdo | Sensibilidade |
| :--- | :--- | :--- |
| `clientes.csv` (867 B) | 22 clientes · `nome, instagram, categoria, whats, ultima_tatuagem, observacao` | PII alta |
| `crm-export.json` (13,9 KB) | 24 clientes · 3 interacções · 2 sessões · 17 campos (inclui `ideia`, `valor_total`, `valor_pago`, `consentimento`) | PII alta |
| `igbot.db` (69,6 KB) | SQLite: 24 clientes · 3 interacções (texto livre) · 2 sessões · 2 posts do Instagram | PII alta |
| `MENSAGENS-CLIENTES.txt` (9,3 KB) | 221 linhas — **modelos** de mensagem da campanha *@artofblackplague* | não é PII (guião) |
| `config.json` (725 B) | configuração do bot IG; `access_token` e `app_secret` **vazios** | sem segredo |

**Onde estão os dados vivos (a fonte de verdade):** `04 - Estacao/visor/atendimento/` — `atendimento.db` (77,8 KB) e `clientes.csv`, **protegidos** pelo `.gitignore` do `visor/` (*«dados pessoais e banco vivo (nunca versionar)»*). O `clientes.csv` de lá é **idêntico** (hash igual) ao da cópia.

**O que fica por decidir (não se fez nada):**

1. A cópia está no **histórico do git**. Apagá-la do working tree não a retira do passado — só um *rewrite* (`git filter-repo`) o faria. Como não há remoto, o risco actual é este disco.
2. Se este repositório for **publicado**, a cópia tem de sair do histórico **antes**.
3. O `config.json` é da app `instagram-autopost` (fora do repositório), não do Ofício.
4. O lugar natural desta matéria é o **Atendimento** (`04 - Estacao/visor/atendimento/`), não o Palácio — a cópia fica onde o Criador determinou, e a excepção fica dita.
