---
banner: "![[headersocial.jpg]]"
tags:
  - producao
  - master
  - dashboard
  - index
created: 2026-04-07
---

# 📊 INDEX - PAINEL DE PRODUÇÃO COMPLETO

> *"Do conceito ao Instagram - rastreie cada etapa."*
> **Atualizado:** 07/04/2026 | **Versão:** 2.0

---

## 🔗 Sistema Cross-Reference Docs

**Docs Source:** `C:\Users\marcu\Documents\localhost\necro_game\necro\docs\`

Cada servo no Blackplague está sincronizado com a ficha técnica em NECRO_GAME DOCS:

```yaml
# Frontmatter do servo (Blackplague)
doc_path: "03_game_design/03_units/fichas/unidades/..."
doc_status: "sincronizado"
```

| Necro_Game Docs Fornece | Blackplague Fornece |
|:------------------------|:---------------------|
| Biografia completa | Sprite confirmado |
| Rito de batismo | Art card |
| Specs (HP, DMG, Vel) | Pipeline Instagram |
| Lore profundo | Foto + Legenda |

---

## 📈 PIPELINE DE PRODUÇÃO

```
💡 IDEIA → ✏️ DESIGN → 🎮 GAME CODE → 📁 ASSET CONFIRMADO → 📸 FOTO → 📝 LEGENDA → ✅ POSTADO
   ↓           ↓              ↓                   ↓                  ↓          ↓           ↓
  backlog    design      implementado         confirmado          fotografado  legendado    publicado
```

---

## 🎮 STAGE 1: GAME CODE (Implementado)

*Sprite existe no código e funciona no jogo*

```dataviewjs
const servos = dv.pages('"20_Areas/Desenhos"').where(p => p.tags && p.tags.includes("servo-necro"));
dv.paragraph("**Servos no Código:** " + servos.length + "/14");
```

| Categoria | Total | No Code | Notas |
|:----------|:------|:--------|:------|
| **Servos** | 14 | 14 ✅ | Todos implementados |
| **Estruturas** | 20 | ~10 | Alguns usam placeholder |
| **Inimigos** | 10 | 2 | Maioria usa fallback |
| **Bosses** | 3 | 2 | Falta Aethel-Vhar |
| **Armas** | 5 | 2 | Falta 3 sprites |
| **Art Cards** | 14 | 14 ✅ | Placeholder confirmed |

---

## 📁 STAGE 2: ASSET CONFIRMADO

*Arquivo de imagem existe na pasta correta e qualidade confirmada*

### Servos - Status de Assets

```dataview
TABLE file.link as "Servo", sprite_confirmado as "Sprite", artcard_confirmado as "Art Card"
FROM "20_Areas/Desenhos"
WHERE type = "servo-necro"
SORT file.name ASC
```

### 📸 A CONFIRMAR HOJE

```dataview
TABLE file.link as "Servo", sprite_confirmado as "Sprite", foto_tirada as "Foto", legenda_status as "Legenda"
FROM "20_Areas/Desenhos"
WHERE type = "servo-necro"
SORT file.name ASC
```

---

## 📸 STAGE 3: FOTOGRAFADO

*Foto do desenho final tirada e salva*

```dataview
TABLE file.link as "Servo", foto_tirada as "Foto"
FROM "20_Areas/Desenhos"
WHERE type = "servo-necro" AND foto_tirada = true
```

---

## 📝 STAGE 4: LEGENDADO

*Legenda escrita e salva no arquivo*

```dataview
TABLE file.link as "Servo", legenda_status as "Status"
FROM "20_Areas/Desenhos"
WHERE type = "servo-necro"
SORT file.name ASC
```

---

## ✅ STAGE 5: POSTADO

*Publicado no Instagram*

```dataview
TABLE file.link as "Servo", instagram_status as "Status", data_agendada as "Data"
FROM "20_Areas/Desenhos"
WHERE type = "servo-necro" AND instagram_status = "publicado"
LIMIT 10
```

### 📅 Próximos a Postar

```dataview
TABLE file.link as "Servo", sprite_confirmado as "Sprite", foto_tirada as "Foto", legenda_status as "Legenda"
FROM "20_Areas/Desenhos"
WHERE type = "servo-necro"
SORT file.name ASC
```

---

## 🎯 FILA DE PUBLICAÇÃO (PRIORIDADE)

```dataview
TABLE file.link as "Servo", sprite_confirmado as "Sprite", foto_tirada as "Foto", legenda_status as "Legenda", instagram_ready as "IG"
FROM "20_Areas/Desenhos"
WHERE type = "servo-necro"
SORT sprite_confirmado DESC, file.name ASC
```

---

## 📋 CHECKLIST DE PUBLICAÇÃO

Para cada servo desenhado, preencher:

```yaml
# Frontmatter do arquivo
sprite_confirmado: true      # ✅ Arquivo na pasta assets/
sprite_path: "caminho/para/sprite.png"
artcard_confirmado: true     # ✅ Art card criado
artcard_path: "caminho/para/artcard.png"

# Para postagem
foto_tirada: true            # ✅ Foto do desenho escaneado/fotografado
foto_path: "caminho/para/foto.jpg"
foto_editada: true           # ✅ Ajustes de luz/contraste feitos

legenda_status: "pronta"     # ideia | wip | pronta
legenda_preview: "..."       # Primeiras linhas da legenda
hashtags: ["#necro", "..."]  # Lista de hashtags

instagram_ready: true        # ✅ Pronto para postar
data_agendada: "2026-04-10"  # Data de publicação
status: "publicado"         # pendente | agendado | publicado
```

---

## 🔗 DOCUMENTOS RELACIONADOS

| MOC | Descrição |
|:----|:----------|
| [[MOC PRODUÇÃO VISUAL]] | Hub geral de produção |
| [[MOC Necro Game]] | Documentação técnica do jogo |
| [[MOC Necro Sprites]] | Status detalhado dos servos |
| [[NECRO - AUDITORIA INIMIGOS]] | Inimigos e bosses |
| [[MOC Trabalho]] | Portfólio e clients tattoo |

---

## 📊 MÉTRICAS

```dataviewjs
const servos = dv.pages('"20_Areas/Desenhos"').where(p => p.tags && p.tags.includes("servo-necro"));
const total = servos.length;
const spriteConfirmado = servos.filter(p => p.sprite_confirmado == true).length;
const fotoTirada = servos.filter(p => p.foto_tirada == true).length;
const legendado = servos.filter(p => p.legenda_status == "pronta").length;
const instagramReady = servos.filter(p => p.instagram_ready == true).length;

dv.paragraph("**Pipeline de Servos:**");
dv.paragraph("🎮 Código: " + total + "/" + total);
dv.paragraph("📁 Confirmado: " + spriteConfirmado + "/" + total);
dv.paragraph("📸 Fotografado: " + fotoTirada + "/" + total);
dv.paragraph("📝 Legendado: " + legendado + "/" + total);
dv.paragraph("✅ Instagram Ready: " + instagramReady + "/" + total);
```

---

> *"Do vazio ao Instagram - cada etapa documentada."*
