---
name: palco-composicao
description: >-
  Use when composing Palco images in layers (fundo, matriz, sobreposições,
  texto) in Debug das artes, previewing without writing, or saving a layered
  final linked to a Palácio #ID. Engine lives in the hub
  (ponte_muse._compor_camadas, POST /ponte-admin/arte/preview and
  /arte/montar mode camadas); this skill is the procedure only. Never erase
  or repaint the transparent matriz; preview never writes; nothing publishes
  without Marcus approval.
---

# Palco — composição por camadas (procedimento)

Plano-mãe: `04 - Estacao/visor/atendimento/goblin/PESQUISA-PALCO-PILHAS.md`.
Quem executa é a **Raven** (código/composição). O **Goblin** só vigia e
propõe (`edit: deny` na definição dele) — nunca usa esta skill para editar
nem postar. O **Mercúrio** só posta/agenda finais aprovadas no Instagram.

## Pipeline (nesta ordem)

`fundo → matriz → sobreposições → moldura/selo → texto → preview → salvar`

## Fluxo

1. Abrir a matriz no folhear do Debug das artes (estado 1, PNG transparente).
2. (Opcional) Enviar fundo e/ou sobreposições: uploads de imagem vão para
   `chamados_fotos/fundos` via `POST /ponte-admin/arte/fundo/upload`.
3. Montar camadas no painel **Camadas**:
   - imagem: `{tipo:"imagem", grupo, nome, x, y (0–1, centro), largura (0–1), opacidade (0–1)}`
   - texto: `{tipo:"texto", texto, x, y, tamanho (12–220), cor (tinta|papel|osso|#hex)}`
   - máx. 12 camadas; caminhos são resolvidos por nome simples (travessia recusada).
4. **Ensaio** → `POST /ponte-admin/arte/preview` com `{grupo, nome, formato, titulo, serie, preco, fundo?, camadas[]}`:
   devolve `imagem_base64` e **não escreve nada** (nem ficheiro, nem tabelas).
5. Ajustar e repetir o ensaio até estar certo. Só então **Salvar camadas** →
   `POST /ponte-admin/arte/montar` com `camadas` não vazio: grava ficheiro
   novo `*-camadas*.png` em `chamados_fotos`, regista a versão em
   `arte_versoes` (payload completo) e, com `palacio_id`/`papel`, liga à publicação.
   Sem `camadas`, `/arte/montar` mantém o comportamento legado (moldura/fundo).

## Regras invioláveis

1. A matriz canónica (PNG transparente) **nunca é apagada nem repintada**;
   fundos, molduras e composições são camadas deriváveis por cima.
2. Preview **nunca** grava; salvar só com preview visto.
3. Cada salvar é ficheiro novo + linha em `arte_versoes` — nunca sobrescrever
   um final anterior.
4. Geração (Gemini/pollinations) é para fundos/variações; **nunca edita a
   arte com fidelidade** fora do img2img fiel do Gemini. Custo confirmado
   no cliente antes do clique.
5. `link_publicado` só após publicação real confirmada no Instagram;
   nada publica sem aval do Marcus.

## Verificação mínima depois de mudar o motor

- Preview sobre matriz real: PNG devolvido, **zero ficheiros novos**,
  matriz com md5 igual antes/depois.
- Salvar: ficheiro `*-camadas*.png` existe, linha em `arte_versoes`,
  matriz intacta.
- Recusas: tipo de camada inválido, fundo inexistente, caminho `../`.
