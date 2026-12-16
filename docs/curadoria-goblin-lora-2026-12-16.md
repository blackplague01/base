# Curadoria Goblin LoRA — material inventariado (2026-12-16)

Origem: chamado `chm_1797383860_966566` (correção da arte #27 + nota do Marcus
"tenho mais referencias me pergunte") e portão do mapa em
`05 - Destilacoes e Auditorias/mapa-goblin-pilhas-grelhas-imagens-lora-2026-12-15.md`.
**Nada foi treinado.** LoRA só com decisão explícita do Marcus. Originais intactos:
curar aqui = selecionar/captionar cópias para dataset, nunca repintar a matriz.

## Referencias existentes verificadas

| # | Arquivo | Origem | Formato | Papel no dataset |
|---|---|---|---|---|
| 1 | `27_goblin_saltando.png` (arte #27, 1538×1160 RGBA, 379.971 bytes) | Acervo local `todos_desenhos_transparentes` + cópia Drive `01/matrizes` (md5 idêntico) | PNG transparente autoral | **Matriz-alvo nº1** (estilo canónico) |
| 2 | `bp_29_goblin_saltando.png` (1666×1296 RGB, 811.945 bytes) + `bp_29_goblin_saltando.txt` | `02 - ArtOfBlackPlague/criacoes/lora-dataset/01_gravura_pronto` | Gravura fundo branco + caption existente | **Estilo alternativo** (gravura) — caption modelo reutilizável |
| 3 | `11-12-flash-goblin.png` | Drive `02/publicacoes/composicoes-flash-reais-2026-12-11-31` | Peça composta (moldura/selo) | Secundária (fluxo flash, não desenho puro) |
| 4 | `goblin.png` (256×256 RGBA) + 12 clips `goblin-*.mp4` em `atendimento_web/avatars` | Widgets Hoje/Dia | Poster + poses animadas (observando, inquieto, bravo, frenesi, fechado, visto, sino-frenetico, reaberto, executando, curioso, idle×2) | Secundária (poses/estados; frames extraíveis, estilo render) |

## Lacunas para o Goblin desenhável ser consistente

- Só **uma** matriz de desenho (#27, pose saltando) — LoRA com 1 pose vira carimbo dessa pose.
- Dois estilos misturados sem decisão: transparente autoral (#27) vs gravura fundo branco (bp_29).
- Faltam poses de referência: frente neutra, perfil, costas, gesto do sino, gesto do livrinho/lanterna, expressões (calmo, bravo, frenesi) e leitura de escala/proporção (cabeça/mãos/garras/capuz).

## Perguntas para o Marcus (as referencias que ele disse ter)

1. Quantas poses/versões do Goblin tens guardadas além da #27 e da bp_29? Em que formato (PNG transparente, fundo branco, foto de página)?
2. O alvo do treino é o estilo **matriz transparente** (#27) ou a **gravura** (bp_29) — ou os dois com captions separados?
3. Onde estão os ficheiros (pasta/Drive) para eu inventariar e copiar para o dataset sem tocar nos originais?
4. A correção pedida na #27 é sobre o desenho em si (pose/proporção) — mas matriz canónica não se repinta por terceiros; a correção vem das tuas referencias novas, certo?

## Portao (do mapa, sem atalhos)

- [ ] Mapa pilhas/grelhas/imagens aprovado — **feito 16/12 01:09** (cumprido).
- [ ] Acervo LoRA só com frase exata + certa + prova, zero PII — este inventário é o começo.
- [ ] Retestes repetidos nas frases que falharam (baterias 20/50/100 + lote Cao já fechados).
- [ ] Núcleo determinístico continua falando fato; LoRA, se vier, fica na borda e passa pela cerca igual.
- [ ] **Marcus decide treinar** — explicar/selecionar não é autorização para treinar.
