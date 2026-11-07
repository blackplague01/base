/**
 * VOID_OS JobBoard
 * Sistema de Despacho Setorial, Reserva Atômica de Alvos (com TTL) e Fila de Ordens (orderQueue).
 * Inspirado no JobSystem e BaseEntity.orderQueue do NECRO, purificado sem globais.
 * Data-Driven: Valida alvos pelo papel ontológico registrado no VoidManifestService com fallback canônico.
 */

import { manifestService } from "../core/VoidManifestService.js";

export const TIPOS_RECURSO_POR_TIER = {
  1: [
    "oak", "pine", "stump", "tree",
    "flora_carvalho_ancestral_1", "flora_carvalho_ancestral_2", "flora_arvoredo_ancestral", "flora_arvoredo_ancestral_degradado",
    "flora_pinheiro_sombrio", "flora_bosque_pinheiros_sombrios", "flora_bosque_pinheiros_degradado",
    "arvore_floresta_01", "arvore_floresta_02", "arvore_floresta_04", "arvore_floresta_06", "arvore_floresta_08", "arvore_floresta_10",
    "crates", "prop_caixote_despojos", "prop_barril_visceral", "prop_pilha_toras_negras", "granary", "shack",
    "recurso_jazida_ouro_almas_1", "rock_moss_large", "rock_moss_flat"
  ],
  2: [
    "butcher_table", "bone_wall", "corrupted_soil", "crypt", "graveyard",
    "blacksmith", "sawmill", "butcher_sanctum", "crypt_bones",
    "bone_a", "bone_b", "bone_c", "ribcage", "coffin", "shrine"
  ],
  3: [
    "nexus", "poi_nexus_primordial_era2_nv1", "poi_nexus_primordial_era2_nv2", "poi_nexus_primordial_era2_nv3",
    "temple", "magia_santuario_devocao_era1_nv1", "magia_santuario_devocao_era1_nv2", "magia_templo_primordial_era2_nv1",
    "void_obelisk", "soul_well", "blood_altar", "void_gate", "worship_totem", "fountain", "nexus_fountain", "temple_devotion"
  ]
};

const SETS_POR_TIER = {
  1: new Set(TIPOS_RECURSO_POR_TIER[1]),
  2: new Set(TIPOS_RECURSO_POR_TIER[2]),
  3: new Set(TIPOS_RECURSO_POR_TIER[3])
};

const VIZINHOS_CARDEAIS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1]
];

export class JobBoardClass {
  constructor() {
    // key "rx,ry" -> { criaturaId, expiraEm }
    this.reservas = new Map();
    this.TTL_PADRAO = 18.0; // segundos máximos de posse de um alvo
    this.tempoAtual = 0;
  }

  /**
   * Avança o relógio interno e expurga reservas expiradas (sem poda cega)
   */
  tick(dt = 0) {
    this.tempoAtual += Math.max(0, dt);
    if (this.reservas.size === 0) return;
    for (const [key, r] of this.reservas.entries()) {
      if (this.tempoAtual >= r.expiraEm) {
        this.reservas.delete(key);
      }
    }
  }

  /**
   * Chave canônica do tile de recurso
   */
  chave(rx, ry) {
    return `${rx},${ry}`;
  }

  /**
   * Verifica se um tile está reservado por OUTRA criatura
   */
  estaReservadoPorOutro(rx, ry, criaturaId) {
    const r = this.reservas.get(this.chave(rx, ry));
    if (!r) return false;
    if (this.tempoAtual >= r.expiraEm) {
      this.reservas.delete(this.chave(rx, ry));
      return false;
    }
    return r.criaturaId !== criaturaId;
  }

  /**
   * Reserva explicitamente o tile (rx, ry) para a criatura
   */
  reservar(rx, ry, criaturaId, ttl = this.TTL_PADRAO) {
    if (this.estaReservadoPorOutro(rx, ry, criaturaId)) return false;
    this.reservas.set(this.chave(rx, ry), {
      criaturaId,
      expiraEm: this.tempoAtual + ttl
    });
    return true;
  }

