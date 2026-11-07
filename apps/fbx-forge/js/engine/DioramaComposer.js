/**
 * DIORAMA COMPOSER · O COMPOSITOR DE PREFABS MULTI-PROPS (FASE IV.A)
 * Permite compor um Prefab/Diorama a partir de múltiplos nós/modelos 3D posicionados
 * com offsets relativos (dx, dy, dz, rotY, scale), isolando materiais, assentando
 * o conjunto inteiro em Y = 0, centralizando no plano XZ e gerando o Blueprint JSON
 * compatível com DataExporter (legado build_dungeons) + FootprintValidator.
 */

import { FootprintValidator, GRID_UNIT } from '../core/FootprintValidator.js';

export class DioramaComposer {
  constructor() {
    this.pieces = new Map();
  }

  /**
   * Adiciona ou atualiza uma peça 3D na composição do diorama.
   * @param {string} id Identificador único da peça no diorama (ex: 'cabana_central', 'poste_luz_1')
   * @param {Object} object3D Objeto Three.js (Mesh ou Group)
   * @param {Object} transform Transformação relativa { dx, dy, dz, rotY, scale, propId, category }
   */
  addPiece(id, object3D, transform = {}) {
    if (!id || !object3D) {
      throw new Error('[DioramaComposer] ID e object3D são obrigatórios para adicionar peça.');
    }

    const cleanId = String(id).trim();
    const dx = Number(transform.dx ?? transform.x ?? object3D.position?.x ?? 0);
    const dy = Number(transform.dy ?? transform.y ?? object3D.position?.y ?? 0);
    const dz = Number(transform.dz ?? transform.z ?? object3D.position?.z ?? 0);
    const rotY = Number(transform.rotY ?? object3D.rotation?.y ?? 0);
    const scale = Number(transform.scale ?? object3D.scale?.x ?? 1.0);
    const propId = transform.propId || (object3D.name ? object3D.name.replace(/\.[^/.]+$/, '').toLowerCase() : cleanId);
    const category = transform.category || 'ARCHITECTURE';

    const entry = {
      id: cleanId,
      propId,
      category,
      object3D,
      transform: { dx, dy, dz, rotY, scale }
    };

    this.pieces.set(cleanId, entry);
    return entry;
  }

  /**
   * Remove uma peça pelo ID.
   * @param {string} id
   * @returns {boolean}
   */
  removePiece(id) {
    return this.pieces.delete(String(id).trim());
  }

  /**
   * Limpa todas as peças do compositor.
   */
  clear() {
    this.pieces.clear();
  }

  /**
   * Lista todas as peças registradas no compositor.
   * @returns {Array}
   */
  listPieces() {
    return Array.from(this.pieces.values()).map(p => ({
      id: p.id,
      propId: p.propId,
      category: p.category,
      name: p.object3D.name || p.id,
      transform: { ...p.transform }
    }));
  }

  /**
   * Clona uma peça com isolamento profundo de materiais (evitando contaminação de estado).
   * @private
   */
  _cloneWithIsolatedMaterials(sourceObj) {
    const clone = sourceObj.clone(true);
    if (typeof clone.traverse === 'function') {
      clone.traverse((child) => {
        if ((child.isMesh || child.isSkinnedMesh) && child.material) {
          if (Array.isArray(child.material)) {
            child.material = child.material.map(m => (m && typeof m.clone === 'function' ? m.clone() : m));
          } else if (typeof child.material.clone === 'function') {
            child.material = child.material.clone();
          }
        }
      });
    }
    return clone;
  }

