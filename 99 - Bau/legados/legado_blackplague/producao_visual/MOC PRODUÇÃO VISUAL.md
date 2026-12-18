---
banner: "![[headersocial.jpg]]"
tags:
  - producao
  - master
  - visual
created: 2026-04-07
---

# 🎨 PAINEL DE PRODUÇÃO VISUAL

> *"Do vazio, toda forma nasce. Da vontade, toda arte se manifesta."*
> **Atualizado:** 07/04/2026 | **Versão:** 3.0

---

## 📊 RESUMO GERAL

```dataviewjs
const servos = dv.pages('"20_Areas/Desenhos"').where(p => p.tags && p.tags.includes("servo-necro"));
const total = servos.length;
const sincronizados = servos.filter(p => p.doc_status == "sincronizado").length;

dv.paragraph("**Servos:** " + sincronizados + "/" + total + " sincronizados com Docs");
```

---

## 🎮 PRODUÇÃO NECRO GAME

**Hub:** [[MOC Necro Game]]
**Docs Source:** `C:\Users\marcu\Documents\localhost\necro_game\necro\docs\`

```dataviewjs
const servos = dv.pages('"20_Areas/Desenhos"').where(p => p.tags && p.tags.includes("servo-necro"));
const total = servos.length;
const sincronizados = servos.filter(p => p.doc_status == "sincronizado").length;

dv.paragraph("**Total de Peças:** " + total);
dv.paragraph("**📁 Docs Sincronizados:** " + sincronizados + "/" + total);
```

### Pipeline Instagram

```dataviewjs
const servos = dv.pages('"20_Areas/Desenhos"').where(p => p.tags && p.tags.includes("servo-necro"));
const total = servos.length;
const spriteConfirmado = servos.filter(p => p.sprite_confirmado == true).length;
const fotoTirada = servos.filter(p => p.foto_tirada == true).length;
const legendado = servos.filter(p => p.legenda_status == "pronta").length;

dv.paragraph("**Pipeline 14 Servos:**");
dv.paragraph("🎮 Sprite: " + spriteConfirmado + "/" + total + " | 📸 Foto: " + fotoTirada + "/" + total + " | 📝 Legenda: " + legendado + "/" + total);
```

### Status por Categoria

| Categoria | Total | Status |
|:----------|:------|:-------|
| Servos | 14 | ✅ 100% implementados |
| Estruturas | 20 | ✅ 100% documentadas |
| Inimigos | 10 | ⚠️ 1/10 com sprite |
| Bosses | 3 | ⚠️ 2/3 com sprite |
| Armas | 5 | ⚠️ 2/5 com sprite |
| Art Cards | 14 | ✅ 100% implementados |

### Links de Auditoria

| Documento | Descrição |
|:----------|:----------|
| [[NECRO - AUDITORIA INIMIGOS]] | Checklist completo de inimigos |
| [[MOC Necro Sprites]] | Status dos servos |
| [[MOC Necro Game]] | Hub master completo |
| **Docs Source** | `C:\Users\marcu\Documents\localhost\necro_game\necro\docs\` |

---

## 💉 TATUAGENS

*Nenhum projeto de tattoo encontrado nos servos Necro.*

---

## 🎨 FLUSHES / PORTFÓLIO

*Nenhum flash/ilustração encontrado. Foco atual: Servos Necro.*

---

## 📅 HOJE: 07/04/2026

### Foco Principal
📸 **Fotografar Servos** - 14 servos com sprites prontos para postagem no Instagram

### ✅ Feito Hoje
- 14 notas de servos atualizadas com cross-reference para Docs do NECRO_GAME
- Pipeline Instagram adicionado (Sprite ✅ → Foto ⏳ → Legenda ⏳ → Post ⏳)
- MOC INDEX - PRODUÇÃO revisado
- Cross-reference Docs: `doc_path` e `doc_status: sincronizado` em cada servo

### 🔴 Prioridades Críticas
1. 📸 Fotografar os 14 desenhos dos servos
2. 📝 Escrever legendas para os servos (template: `99_Meta/Templates/template-post.md`)
3. ✅ Publicar no Instagram

### 🟡 Próximos Passos
1. Adicionar `foto_tirada: true` aos servos após fotografar
2. Escrever legendas com base no Lore dos arquivos Docs
3. Criar post no Instagram (usar lotes em `10_Projects/instagram/Lotes de Produção/`)

---

## 📎 Links Rápidos

| Área | Link |
|:-----|:-----|
| **📊 DASHBOARD** | [[MOC INDEX - PRODUÇÃO]] |
| Master Necro | [[MOC Necro Game]] |
| Sprites | [[MOC Necro Sprites]] |
| Inimigos | [[NECRO - AUDITORIA INIMIGOS]] |
| Estruturas | [[10_Projects/Necro - *]] |
| Tatuagens | [[MOC Tatuagens]] (criar) |
| Instagram | [[MOC Social Media]] |

---

> *"A vontade do arquiteto é absoluta."*