  /**
   * Libera a reserva de um tile específico (ou apenas se pertencer à criatura informada)
   */
  liberar(rx, ry, criaturaId = null) {
    const k = this.chave(rx, ry);
    const r = this.reservas.get(k);
    if (!r) return false;
    if (criaturaId && r.criaturaId !== criaturaId) return false;
    this.reservas.delete(k);
    return true;
  }

  /**
   * Libera todas as reservas pertencentes a uma criatura (ex: ao morrer ou concluir entrega)
   */
  liberarPorCriatura(criaturaId) {
    let removidas = 0;
    for (const [k, r] of this.reservas.entries()) {
      if (r.criaturaId === criaturaId) {
        this.reservas.delete(k);
        removidas++;
      }
    }
    return removidas;
  }

  /**
   * Limpa todas as reservas
   */
  limpar() {
    this.reservas.clear();
  }

  /**
   * Busca e reserva o recurso livre mais próximo para a criatura dentro do raio informado.
   * Resolução Data-Driven Ontológica pelo manifesto do Vazio com fallback ao conjunto legado.
   */
  requisitarTrabalho(criatura, grid, ehCelulaCaminhavel, gridSize = 24, raioMax = 6) {
    if (!criatura || !grid) return null;
    const conjunto = SETS_POR_TIER[criatura.tier];
    if (!conjunto) return null;

    const hx = Math.round(criatura.homeX ?? criatura.x);
    const hy = Math.round(criatura.homeY ?? criatura.y);

    let melhor = null;
    let menorDistSq = Infinity;

    for (let r = 1; r <= raioMax; r++) {
      for (let ox = -r; ox <= r; ox++) {
        for (let oy = -r; oy <= r; oy++) {
          if (Math.abs(ox) !== r && Math.abs(oy) !== r) continue;
          const nx = hx + ox;
          const ny = hy + oy;
          if (nx < 0 || nx >= gridSize || ny < 0 || ny >= gridSize) continue;
          const c = grid[nx] && grid[nx][ny];
          if (!c) continue;

          const alvoObj = c.objeto;
          const alvoTerr = c.terreno;

          let ehAlvoValido = (alvoObj && conjunto.has(alvoObj)) || (alvoTerr && conjunto.has(alvoTerr));
          if (!ehAlvoValido && alvoObj) {
            if (criatura.tier === 1 && manifestService.hasRole(alvoObj, 'recurso_madeira')) {
              ehAlvoValido = true;
            } else if (criatura.tier === 2 && manifestService.hasRole(alvoObj, 'talho')) {
              ehAlvoValido = true;
            } else if (criatura.tier === 3 && manifestService.hasRole(alvoObj, 'santuario_almas')) {
              ehAlvoValido = true;
            }
          }

          if (!ehAlvoValido) continue;
          if (this.estaReservadoPorOutro(nx, ny, criatura.id)) continue;

          for (const [vx, vy] of VIZINHOS_CARDEAIS) {
            const px = nx + vx;
            const py = ny + vy;
            if (ehCelulaCaminhavel(px, py, grid)) {
              const dx = px - criatura.x;
              const dy = py - criatura.y;
              const dSq = dx * dx + dy * dy;
              if (dSq < menorDistSq) {
                menorDistSq = dSq;
                melhor = { rx: nx, ry: ny, px, py, tipo: alvoObj || alvoTerr };
              }
            }
          }
        }
      }
      if (melhor) break; // prioriza o anel mais próximo da estação natal
    }

    if (melhor) {
      this.reservar(melhor.rx, melhor.ry, criatura.id);
    }
    return melhor;
  }

  /**
   * Enfileira uma ordem direta do Lorde para uma criatura (prioridade sobre coleta automática)
   * Ex: { tipo: 'mover', x: 10, y: 12 } ou { tipo: 'coletar', rx: 5, ry: 5, px: 6, py: 5 }
   */
  enfileirarOrdem(criatura, ordem, substituir = true) {
    if (!criatura || !ordem) return false;
    if (!Array.isArray(criatura.orderQueue)) criatura.orderQueue = [];
    if (substituir) {
      this.liberarPorCriatura(criatura.id);
      criatura.orderQueue.length = 0;
    }
    criatura.orderQueue.push(ordem);
    return true;
  }
}

export const JobBoard = new JobBoardClass();
