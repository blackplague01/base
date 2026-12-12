# Vault Legado `blackplague` — Roteiro de Produção & Acervo Curado

> **Caminho no disco:** `C:\Users\marcu\Documents\obsidian\blackplague`  
> **Natureza:** Cofre Obsidian anterior (abril/2026, ~597 arquivos) usado como **roteiro de produção visual**, pipeline de artcards/Instagram e arquivo histórico de estúdio.  
> **Regra:** **Não** é o banco vivo do Atendimento (`atendimento.db`) nem o Palácio principal (`01 - Raven/memoria/`). O Mercúrio não lê este cofre diretamente por MCP; o aproveitamento é feito por curadoria explícita.

---

## 1. Mapa do Conteúdo (Medido em 2026-12-08)

| Pasta | Arquivos | Papel real no ecossistema |
|---|---|---|
| `00_ROOT/` | 6 | `00_Home.md`, `00_MASTER_PLAN.md` (v5.11, 09/04/2026), `MANIFESTO.md`, `PLANO_EVOLUCAO_INTEGRADA.md`, `PORTAL_DO_VAZIO.md`. Define o fluxo de produção visual cruzado com `necro_game/docs` (specs → artcard → ficha → legenda/hashtags de Instagram). |
| `10_Projects/` | 148 | Templates de produção (`Necro - Template Arma/Armadura/Estrutura/Prop/Reliquia/Tomo`), sets lendários (`SET_BLOOD`, `SET_VOID`, `SET_EIDOLON`, `SET_LEGION`) e **13 fichas antigas de clientes de tattoo** em `Clientes. xX TATTOO Xx/` (inclui estilo `Black Plague.md`, `Banda Wintercoming.md`, etc.). |
| `20_Areas/` | 234 | `Desenhos/` divididos em 15 subdomínios (`00_props`, `01_estruturas`, `02_enemies`, `02_pois`, `03_bioma`, `03_servants`, `04_tomes`, `05_artcards`, `08_ferramentas`, `09_missoes`, `10_armas`, `11_npcs`, `12_campanhas`, `13_cinematics`, `14_arena`) + MOCs (`MOC_AREA_DESENHOS.md`). |
| `30_Resources/` | 191 | `assets/` (`artcards`, `sprites`), `imagens/` (`flash`, `fotos`, `Tattoo`) e `Referencias/` (`Fantasia Sombria`, `Horror Dark`, `Horror cosmico`, `Surrealismo`, `Weird Fiction`, `Medieval`). |
| `40_AUDIT/` | 4 | Auditorias de taxonomia, missões e campanhas de abril/2026. |
| `99_LEGADO/` | 14 | Processos práticos antigos do estúdio (`instrucoes_cuidados.md`, `minhas_observacoes_cuidados_tattoo.md`, `Laser day.md`, `Projeto de Serigrafia Artística.md`). |

---

## 2. Como Serve como Roteiro de Produção Hoje

1. **Modelo de pipeline visual por peças (reaproveitável no `@artofblackplague`):**  
   A estrutura `spec/ideia → arte/artcard → ficha visual → legenda + hashtags → publicação` descrita em `00_ROOT/00_Home.md` e `20_Areas/MOC_AREA_DESENHOS.md` é o precedente direto do fluxo de publicações atual (`Drive 02/publicacoes/` → tarefa `/palacio/item` → peça final em `Drive 01` / `~/raven/estudio/`).
2. **Acervo visual para curadoria (`30_Resources/imagens/`):**  
   Flashes, estudos e fotos de tattoo já produzidas servem como banco de referência para futuras lâminas, Reels ou portfólio no macbunto — sempre após remoção de nomes/PII.
3. **Referências temáticas (`30_Resources/Referencias/`):**  
   Descritores de estilo (*Blackwork*, xilogravura, hachura, pontilhismo, *Dark Art*, *Weird Fiction*) alimentam o léxico visual das legendas do Mercúrio sem depender de improvisação.
4. **Cuidados de estúdio (`99_LEGADO/`):**  
   Notas de pós-tattoo e *Laser day* podem ser revisadas e consolidadas no manual vivo de `02 - ArtOfBlackPlague/processo/`.

---

## 3. Fronteiras Invioláveis (O que NÃO Misturar)

* **Não plugar no Atendimento nem no MCP como pasta aberta:** ~80% do vault é legado de jogo (*NECRO_GAME*, Engine PIXI v2) e `Clientes. xX TATTOO Xx/` + `imagens/Tattoo/` contêm **PII** (nomes e fotos antigas de clientes).
* **Destino das peças aproveitadas:** tudo que for curado desse legado cai **higienizado e sem PII** em `~/raven/estudio/` no macbunto (área de trabalho visual) ou em `02 - ArtOfBlackPlague/`.
* **Reativação de clientes antigos:** qualquer cliente de `10_Projects/Clientes. xX TATTOO Xx/` só entra no CRM vivo (`atendimento.db`) após triagem explícita de Marcus na categoria `clientes_antigos`.
