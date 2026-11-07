/**
 * VOID_OS RenderSystem
 * Loop principal de renderização, projeção isométrica 2:1, Frustum Culling na Viewport,
 * Iluminação Noturna Dinâmica, Overlays de Upgrade e Retícula do Modo Cursor.
 */

import { FBXModelManager } from "./FBXModelManager.js";
import { InfluenceSphereSystem } from "./InfluenceSphereSystem.js";
import { ForegroundLayerSystem } from "./ForegroundLayerSystem.js";
import { screenToIso, gxToIso } from "./WorldSystem.js";

export const fauna = {
  x: 0,
  y: 0,
  angulo: 0,
  velocidade: 0.025,
  raioX: 320,
  raioY: 180,
  asaCiclo: 0
};

/**
 * Desenho prismático canônico 2.5D dos terrenos
 */
export function desenharTileTerrenoVetorial(context, x, y, tipo, tempo, animacoesAtivas = true, TILE_W = 64, TILE_H = 32) {
  if (tipo === "void") return; // O Vazio abissal não possui faces sólidas no canvas 2D
  context.save();
  context.translate(x, y);

  let corBase = "#27ae60";
  let corBorda = "#1e8449";
  let corEsq = "#225e26";
  let corDir = "#16421a";

  if (tipo === "grass") {
    corBase = "#2e7d32"; corBorda = "#1b5e20"; corEsq = "#225e26"; corDir = "#16421a";
  } else if (tipo === "dark_grass") {
    corBase = "#1b4d3e"; corBorda = "#12352b"; corEsq = "#13382d"; corDir = "#0b211a";
  } else if (tipo === "corrupted_soil") {
    corBase = "#261230"; corBorda = "#4a154b"; corEsq = "#1d0e25"; corDir = "#130818";
  } else if (tipo === "dirt") {
    corBase = "#795548"; corBorda = "#4e342e"; corEsq = "#5d4037"; corDir = "#3e2723";
  } else if (tipo === "sand") {
    corBase = "#d4ac0d"; corBorda = "#b7950b"; corEsq = "#b7950b"; corDir = "#8d7408";
  } else if (tipo === "snow") {
    corBase = "#eceff1"; corBorda = "#cfd8dc"; corEsq = "#cfd8dc"; corDir = "#90a4ae";
  } else if (tipo === "rock") {
    corBase = "#607d8b"; corBorda = "#455a64"; corEsq = "#455a64"; corDir = "#37474f";
  } else if (tipo === "cobblestone") {
    corBase = "#546e7a"; corBorda = "#37474f"; corEsq = "#37474f"; corDir = "#263238";
  } else if (tipo === "water_deep" || tipo === "water_shallow") {
    const ondula = Math.sin(tempo * 2 + x * 0.05 + y * 0.05) * 10;
    corBase = tipo === "water_deep" ? `rgb(20, 50, ${140 + ondula})` : `rgb(41, 128, ${185 + ondula})`;
    corBorda = "#1a5276";
    corEsq = tipo === "water_deep" ? "#0d284a" : "#1f618d";
    corDir = tipo === "water_deep" ? "#061528" : "#154360";
  }

  const H_PRISMA = 6;

  // 1. Face Lateral Esquerda 2.5D (South-West)
  context.beginPath();
  context.moveTo(-TILE_W / 2, TILE_H / 2);
  context.lineTo(0, TILE_H);
  context.lineTo(0, TILE_H + H_PRISMA);
  context.lineTo(-TILE_W / 2, TILE_H / 2 + H_PRISMA);
  context.closePath();
  context.fillStyle = corEsq;
  context.fill();
  context.strokeStyle = "rgba(0, 0, 0, 0.35)";
  context.lineWidth = 0.5;
  context.stroke();

  // 2. Face Lateral Direita 2.5D (South-East - Oclusão Profunda)
  context.beginPath();
  context.moveTo(0, TILE_H);
  context.lineTo(TILE_W / 2, TILE_H / 2);
  context.lineTo(TILE_W / 2, TILE_H / 2 + H_PRISMA);
  context.lineTo(0, TILE_H + H_PRISMA);
  context.closePath();
  context.fillStyle = corDir;
  context.fill();
  context.strokeStyle = "rgba(0, 0, 0, 0.5)";
  context.lineWidth = 0.5;
  context.stroke();

  // 3. Face Superior (Top Losango 2:1)
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(TILE_W / 2, TILE_H / 2);
  context.lineTo(0, TILE_H);
  context.lineTo(-TILE_W / 2, TILE_H / 2);
  context.closePath();
  context.fillStyle = corBase;
  context.fill();
  context.strokeStyle = corBorda;
  context.lineWidth = 1;
  context.stroke();

  // Detalhes Texturais de Cada Solo
  if (tipo === "cobblestone") {
    context.strokeStyle = "rgba(20, 25, 35, 0.55)";
    context.lineWidth = 0.8;
    context.beginPath();
    context.moveTo(-8, TILE_H / 2 - 2); context.lineTo(0, TILE_H / 2 + 2);
    context.moveTo(0, TILE_H / 2 + 2); context.lineTo(8, TILE_H / 2 - 2);
    context.moveTo(-2, 5); context.lineTo(-2, TILE_H - 5);
    context.stroke();
  } else if (tipo === "corrupted_soil") {
    context.strokeStyle = "rgba(192, 38, 211, 0.65)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(-10, TILE_H / 2);
    context.lineTo(0, TILE_H / 2 - 2);
    context.lineTo(8, TILE_H / 2 + 3);
    context.stroke();
  } else if (tipo === "grass" || tipo === "dark_grass") {
    context.fillStyle = "rgba(255, 255, 255, 0.12)";
    context.fillRect(-4, TILE_H / 2 - 3, 2, 3);
    context.fillRect(4, TILE_H / 2 - 1, 2, 2);
  } else if (tipo === "snow") {
    context.fillStyle = "rgba(255, 255, 255, 0.4)";
    context.fillRect(-3, TILE_H / 2 - 2, 2, 2);
  } else if (tipo === "dirt" || tipo === "sand") {
    context.fillStyle = "rgba(0, 0, 0, 0.15)";
    context.fillRect(-6, TILE_H / 2 - 1, 2, 2);
    context.fillRect(5, TILE_H / 2 + 1, 2, 2);
  }

  if ((tipo === "water_deep" || tipo === "water_shallow") && animacoesAtivas) {
    const brilho = Math.sin(tempo * 4 + x + y);
    if (brilho > 0.4) {
      context.fillStyle = "rgba(255, 255, 255, 0.45)";
      context.fillRect(-8, TILE_H / 2 - 2, 16, 2);
    }
  }

  context.restore();
}