  /**
   * Monta o grupo 3D consolidado do Diorama:
   * - Clona as peças com materiais isolados
   * - Aplica as transformações locais (dx, dy, dz, rotY, scale)
   * - Ancora o conjunto inteiro em Y = 0
   * - Centraliza o conjunto no plano XZ (X = 0, Z = 0)
   * @param {string} dioramaName Nome do grupo raiz do diorama
   * @returns {Object} Grupo Three.js montado e normalizado
   */
  assembleDioramaGroup(dioramaName = 'diorama_forjado') {
    if (this.pieces.size === 0) {
      throw new Error('[DioramaComposer] Nenhuma peça adicionada para compor o diorama.');
    }

    // Usa o construtor do primeiro objeto para criar um Group compatível sem depender de import fixo
    const firstObj = this.pieces.values().next().value.object3D;
    const GroupCtor = (typeof THREE !== 'undefined' && THREE.Group)
      ? THREE.Group
      : (firstObj.parent ? firstObj.parent.constructor : firstObj.constructor);

    const rootGroup = new GroupCtor();
    rootGroup.name = String(dioramaName || 'diorama_forjado').trim();

    const clonedNodes = [];

    for (const piece of this.pieces.values()) {
      const clone = this._cloneWithIsolatedMaterials(piece.object3D);
      clone.name = piece.id;

      const { dx, dy, dz, rotY, scale } = piece.transform;
      if (clone.position) clone.position.set(dx, dy, dz);
      if (clone.rotation) clone.rotation.set(0, rotY, 0);
      if (clone.scale) clone.scale.set(scale, scale, scale);
      if (typeof clone.updateMatrixWorld === 'function') {
        clone.updateMatrixWorld(true);
      }

      rootGroup.add(clone);
      clonedNodes.push({ piece, clone });
    }

    if (typeof rootGroup.updateMatrixWorld === 'function') {
      rootGroup.updateMatrixWorld(true);
    }

    // Mede os limites globais antes da ancoragem para centralizar XZ e assentar Y = 0
    const rawMetrics = FootprintValidator.analyze(rootGroup);
    const shiftX = -rawMetrics.centerOffsetX;
    const shiftY = -rawMetrics.minY;
    const shiftZ = -rawMetrics.centerOffsetZ;

    for (const { clone } of clonedNodes) {
      if (clone.position) {
        clone.position.x += shiftX;
        clone.position.y += shiftY;
        clone.position.z += shiftZ;
      }
      if (typeof clone.updateMatrixWorld === 'function') {
        clone.updateMatrixWorld(true);
      }
    }

    if (typeof rootGroup.updateMatrixWorld === 'function') {
      rootGroup.updateMatrixWorld(true);
    }

    const finalMetrics = FootprintValidator.analyze(rootGroup);
    rootGroup.userData = {
      ...rootGroup.userData,
      isDiorama: true,
      dioramaName: rootGroup.name,
      pieceCount: clonedNodes.length,
      footprintMetrics: finalMetrics
    };

    return rootGroup;
  }

  /**
   * Gera o Blueprint JSON completo do Diorama, compatível com o legado DataExporter (build_dungeons)
   * e enriquecido com as métricas do FootprintValidator.
   * @param {string} dioramaName Identificador do blueprint
   * @returns {Object} Blueprint estruturado
   */
  computeDioramaBlueprint(dioramaName = 'diorama_blueprint') {
    const group = this.assembleDioramaGroup(dioramaName);
    const metrics = FootprintValidator.analyze(group);
    const validation = FootprintValidator.validateAgainstDeclared(metrics, metrics.recommendedFootprint);

    const propsList = [];
    for (const child of group.children) {
      const pieceEntry = this.pieces.get(child.name);
      const px = parseFloat((child.position?.x ?? 0).toFixed(3));
      const py = parseFloat((child.position?.y ?? 0).toFixed(3));
      const pz = parseFloat((child.position?.z ?? 0).toFixed(3));
      const rx = parseFloat((px / GRID_UNIT).toFixed(2));
      const ry = parseFloat((pz / GRID_UNIT).toFixed(2));

      propsList.push({
        instanceId: child.name,
        id: pieceEntry ? pieceEntry.propId : child.name,
        category: pieceEntry ? pieceEntry.category : 'PROPS',
        rx,
        ry,
        position3D: { x: px, y: py, z: pz },
        rotY: parseFloat((child.rotation?.y ?? 0).toFixed(4)),
        scale: parseFloat((child.scale?.x ?? 1).toFixed(3)),
        visualOffset: {
          x: Math.round(rx * 64),
          y: Math.round(ry * 32 - py * 32)
        }
      });
    }

    return {
      blueprintId: String(dioramaName || 'diorama_blueprint').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_'),
      name: dioramaName,
      version: '2.0.0-necro-void',
      timestamp: new Date().toISOString(),
      footprint: metrics.recommendedFootprint,
      tileCount: metrics.tileCount,
      areaM2: metrics.areaM2,
      dimensions: {
        width: metrics.width,
        height: metrics.height,
        depth: metrics.depth
      },
      grounding: {
        minY: metrics.minY,
        isGrounded: metrics.isGrounded,
        isCenteredXZ: metrics.isCenteredXZ
      },
      validation,
      pieceCount: propsList.length,
      props: propsList
    };
  }
}
