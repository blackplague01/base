# Dataset LoRA Visual — ArtOfBlackPlague (`blackplague_gravura`)

> **Domínio:** `02 - ArtOfBlackPlague/criacoes/lora-dataset/`
> **Origem (intacta):** `C:\Users\marcu\Downloads\Flash Sheets-20261127T193338Z-1-001\Flash Sheets`
> **Preparado em:** 2026-11-27
> **Regra de pureza:** os arquivos originais em `Downloads` **não foram alterados**. Toda peça aqui foi isolada individualmente em alta resolução (`PNG`, fundo branco puro) e pareada com legenda `.txt` pronta para treino local.

---

## Estrutura das Pastas

| Pasta | Conteúdo | Status para Treino |
| :--- | :--- | :--- |
| `01_gravura_pronto/` | **31 peças individuais** de gravura/hachura seca + **31 arquivos `.txt`** de legenda | **Pronto para treinar (LoRA v1)** |
| `02_revisar_fotos_papel/` | **4 fotos de papel** (`.webp`) já corrigidas em perspectiva, niveladas em branco e legendadas | **Quase prontas** — revisar ou mover para `01_gravura_pronto/` (vira **35 peças**) |
| `03_fora_do_nucleo/biomecanico_escuro/` | **1 tela vertical** (`09.jpg` recortada sem a porta/assinatura) + `.txt` | **Semente de 2º LoRA** (`blackplague_biomech`) |
| `03_fora_do_nucleo/cute_e_texto/` | **8 peças** (gatos fofos, astronauta, corações com texto, fósforo minimalista) | **Separadas** para não diluir o traço sombrio de gravura |
| `scripts/preparar_dataset.py` | Script determinístico reproduzível de extração, limpeza e legendas | Reutilizável quando entrarem novos flashes |
| `dataset_manifest.json` | Inventário completo (arquivo, origem, resolução, legenda) | Índice técnico |

---

## Como o Treino Vai Funcionar na GPU de 16 GB

### Palavra-gatilho (Trigger Word)
- Núcleo gravura: `blackplague_gravura`
- Núcleo biomecânico (futuro): `blackplague_biomech`

### Receita recomendada para 16 GB VRAM (offline)
- **Ferramenta:** `ostris/ai-toolkit` (Flux.1 Dev / Flux Klein / Qwen-Image) ou `Kohya_ss` (SDXL / Pony / Illustrious).
- **Resolução:** `1024x1024` com *bucketing* ativo (respeita as peças verticais sem esmagar proporção).
- **Rank / Alpha:** `dim = 16` ou `32`, `alpha = 16` (suficiente para capturar a hachura seca e o peso da linha sem decorar só os temas).
- **Steps estimados (31–35 imagens):** ~`1200` a `1800` steps com `lr = 1e-4` (AdamW8bit / Prodigy), salvando checkpoints a cada 250 steps para escolher o ponto exato onde o traço é 100% teu sem engessar a criatividade.
- **Para evoluir o dataset antes do treino:** sempre que você desenhar novos flashes em fundo branco, basta soltar na pasta `01_gravura_pronto/` seguindo o padrão `bp_XX_nome.png` + `bp_XX_nome.txt` começando com `blackplague_gravura, ...`.