/**
 * Desenho de terreno com verificação de Atlas Cache
 */
export function desenharTileTerreno(context, x, y, tipo, tempo, atlasCache = null, animacoesAtivas = true, TILE_W = 64, TILE_H = 32) {
  const cached = atlasCache && atlasCache.terrenos ? atlasCache.terrenos.get(tipo) : null;
  if (cached) {
    context.drawImage(cached, x - (TILE_W + 8) / 2, y - 2);
  } else {
    desenharTileTerrenoVetorial(context, x, y, tipo, tempo, animacoesAtivas, TILE_W, TILE_H);
  }
}

/**
 * Desenho vetorial dos 40 edifícios e props
 */
export function desenharObjetoVetorial(context, x, y, id, tempo, fase, animacoesAtivas = true, CATALOGO = null, TILE_H = 32) {
  context.save();
  context.translate(x, y + TILE_H / 2);

  if (CATALOGO && !CATALOGO[id]) {
    context.restore();
    return;
  }

  context.fillStyle = "rgba(0, 0, 0, 0.25)";
  context.beginPath();
  context.ellipse(0, 0, 18, 9, 0, 0, Math.PI * 2);
  context.fill();

  if (id === "shack") {
    context.fillStyle = "#5c4033";
    context.fillRect(-12, -20, 24, 20);
    context.fillStyle = "#78350f";
    context.beginPath();
    context.moveTo(0, -32); context.lineTo(15, -18); context.lineTo(-15, -18);
    context.closePath(); context.fill();
  } else if (id === "stockpile") {
    context.fillStyle = "#451a03";
    context.fillRect(-14, -18, 28, 18);
    context.fillStyle = "#92400e";
    context.fillRect(-10, -14, 20, 4);
  } else if (id === "granary") {
    context.fillStyle = "#a1887f";
    context.fillRect(-14, -20, 28, 20);
    context.fillStyle = "#fbc02d";
    context.beginPath();
    context.moveTo(0, -32); context.lineTo(16, -18); context.lineTo(-16, -18);
    context.closePath(); context.fill();
  } else if (id === "cottage") {
    context.fillStyle = "#8d6e63";
    context.fillRect(-12, -22, 24, 22);
    context.fillStyle = "#b71c1c";
    context.beginPath();
    context.moveTo(0, -36); context.lineTo(16, -20); context.lineTo(-16, -20);
    context.closePath(); context.fill();
    context.fillStyle = "#455a64"; context.fillRect(6, -34, 6, 12);
  } else if (id === "tower") {
    context.fillStyle = "#37474f"; context.fillRect(-10, -56, 20, 56);
    context.fillStyle = "#263238"; context.fillRect(-12, -66, 24, 10);
    context.clearRect(-4, -66, 8, 4);
  } else if (id === "butcher_table") {
    context.fillStyle = "#311018"; context.fillRect(-16, -26, 32, 26);
    context.fillStyle = "#7f1d1d";
    context.beginPath();
    context.moveTo(0, -42); context.lineTo(20, -24); context.lineTo(-20, -24);
    context.closePath(); context.fill();
    context.fillStyle = "#ef4444"; context.fillRect(-5, -10, 10, 8);
  } else if (id === "sawmill") {
    context.fillStyle = "#27272a"; context.fillRect(-16, -28, 32, 28);
    context.fillStyle = "#c2410c";
    context.beginPath();
    context.moveTo(0, -44); context.lineTo(18, -26); context.lineTo(-18, -26);
    context.closePath(); context.fill();
  } else if (id === "blacksmith") {
    context.fillStyle = "#424242"; context.fillRect(-14, -24, 28, 24);
    context.fillStyle = "#ff6f00"; context.fillRect(-6, -12, 12, 10);
    const brasa = Math.sin(tempo * 6) * 4;
    context.fillStyle = "#ffe082"; context.fillRect(-3, -9, 6 + brasa, 6);
    context.fillStyle = "#263238";
    context.beginPath();
    context.moveTo(0, -38); context.lineTo(18, -22); context.lineTo(-18, -22);
    context.closePath(); context.fill();
  } else if (id === "windmill") {
    context.fillStyle = "#cfd8dc";
    context.beginPath();
    context.moveTo(-10, 0); context.lineTo(-6, -40); context.lineTo(6, -40); context.lineTo(10, 0);
    context.closePath(); context.fill();
    context.fillStyle = "#37474f";
    context.beginPath();
    context.moveTo(0, -52); context.lineTo(9, -40); context.lineTo(-9, -40);
    context.closePath(); context.fill();
    context.save();
    context.translate(0, -38);
    const anguloMoinho = animacoesAtivas ? (tempo * 2 + fase) : fase;
    context.rotate(anguloMoinho);
    context.strokeStyle = "#fff"; context.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      context.rotate(Math.PI / 2);
      context.beginPath(); context.moveTo(0, 0); context.lineTo(0, 22); context.stroke();
      context.fillStyle = "rgba(238, 238, 238, 0.85)"; context.fillRect(1, 4, 6, 16);
    }
    context.restore();
  } else if (id === "nexus") {
    context.fillStyle = "#455a64"; context.fillRect(-20, -48, 40, 48);
    context.fillStyle = "#263238";
    context.beginPath();
    context.moveTo(0, -78); context.lineTo(12, -48); context.lineTo(-12, -48);
    context.closePath(); context.fill();
    context.fillStyle = "#ffd54f";
    context.beginPath(); context.arc(0, -32, 7, 0, Math.PI * 2); context.fill();
  } else if (id === "temple") {
    context.fillStyle = "#2e1065"; context.fillRect(-18, -36, 36, 36);
    context.fillStyle = "#6b21a8";
    context.beginPath();
    context.moveTo(0, -58); context.lineTo(20, -34); context.lineTo(-20, -34);
    context.closePath(); context.fill();
    context.fillStyle = "#c084fc";
    context.beginPath(); context.arc(0, -22, 6, 0, Math.PI * 2); context.fill();
  } else if (id === "worship_totem") {
    context.fillStyle = "#1e293b"; context.fillRect(-4, -22, 8, 22);
    const pulso = animacoesAtivas ? Math.sin(tempo * 4) * 2 : 0;
    context.fillStyle = "#22d3ee";
    context.beginPath(); context.arc(0, -22 + pulso, 4, 0, Math.PI * 2); context.fill();
  } else if (id === "blood_altar") {
    context.fillStyle = "#450a0a";
    context.beginPath(); context.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = "#dc2626";
    context.beginPath(); context.ellipse(0, -2, 11, 5, 0, 0, Math.PI * 2); context.fill();
  } else if (id === "soul_well") {
    context.fillStyle = "#334155";
    context.beginPath(); context.ellipse(0, 0, 15, 8, 0, 0, Math.PI * 2); context.fill();
    const pulso = animacoesAtivas ? Math.sin(tempo * 5 + fase) * 2 : 0;
    context.fillStyle = "#22d3ee";
    context.beginPath(); context.ellipse(0, -2, 10 + pulso, 5, 0, 0, Math.PI * 2); context.fill();
  } else if (id === "crypt") {
    context.fillStyle = "#1c1917"; context.fillRect(-16, -26, 32, 26);
    context.fillStyle = "#44403c";
    context.beginPath(); context.moveTo(0, -40); context.lineTo(18, -24); context.lineTo(-18, -24);
    context.closePath(); context.fill();
    context.fillStyle = "#4ade80"; context.fillRect(-3, -12, 6, 12);
  } else if (id === "void_obelisk") {
    context.fillStyle = "#1e1b2e"; context.fillRect(-12, -16, 24, 16);
    context.fillStyle = "#3b0764";
    context.beginPath();
    context.moveTo(-8, -16); context.lineTo(-4, -56); context.lineTo(4, -56); context.lineTo(8, -16);
    context.closePath(); context.fill();
    const flutua = animacoesAtivas ? Math.sin(tempo * 4 + fase) * 4 : 0;
    context.fillStyle = "#e879f9";
    context.beginPath();
    context.moveTo(0, -72 + flutua); context.lineTo(7, -62 + flutua); context.lineTo(0, -52 + flutua); context.lineTo(-7, -62 + flutua);
    context.closePath(); context.fill();
  } else if (id === "void_gate") {
    context.fillStyle = "#3b0764"; context.fillRect(-14, -34, 28, 34);
    const halo = animacoesAtivas ? Math.sin(tempo * 6) * 2 : 0;
    context.fillStyle = "#a855f7";
    context.beginPath(); context.arc(0, -18, 9 + halo, 0, Math.PI * 2); context.fill();
  } else if (id === "bone_wall") {
    context.fillStyle = "#d6d3d1"; context.fillRect(-16, -16, 32, 16);
    context.fillStyle = "#78716c";
    for (let b = -12; b <= 12; b += 6) context.fillRect(b, -22, 3, 22);
  } else if (id === "gate") {
    context.fillStyle = "#37474f"; context.fillRect(-16, -26, 32, 26);
    context.fillStyle = "#101010"; context.fillRect(-8, -18, 16, 18);
    context.fillStyle = "#cfd8dc";
    for (let g = -6; g <= 6; g += 3) context.fillRect(g, -18, 1, 18);
  } else if (id === "wood_bridge") {
    context.fillStyle = "#6d4c41"; context.fillRect(-16, -8, 32, 8);
    context.fillStyle = "#8d6e63"; context.fillRect(-16, -10, 32, 2);
  } else if (id === "pine") {
    context.fillStyle = "#3e2723"; context.fillRect(-2, -10, 4, 10);
    context.fillStyle = "#1b5e20";
    for (let i = 0; i < 3; i++) {
      context.beginPath();
      context.moveTo(0, -40 + i * 10); context.lineTo(10 - i * 2, -24 + i * 10); context.lineTo(-10 + i * 2, -24 + i * 10);
      context.closePath(); context.fill();
    }
  } else if (id === "oak") {
    context.fillStyle = "#4e342e"; context.fillRect(-3, -12, 6, 12);
    context.fillStyle = "#2e7d32";
    context.beginPath(); context.arc(0, -26, 14, 0, Math.PI * 2); context.fill();
  } else if (id === "stump") {
    // Cepo / Toco de árvore cortada (Último estágio da madeira)
    context.fillStyle = "#3e2723";
    context.fillRect(-5, -6, 10, 6);
    context.fillStyle = "#8d6e63";
    context.beginPath();
    context.ellipse(0, -6, 5, 2.5, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#4e342e";
    context.lineWidth = 1;
    context.beginPath();
    context.ellipse(0, -6, 2.5, 1.2, 0, 0, Math.PI * 2);
    context.stroke();
  } else if (id === "fountain") {
    context.fillStyle = "#b0bec5";
    context.beginPath(); context.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = "#78909c"; context.fillRect(-3, -16, 6, 16);
    context.fillStyle = "#90a4ae";
    context.beginPath(); context.ellipse(0, -16, 8, 4, 0, 0, Math.PI * 2); context.fill();
    if (animacoesAtivas) {
      const gota = Math.sin(tempo * 8) * 3;
      context.fillStyle = "#29b6f6"; context.fillRect(-1, -22 + gota, 2, 6);
    }
  } else if (id === "lantern") {
    context.fillStyle = "#212121"; context.fillRect(-1, -20, 2, 20);
    context.fillStyle = "#ffb300";
    context.beginPath(); context.arc(0, -21, 3, 0, Math.PI * 2); context.fill();
  } else if (id === "crates") {
    context.fillStyle = "#8d6e63"; context.fillRect(-8, -10, 8, 10);
    context.fillStyle = "#6d4c41"; context.fillRect(1, -12, 9, 12);
  } else if (id === "graveyard") {
    context.fillStyle = "#78909c";
    context.fillRect(-8, -12, 4, 12); context.fillRect(-10, -9, 8, 3);
    context.fillRect(3, -14, 5, 14); context.fillRect(1, -11, 9, 3);
  } else if (id === "flowers") {
    context.fillStyle = "#e91e63"; context.fillRect(-6, -4, 3, 3);
    context.fillStyle = "#ffeb3b"; context.fillRect(2, -6, 3, 3);
  } else if (id === "rocks_deco") {
    context.fillStyle = "#546e7a";
    context.beginPath(); context.arc(-4, -4, 6, 0, Math.PI * 2); context.arc(4, -3, 5, 0, Math.PI * 2); context.fill();

  // --- NOVAS LINHAGENS EVOLUTIVAS FBX (Substituição Progressiva) ---
  } else if (id === "infra_cela_habitacao_tipo1_era1_nv1") {
    context.fillStyle = "#4e342e"; context.fillRect(-11, -18, 22, 18);
    context.fillStyle = "#6d4c41";
    context.beginPath(); context.moveTo(0, -30); context.lineTo(13, -16); context.lineTo(-13, -16); context.closePath(); context.fill();
    context.fillStyle = "#1c1917"; context.fillRect(-3, -10, 6, 10);
  } else if (id === "infra_cela_habitacao_tipo1_era1_nv2") {
    context.fillStyle = "#5d4037"; context.fillRect(-13, -22, 26, 22);
    context.fillStyle = "#8d6e63";
    context.beginPath(); context.moveTo(0, -34); context.lineTo(16, -20); context.lineTo(-16, -20); context.closePath(); context.fill();
    context.fillStyle = "#3e2723"; context.fillRect(7, -32, 4, 12);
    context.fillStyle = "#1c1917"; context.fillRect(-4, -12, 8, 12);
    context.fillStyle = "#f59e0b"; context.fillRect(-10, -18, 4, 5);
  } else if (id === "infra_mansao_abissal_tipo1_era2_nv1") {
    context.fillStyle = "#1e1e24"; context.fillRect(-16, -28, 32, 28);
    context.fillStyle = "#3b1e54";
    context.beginPath(); context.moveTo(0, -44); context.lineTo(18, -26); context.lineTo(-18, -26); context.closePath(); context.fill();
    context.fillStyle = "#27104e"; context.fillRect(-14, -36, 6, 10); context.fillRect(8, -36, 6, 10);
    context.fillStyle = "#c084fc"; context.fillRect(-5, -22, 10, 6);
    context.fillStyle = "#0c0d13"; context.fillRect(-5, -14, 10, 14);
  } else if (id === "militar_caserna_legiao_era1_nv1") {
    context.fillStyle = "#374151"; context.fillRect(-14, -20, 28, 20);
    context.fillStyle = "#4b5563";
    context.beginPath(); context.moveTo(0, -32); context.lineTo(16, -18); context.lineTo(-16, -18); context.closePath(); context.fill();
    context.fillStyle = "#dc2626"; context.fillRect(-10, -16, 4, 8);
    context.fillStyle = "#111827"; context.fillRect(-4, -12, 8, 12);
  } else if (id === "militar_caserna_legiao_era1_nv2") {
    context.fillStyle = "#1f2937"; context.fillRect(-16, -24, 32, 24);
    context.fillStyle = "#374151"; context.fillRect(-18, -30, 36, 8);
    context.fillStyle = "#dc2626"; context.fillRect(-12, -20, 5, 10); context.fillRect(7, -20, 5, 10);
    context.fillStyle = "#030712"; context.fillRect(-5, -14, 10, 14);
  } else if (id === "militar_guarnicao_abissal_era2_nv1") {
    context.fillStyle = "#111827"; context.fillRect(-18, -30, 36, 30);
    context.fillStyle = "#1f2937"; context.fillRect(-20, -36, 40, 8);
    context.fillStyle = "#991b1b";
    context.beginPath(); context.moveTo(0, -48); context.lineTo(12, -34); context.lineTo(-12, -34); context.closePath(); context.fill();
    context.fillStyle = "#f43f5e";
    const pulsoG = Math.sin(tempo * 6) * 2;
    context.fillRect(-2, -26 + pulsoG, 4, 4);
    context.fillStyle = "#000000"; context.fillRect(-6, -16, 12, 16);
  } else if (id === "militar_bastilha_flecheiros_era1_nv1") {
    context.fillStyle = "#422006"; context.fillRect(-10, -22, 20, 22);
    context.fillStyle = "#713f12"; context.fillRect(-12, -28, 24, 6);
    context.fillStyle = "#000"; context.fillRect(-3, -22, 6, 6);
  } else if (id === "militar_bastilha_flecheiros_era1_nv2") {
    context.fillStyle = "#292524"; context.fillRect(-12, -26, 24, 26);
    context.fillStyle = "#44403c"; context.fillRect(-14, -32, 28, 8);
    context.fillStyle = "#ef4444"; context.fillRect(-4, -20, 8, 4);
  } else if (id === "militar_baluarte_espectral_era2_nv1") {
    context.fillStyle = "#0f172a"; context.fillRect(-14, -34, 28, 34);
    context.fillStyle = "#1e293b"; context.fillRect(-16, -42, 32, 10);
    context.fillStyle = "#38bdf8";
    const glowB = Math.sin(tempo * 5) * 1.5;
    context.beginPath(); context.arc(0, -34 + glowB, 3.5, 0, Math.PI * 2); context.fill();
  } else if (id === "poi_torre_vigia_obsidiana_era1_nv1") {
    context.fillStyle = "#5c4033"; context.fillRect(-6, -34, 12, 34);
    context.fillStyle = "#78350f"; context.fillRect(-10, -42, 20, 8);
  } else if (id === "poi_torre_vigia_obsidiana_era1_nv2") {
    context.fillStyle = "#18181b"; context.fillRect(-8, -44, 16, 44);
    context.fillStyle = "#27272a"; context.fillRect(-12, -54, 24, 10);
    context.fillStyle = "#f59e0b";
    context.beginPath(); context.arc(0, -48, 3.5, 0, Math.PI * 2); context.fill();
  } else if (id === "poi_torre_vigilante_espectro_era2_nv1") {
    context.fillStyle = "#09090b"; context.fillRect(-9, -56, 18, 56);
    context.fillStyle = "#18181b"; context.fillRect(-13, -68, 26, 12);
    context.fillStyle = "#a855f7";
    const floatEye = Math.sin(tempo * 4) * 2;
    context.beginPath(); context.arc(0, -60 + floatEye, 4.5, 0, Math.PI * 2); context.fill();
  } else if (id === "poi_nucleo_senhorial_era1_nv1") {
    context.fillStyle = "#4a2810"; context.fillRect(-16, -26, 32, 26);
    context.fillStyle = "#78350f";
    context.beginPath(); context.moveTo(0, -42); context.lineTo(19, -24); context.lineTo(-19, -24); context.closePath(); context.fill();
    context.fillStyle = "#ea580c";
    context.beginPath(); context.arc(0, -10, 4, 0, Math.PI * 2); context.fill();
  } else if (id === "poi_nucleo_senhorial_era1_nv2") {
    context.fillStyle = "#262626"; context.fillRect(-18, -34, 36, 34);
    context.fillStyle = "#404040";
    context.beginPath(); context.moveTo(0, -50); context.lineTo(21, -32); context.lineTo(-21, -32); context.closePath(); context.fill();
    context.fillStyle = "#f59e0b"; context.fillRect(-4, -46, 8, 8);
    context.fillStyle = "#171717"; context.fillRect(-6, -18, 12, 18);
  } else if (id === "poi_trono_cidadela_abissal_era2_nv1") {
    context.fillStyle = "#0c0d13"; context.fillRect(-22, -48, 44, 48);
    context.fillStyle = "#1c1917"; context.fillRect(-24, -58, 48, 12);
    context.fillStyle = "#7c2d12";
    context.beginPath(); context.moveTo(0, -74); context.lineTo(16, -56); context.lineTo(-16, -56); context.closePath(); context.fill();
    context.fillStyle = "#c9a227"; context.fillRect(-18, -52, 4, 18); context.fillRect(14, -52, 4, 18);
    context.fillStyle = "#f59e0b";
    const pulsT = Math.sin(tempo * 5) * 3;
    context.beginPath(); context.arc(0, -66 + pulsT, 4, 0, Math.PI * 2); context.fill();
  } else if (id === "infra_camara_despojos_era1_nv1") {
    context.fillStyle = "#3e2723"; context.fillRect(-12, -18, 24, 18);
    context.fillStyle = "#5d4037"; context.fillRect(-14, -24, 28, 6);
  } else if (id === "infra_camara_despojos_era1_nv2") {
    context.fillStyle = "#27272a"; context.fillRect(-15, -24, 30, 24);
    context.fillStyle = "#3f3f46"; context.fillRect(-17, -30, 34, 8);
    context.fillStyle = "#d97706"; context.fillRect(-6, -16, 12, 4);
  } else if (id === "infra_camara_relicario_era2_nv1") {
    context.fillStyle = "#09090b"; context.fillRect(-18, -32, 36, 32);
    context.fillStyle = "#1e1b4b"; context.fillRect(-20, -40, 40, 10);
    context.fillStyle = "#c084fc"; context.fillRect(-5, -24, 10, 6);
  } else if (id === "magia_santuario_devocao_era1_nv1") {
    context.fillStyle = "#334155"; context.fillRect(-12, -26, 24, 26);
    context.fillStyle = "#475569";
    context.beginPath(); context.moveTo(0, -40); context.lineTo(14, -24); context.lineTo(-14, -24); context.closePath(); context.fill();
    context.fillStyle = "#9333ea"; context.fillRect(-1, -36, 2, 8); context.fillRect(-4, -33, 8, 2);
  } else if (id === "magia_santuario_devocao_era1_nv2") {
    context.fillStyle = "#1e293b"; context.fillRect(-15, -36, 30, 36);
    context.fillStyle = "#334155";
    context.beginPath(); context.moveTo(0, -52); context.lineTo(18, -34); context.lineTo(-18, -34); context.closePath(); context.fill();
    context.fillStyle = "#a855f7";
    context.beginPath(); context.arc(0, -42, 3.5, 0, Math.PI * 2); context.fill();
  } else if (id === "magia_templo_primordial_era2_nv1") {
    context.fillStyle = "#0f172a"; context.fillRect(-18, -46, 36, 46);
    context.fillStyle = "#1e1b4b";
    context.beginPath(); context.moveTo(0, -66); context.lineTo(20, -44); context.lineTo(-20, -44); context.closePath(); context.fill();
    context.fillStyle = "#c084fc";
    const pulseT = Math.sin(tempo * 6) * 2;
    context.beginPath(); context.arc(0, -54 + pulseT, 4.5, 0, Math.PI * 2); context.fill();
  } else if (id === "infra_granja_visceral_era1_nv1_trigo") {
    context.fillStyle = "#451a03"; context.fillRect(-11, -16, 22, 16);
    context.fillStyle = "#78350f";
    context.beginPath(); context.moveTo(0, -26); context.lineTo(13, -14); context.lineTo(-13, -14); context.closePath(); context.fill();
    context.fillStyle = "#eab308";
    context.fillRect(-8, -4, 3, 6); context.fillRect(-2, -6, 3, 8); context.fillRect(4, -4, 3, 6);
  } else if (id === "infra_granja_visceral_era1_nv2_trigo") {
    context.fillStyle = "#3f2008"; context.fillRect(-14, -22, 28, 22);
    context.fillStyle = "#713f12";
    context.beginPath(); context.moveTo(0, -34); context.lineTo(16, -20); context.lineTo(-16, -20); context.closePath(); context.fill();
    context.fillStyle = "#facc15";
    context.fillRect(-12, -6, 4, 8); context.fillRect(-5, -8, 4, 10); context.fillRect(2, -6, 4, 8); context.fillRect(9, -7, 4, 9);
  } else if (id === "infra_herdade_abissal_era2_nv1_trigo") {
    context.fillStyle = "#1e1e24"; context.fillRect(-18, -28, 36, 28);
    context.fillStyle = "#36200d";
    context.beginPath(); context.moveTo(0, -42); context.lineTo(20, -26); context.lineTo(-20, -26); context.closePath(); context.fill();
    context.fillStyle = "#f59e0b";
    context.fillRect(-14, -8, 5, 10); context.fillRect(-6, -10, 5, 12); context.fillRect(2, -8, 5, 10); context.fillRect(10, -9, 5, 11);
  } else if (id === "poi_nexus_primordial_era2_nv1") {
    context.fillStyle = "#18181b";
    context.beginPath(); context.moveTo(0, -10); context.lineTo(22, 0); context.lineTo(0, 10); context.lineTo(-22, 0); context.closePath(); context.fill();
    context.fillStyle = "#27272a";
    context.fillRect(-18, -36, 6, 36); context.fillRect(12, -36, 6, 36); context.fillRect(-3, -48, 6, 48);
    context.fillStyle = "#c084fc";
    const floatN = Math.sin(tempo * 4) * 3;
    context.beginPath(); context.moveTo(0, -62 + floatN); context.lineTo(7, -48 + floatN); context.lineTo(0, -34 + floatN); context.lineTo(-7, -48 + floatN); context.closePath(); context.fill();
  } else if (id === "poi_maravilha_ancestral_era1_nv1") {
    context.fillStyle = "#262626"; context.fillRect(-18, -8, 36, 8);
    context.fillStyle = "#404040";
    context.fillRect(-15, -40, 5, 32); context.fillRect(-5, -40, 5, 32); context.fillRect(5, -40, 5, 32); context.fillRect(15, -40, 5, 32);
    context.fillRect(-18, -46, 41, 6);
    context.fillStyle = "#f59e0b";
    context.beginPath(); context.arc(3, -24, 3, 0, Math.PI * 2); context.fill();
  } else if (id === "poi_mina_extracao_carvao_e_ossos") {
    context.fillStyle = "#262626";
    context.beginPath(); context.moveTo(0, -26); context.lineTo(16, 0); context.lineTo(-16, 0); context.closePath(); context.fill();
    context.fillStyle = "#000000"; context.fillRect(-6, -14, 12, 14);
    context.fillStyle = "#78350f"; context.fillRect(-8, -16, 16, 3);
  } else if (id === "recurso_jazida_ouro_almas_1") {
    context.fillStyle = "#3f3f46";
    context.beginPath(); context.arc(0, -4, 8, 0, Math.PI * 2); context.fill();
    context.fillStyle = "#eab308";
    context.fillRect(-4, -8, 3, 3); context.fillRect(2, -4, 4, 4); context.fillRect(-2, -2, 3, 3);
  } else if (id === "prop_barril_visceral") {
    context.fillStyle = "#5c4033";
    context.beginPath(); context.ellipse(0, -6, 7, 9, 0, 0, Math.PI * 2); context.fill();
    context.strokeStyle = "#1c1917"; context.lineWidth = 1.2;
    context.beginPath(); context.moveTo(-6, -8); context.lineTo(6, -8); context.moveTo(-6, -4); context.lineTo(6, -4); context.stroke();
  } else if (id === "prop_caixote_despojos") {
    context.fillStyle = "#6d4c41"; context.fillRect(-6, -10, 12, 10);
    context.strokeStyle = "#3e2723"; context.lineWidth = 1;
    context.strokeRect(-6, -10, 12, 10);
  } else if (id === "prop_pilha_toras_negras") {
    context.fillStyle = "#27272a";
    context.beginPath(); context.ellipse(-3, -3, 6, 3, 0, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.ellipse(3, -3, 6, 3, 0, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.ellipse(0, -7, 6, 3, 0, 0, Math.PI * 2); context.fill();

  // --- RENDERIZADOR PARAMÉTRICO DE ALTA FIDELIDADE PARA O ACERVO DE 128 FBX ---
  } else if (id.startsWith("militar_")) {
    const isBaluarte = id.includes("baluarte") || id.includes("guarnicao") || id.includes("torreao");
    const h = isBaluarte ? 42 : 30;
    context.fillStyle = "#1e293b"; context.fillRect(-14, -h, 28, h);
    context.fillStyle = "#334155"; context.fillRect(-16, -h - 6, 32, 6);
    context.fillStyle = "#dc2626"; context.fillRect(-10, -h + 8, 4, 10);
    context.fillStyle = "#0f172a"; context.fillRect(-5, -14, 10, 14);
  } else if (id.startsWith("infra_cela_") || id.startsWith("infra_mansao_") || id.startsWith("infra_morada_")) {
    const isMansao = id.includes("mansao");
    const h = isMansao ? 40 : 26;
    context.fillStyle = isMansao ? "#18181b" : "#44403c"; context.fillRect(-13, -h, 26, h);
    context.fillStyle = isMansao ? "#3b0764" : "#78350f";
    context.beginPath(); context.moveTo(0, -h - 14); context.lineTo(16, -h); context.lineTo(-16, -h); context.closePath(); context.fill();
    context.fillStyle = "#f59e0b"; context.fillRect(-8, -h + 6, 4, 5);
  } else if (id.startsWith("infra_granja_") || id.startsWith("infra_herdade_") || id.startsWith("infra_campo_")) {
    context.fillStyle = "#3f2008"; context.fillRect(-12, -20, 24, 20);
    context.fillStyle = "#713f12";
    context.beginPath(); context.moveTo(0, -32); context.lineTo(14, -18); context.lineTo(-14, -18); context.closePath(); context.fill();
    context.fillStyle = "#eab308";
    context.fillRect(-8, -6, 3, 8); context.fillRect(-2, -8, 3, 10); context.fillRect(4, -6, 3, 8);
  } else if (id.startsWith("comercio_porto_") || id.startsWith("comercio_ancoradouro_")) {
    context.fillStyle = "#451a03"; context.fillRect(-16, -10, 32, 10);
    context.fillStyle = "#78350f"; context.fillRect(-14, -18, 28, 8);
    context.fillStyle = "#0284c7"; context.fillRect(-10, -4, 20, 2);
  } else if (id.startsWith("comercio_bazar_") || id.startsWith("comercio_entreposto_")) {
    context.fillStyle = "#5c4033"; context.fillRect(-14, -16, 28, 16);
    context.fillStyle = "#dc2626"; context.fillRect(-16, -26, 32, 10);
    context.fillStyle = "#f59e0b"; context.fillRect(-12, -24, 6, 6); context.fillRect(6, -24, 6, 6);
  } else if (id.startsWith("magia_")) {
    context.fillStyle = "#1e1b4b"; context.fillRect(-14, -36, 28, 36);
    context.fillStyle = "#312e81";
    context.beginPath(); context.moveTo(0, -52); context.lineTo(16, -34); context.lineTo(-16, -34); context.closePath(); context.fill();
    context.fillStyle = "#c084fc";
    const pulsM = Math.sin(tempo * 5) * 2;
    context.beginPath(); context.arc(0, -42 + pulsM, 4, 0, Math.PI * 2); context.fill();
  } else if (id.startsWith("poi_montanha_") || id.startsWith("poi_cordilheira_")) {
    context.fillStyle = "#334155";
    context.beginPath(); context.moveTo(0, -50); context.lineTo(24, 0); context.lineTo(-24, 0); context.closePath(); context.fill();
    context.fillStyle = "#475569";
    context.beginPath(); context.moveTo(-6, -50); context.lineTo(0, -50); context.lineTo(10, 0); context.lineTo(-12, 0); context.closePath(); context.fill();
    context.fillStyle = "#f8fafc";
    context.beginPath(); context.moveTo(0, -50); context.lineTo(6, -38); context.lineTo(-6, -38); context.closePath(); context.fill();
  } else if (id.startsWith("poi_nexus_") || id.startsWith("poi_maravilha_") || id.startsWith("poi_circulo_")) {
    context.fillStyle = "#18181b"; context.fillRect(-18, -12, 36, 12);
    context.fillStyle = "#27272a"; context.fillRect(-15, -42, 6, 30); context.fillRect(9, -42, 6, 30);
    context.fillStyle = "#c084fc";
    const floatOrb = Math.sin(tempo * 4) * 3;
    context.beginPath(); context.arc(0, -48 + floatOrb, 6, 0, Math.PI * 2); context.fill();
  } else if (id.startsWith("recurso_")) {
    context.fillStyle = "#475569";
    context.beginPath(); context.arc(0, -6, 10, 0, Math.PI * 2); context.fill();
    context.fillStyle = id.includes("ouro") ? "#facc15" : "#94a3b8";
    context.fillRect(-4, -10, 4, 4); context.fillRect(2, -6, 5, 5); context.fillRect(-2, -3, 4, 4);
  } else if (id.startsWith("flora_")) {
    context.fillStyle = "#27272a"; context.fillRect(-3, -14, 6, 14);
    context.fillStyle = "#064e3b";
    context.beginPath(); context.moveTo(0, -36); context.lineTo(12, -12); context.lineTo(-12, -12); context.closePath(); context.fill();
  } else if (id.startsWith("prop_")) {
    context.fillStyle = "#78350f"; context.fillRect(-8, -12, 16, 12);
    context.strokeStyle = "#451a03"; context.lineWidth = 1; context.strokeRect(-8, -12, 16, 12);
  }

  context.restore();
}

/**
 * Renderização das Carapaças de Ossos e Brasas Rúnicas dos Níveis 2 e 3
 */
export function desenharOverlayUpgrade(context, x, y, nivel, tempo, TILE_H = 32) {
  if (!nivel || nivel <= 1) return;
  context.save();
  context.translate(x, y + TILE_H / 2);

  // Nível 2: Brasas incandescentes na base e cantoneiras carmesim
  if (nivel >= 2) {
    const pulse = 0.5 + Math.sin(tempo * 4.5) * 0.35;
    context.strokeStyle = `rgba(220, 38, 38, ${pulse})`;
    context.lineWidth = 1.8;
    context.beginPath();
    context.moveTo(-14, -8); context.lineTo(0, -1); context.lineTo(14, -8);
    context.stroke();

    context.fillStyle = `rgba(245, 158, 11, ${pulse})`;
    context.fillRect(-13, -15, 2.5, 5);
    context.fillRect(11, -15, 2.5, 5);
  }

  // Nível 3: Carapaça de ossos pontiagudos e orbe de essência púrpura flutuante
  if (nivel >= 3) {
    const floatY = Math.sin(tempo * 3.2) * 2.2;
    context.fillStyle = "#e2e8f0"; // Ossos ancestrais
    context.beginPath();
    context.moveTo(-8, -28); context.lineTo(-13, -42 + floatY); context.lineTo(-4, -30);
    context.moveTo(8, -28); context.lineTo(13, -42 + floatY); context.lineTo(4, -30);
    context.fill();

    // Orbe mística de essência pura no zênite da estrutura
    const glow = 0.65 + Math.sin(tempo * 5.0) * 0.35;
    context.shadowColor = "#c084fc";
    context.shadowBlur = 8;
    context.fillStyle = `rgba(192, 132, 252, ${glow})`;
    context.beginPath();
    context.arc(0, -40 + floatY, 3.5, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

/**
 * Desenho de objeto com suporte a Modelos FBX 3D Reais, Atlas Cache e modo Raio-X
 */
export function desenharObjetoPixelArt(context, x, y, id, tempo, fase, nivel = 1, modoRaioX = false, atlasCache = null, animacoesAtivas = true, CATALOGO = null, TILE_H = 32, gx = null, gy = null) {
  let alphaAplicado = false;
  if (modoRaioX) {
    context.save();
    context.globalAlpha = 0.28;
    alphaAplicado = true;
  } else if (ForegroundLayerSystem && ForegroundLayerSystem.isOccludingTile(id)) {
    const gridPos = (gx !== null && gy !== null) ? { x: gx, y: gy } : screenToIso(x, y);
    const occAlpha = ForegroundLayerSystem.getTileOcclusionAlpha(gridPos.x, gridPos.y, id);
    if (occAlpha < 1.0) {
      context.save();
      context.globalAlpha = occAlpha;
      alphaAplicado = true;
    }
  }

  // 1. Prioridade Soberana: Render 3D Real do Modelo FBX (Three.js WebGL Offscreen)
  const fbxSprite = FBXModelManager.getSprite(id);
  if (fbxSprite && fbxSprite.spriteCanvas) {
    context.drawImage(
      fbxSprite.spriteCanvas,
      x - fbxSprite.anchorX,
      y + TILE_H / 2 - fbxSprite.anchorY,
      fbxSprite.width,
      fbxSprite.height
    );
  } else {
    // 2. Fallback Progressivo de Atlas ou Silhueta Vetorial enquanto o FBX é carregado em background
    const cached = atlasCache && atlasCache.objetos ? atlasCache.objetos.get(id) : null;
    if (cached) {
      context.drawImage(cached, x - 40, y + TILE_H / 2 - 92);
    } else {
      desenharObjetoVetorial(context, x, y, id, tempo, fase, animacoesAtivas, CATALOGO, TILE_H);
    }
  }

  if (nivel > 1) {
    desenharOverlayUpgrade(context, x, y, nivel, tempo, TILE_H);
  }
  if (alphaAplicado) {
    context.restore();
  }
}

/**
 * Falésias abissais no limite do mapa
 */
export function desenharBordaAbismo(context, x, y, px, py, gridSize = 24, TILE_W = 64, TILE_H = 32) {
  const H_BASE = 6;
  const H_ABISMO = 28;

  if (y === gridSize - 1) {
    context.save();
    context.translate(px, py);
    context.beginPath();
    context.moveTo(-TILE_W / 2, TILE_H / 2 + H_BASE);
    context.lineTo(0, TILE_H + H_BASE);
    context.lineTo(0, TILE_H + H_BASE + H_ABISMO);
    context.lineTo(-TILE_W / 2, TILE_H / 2 + H_BASE + H_ABISMO);
    context.closePath();
    const gradEsq = context.createLinearGradient(0, TILE_H, 0, TILE_H + H_ABISMO);
    gradEsq.addColorStop(0, "#1c202e");
    gradEsq.addColorStop(0.5, "#0f111a");
    gradEsq.addColorStop(1, "rgba(5, 5, 8, 0.95)");
    context.fillStyle = gradEsq;
    context.fill();
    context.strokeStyle = "rgba(0, 0, 0, 0.6)";
    context.lineWidth = 0.5;
    context.stroke();
    context.strokeStyle = "rgba(40, 48, 68, 0.35)";
    context.beginPath();
    context.moveTo(-TILE_W / 2 + 6, TILE_H / 2 + H_BASE + 8);
    context.lineTo(-4, TILE_H + H_BASE + 8);
    context.stroke();
    context.restore();
  }

  if (x === gridSize - 1) {
    context.save();
    context.translate(px, py);
    context.beginPath();
    context.moveTo(0, TILE_H + H_BASE);
    context.lineTo(TILE_W / 2, TILE_H / 2 + H_BASE);
    context.lineTo(TILE_W / 2, TILE_H / 2 + H_BASE + H_ABISMO);
    context.lineTo(0, TILE_H + H_BASE + H_ABISMO);
    context.closePath();
    const gradDir = context.createLinearGradient(0, TILE_H, 0, TILE_H + H_ABISMO);
    gradDir.addColorStop(0, "#121520");
    gradDir.addColorStop(0.5, "#0a0c14");
    gradDir.addColorStop(1, "rgba(5, 5, 8, 0.95)");
    context.fillStyle = gradDir;
    context.fill();
    context.strokeStyle = "rgba(0, 0, 0, 0.7)";
    context.lineWidth = 0.5;
    context.stroke();
    context.strokeStyle = "rgba(30, 36, 52, 0.35)";
    context.beginPath();
    context.moveTo(4, TILE_H + H_BASE + 10);
    context.lineTo(TILE_W / 2 - 6, TILE_H / 2 + H_BASE + 10);
    context.stroke();
    context.restore();
  }
}

/**
 * Retícula rúnica e cantoneiras místicas do Modo Cursor
 */
export function desenharReticulaCursor(ctx, gx, gy, tempo, isoX, isoY, TILE_W = 64, TILE_H = 32) {
  const px = isoX(gx, gy);
  const py = isoY(gx, gy);
  const pulse = 1.0 + Math.sin(tempo * 6) * 0.12;

  ctx.save();
  ctx.translate(px, py + TILE_H / 2);
  ctx.scale(pulse, pulse);

  ctx.strokeStyle = "rgba(201, 162, 39, 0.9)";
  ctx.lineWidth = 2.0;
  ctx.shadowColor = "#c9a227";
  ctx.shadowBlur = 8;

  ctx.beginPath();
  ctx.moveTo(0, -TILE_H / 2);
  ctx.lineTo(TILE_W / 2, 0);
  ctx.lineTo(0, TILE_H / 2);
  ctx.lineTo(-TILE_W / 2, 0);
  ctx.closePath();
  ctx.stroke();

  // Cantoneiras rúnicas
  ctx.fillStyle = "#fef08a";
  const sz = 2.5;
  ctx.fillRect(-sz, -TILE_H / 2 - sz, sz * 2, sz * 2);
  ctx.fillRect(TILE_W / 2 - sz, -sz, sz * 2, sz * 2);
  ctx.fillRect(-sz, TILE_H / 2 - sz, sz * 2, sz * 2);
  ctx.fillRect(-TILE_W / 2 - sz, -sz, sz * 2, sz * 2);

  ctx.restore();
}

/**
 * Renderização da iluminação noturna (tochas, lanternas, fontes e seres místicos)
 */
export function renderizarIluminacaoNoite(context, listaObjetos, CATALOGO, isoX, isoY, tempoGlobal, TILE_H = 32) {
  context.save();
  context.globalCompositeOperation = "screen";

  for (const obj of listaObjetos) {
    if (obj.tipoEntidade === "agente") {
      const lx = obj.px;
      const ly = obj.py + TILE_H / 2 - 10;
      const grad = context.createRadialGradient(lx, ly, 1, lx, ly, 20);
      grad.addColorStop(0, "rgba(255, 190, 70, 0.5)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      context.fillStyle = grad;
      context.beginPath();
      context.arc(lx, ly, 20, 0, Math.PI * 2);
      context.fill();
      continue;
    }

    if (CATALOGO) {
      const def = CATALOGO[obj.id];
      if (def && def.luz) {
        const lx = isoX(obj.x, obj.y) + def.luz[0];
        const ly = isoY(obj.x, obj.y) + TILE_H / 2 + def.luz[1];
        const raio = def.luz[2] + Math.sin(tempoGlobal * 5 + obj.fase) * 3;
        const cor = def.luz[3] || "rgba(255, 200, 90, 0.65)";
        const grad = context.createRadialGradient(lx, ly, 2, lx, ly, raio);
        grad.addColorStop(0, cor);
        grad.addColorStop(0.5, "rgba(255, 140, 40, 0.18)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        context.fillStyle = grad;
        context.beginPath();
        context.arc(lx, ly, raio, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  context.restore();
}

/**
 * Atualiza o voo da ave do abismo
 */
export function atualizarFauna(dt, animacoesAtivas = true, isoX = null, isoY = null, gridSize = 24) {
  if (!animacoesAtivas) return;
  fauna.angulo += fauna.velocidade * dt * 25;
  fauna.asaCiclo += dt * 15;
  if (isoX && isoY) {
    fauna.x = isoX(gridSize / 2, gridSize / 2) + Math.cos(fauna.angulo) * fauna.raioX;
    fauna.y = isoY(gridSize / 2, gridSize / 2) + Math.sin(fauna.angulo) * fauna.raioY;
  }
}

/**
 * Renderiza a ave do abismo
 */
export function renderizarFauna(context) {
  context.save();
  context.translate(fauna.x, fauna.y - 70);
  context.fillStyle = "rgba(0, 0, 0, 0.2)";
  context.beginPath();
  context.ellipse(0, 70, 10, 5, 0, 0, Math.PI * 2);
  context.fill();

  const baterAsa = Math.sin(fauna.asaCiclo) * 6;
  context.fillStyle = "#3e2723";
  context.fillRect(-3, -2, 6, 4);
  context.fillStyle = "#4e342e";
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(12, baterAsa);
  context.lineTo(0, -3);
  context.closePath();
  context.fill();

  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(-12, baterAsa);
  context.lineTo(0, -3);
  context.closePath();
  context.fill();
  context.restore();
}

/**
 * Renderiza o anel rúnico da Esfera de Influência e os Gatilhos Atmosféricos de Foreground
 */
export function renderizarCamadasAvancadas(context, cam = { x: 0, y: 0, zoom: 1 }, selectedCell = null) {
  if (!context) return;
  if (InfluenceSphereSystem) {
    InfluenceSphereSystem.renderInfluenceOverlay(context, gxToIso, cam, selectedCell);
  }
  if (ForegroundLayerSystem) {
    ForegroundLayerSystem.renderForegroundTriggers(context, cam);
  }
}

export const RenderSystem = {
  fauna,
  desenharTileTerrenoVetorial,
  desenharTileTerreno,
  desenharObjetoVetorial,
  desenharOverlayUpgrade,
  desenharObjetoPixelArt,
  desenharBordaAbismo,
  desenharReticulaCursor,
  renderizarIluminacaoNoite,
  atualizarFauna,
  renderizarFauna,
  renderizarCamadasAvancadas
};
