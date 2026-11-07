/**
 * FOOTPRINT VALIDATOR · O GEÔMETRA DA GRADE ISOMÉTRICA 2:1
 * Calcula e audita a ocupação espacial (Footprint), ancoragem vertical (Y=0),
 * desvio de centro (XZ) e fator de escala recomendado para assets 3D no Santuário.
 * Opera de forma polimórfica tanto no navegador (global THREE) quanto em testes Node.js.
 * Alinhado sob o Dogma de Medição e Sincronia com ThreeMapEngine (town-builder).
 */

export const FORGE_GRID_UNIT = 2.0; // 1 Tile Isométrico = 2.0m x 2.0m no Santuário (fbx-forge)
export const GRID_UNIT = FORGE_GRID_UNIT;
export const TOWN_BUILDER_TILE_SIZE_3D = 20; // Unidades 3D por célula no ThreeMapEngine (town-builder)
export const ISO_TILE_W_2D = 64; // Largura 2D Isométrica no WorldSystem
export const ISO_TILE_H_2D = 32; // Altura 2D Isométrica no WorldSystem (Proporção 2:1)

export const DOGMA_MEDICAO = {
  forgeGridUnit: FORGE_GRID_UNIT,
  townBuilderTileSize3D: TOWN_BUILDER_TILE_SIZE_3D,
  scaleRatioForgeToTown: 10,
  isoTileW2D: ISO_TILE_W_2D,
  isoTileH2D: ISO_TILE_H_2D,
  isoRatio: '2:1'
};

export const GROUNDING_TOLERANCE = 0.05; // Tolerância máxima para Y_min (ancoragem no solo)
export const CENTER_TOLERANCE = 0.15; // Tolerância para desvio de centro no plano XZ

export const FOOTPRINT_SPECS = {
  '1x1': { tilesX: 1, tilesZ: 1, tileCount: 1, widthM: 2.0, depthM: 2.0, areaM2: 4.0, maxSpan: 2.1 },
  '2x1': { tilesX: 2, tilesZ: 1, tileCount: 2, widthM: 4.0, depthM: 2.0, areaM2: 8.0, maxSpan: 4.1 },
  '1x2': { tilesX: 1, tilesZ: 2, tileCount: 2, widthM: 2.0, depthM: 4.0, areaM2: 8.0, maxSpan: 4.1 },
  '2x2': { tilesX: 2, tilesZ: 2, tileCount: 4, widthM: 4.0, depthM: 4.0, areaM2: 16.0, maxSpan: 4.2 },
  '3x3': { tilesX: 3, tilesZ: 3, tileCount: 9, widthM: 6.0, depthM: 6.0, areaM2: 36.0, maxSpan: 6.2 },
  '4x4': { tilesX: 4, tilesZ: 4, tileCount: 16, widthM: 8.0, depthM: 8.0, areaM2: 64.0, maxSpan: 9.0 }
};

export class FootprintValidator {
  /**
   * Analisa diretamente um Object3D Three.js (Mesh ou Group) e retorna as métricas e dogmas.
   * @param {Object} object3D Objeto Three.js
   * @returns {Object}
   */
  static analyzeObject3D(object3D) {
    if (!object3D) {
      return this._buildMetricsResult(0, 0, 0, 0, 0, 0, 0);
    }
    const bounds = this._computeObjectBounds(object3D);
    return this._buildMetricsResult(
      bounds.width,
      bounds.height,
      bounds.depth,
      bounds.minY,
      bounds.maxY,
      bounds.centerX,
      bounds.centerZ
    );
  }

  /**
   * Analisa um dicionário explícito de dimensões { width, height, depth, minY, centerX, centerZ }.
   * @param {Object} dims Dicionário de dimensões
   * @returns {Object}
   */
  static analyzeDimensions(dims = {}) {
    if (!dims) {
      return this._buildMetricsResult(0, 0, 0, 0, 0, 0, 0);
    }
    if (dims.dimensions) {
      const width = Number(dims.dimensions.x) || 0;
      const height = Number(dims.dimensions.y) || 0;
      const depth = Number(dims.dimensions.z) || 0;
      const minY = Number(dims.minY ?? 0);
      const maxY = minY + height;
      const centerX = Number(dims.centerX ?? 0);
      const centerZ = Number(dims.centerZ ?? 0);
      return this._buildMetricsResult(width, height, depth, minY, maxY, centerX, centerZ);
    }

    const width = Number(dims.width ?? dims.x ?? 0);
    const height = Number(dims.height ?? dims.y ?? 0);
    const depth = Number(dims.depth ?? dims.z ?? 0);
    const minY = Number(dims.minY ?? 0);
    const maxY = Number(dims.maxY ?? (minY + height));
    const centerX = Number(dims.centerX ?? dims.centerOffsetX ?? 0);
    const centerZ = Number(dims.centerZ ?? dims.centerOffsetZ ?? 0);

    return this._buildMetricsResult(width, height, depth, minY, maxY, centerX, centerZ);
  }

  /**
   * Extrai métricas de Bounding Box de um objeto Three.js ou de um dicionário de dimensões brutas.
   * @param {Object} target Objeto Three.js (Mesh/Group) ou objeto literal { width, height, depth, minY, centerX, centerZ }
   * @returns {Object} Métricas geométricas completas e diagnóstico de footprint 2:1
   */
  static analyze(target) {
    if (!target) {
      return this._buildMetricsResult(0, 0, 0, 0, 0, 0, 0);
    }
    if (typeof target.traverse === 'function' || target.isObject3D) {
      return this.analyzeObject3D(target);
    }
    return this.analyzeDimensions(target);
  }

  /**
   * Calcula a Bounding Box exata no espaço de mundo percorrendo os vértices das malhas.
   * Funciona sem depender de variável global THREE (compatível com Browser e Node E2E).
   * @private
   */
  static _computeObjectBounds(object3D) {
    if (typeof object3D.updateMatrixWorld === 'function') {
      object3D.updateMatrixWorld(true);
    }

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    let hasVertices = false;

    object3D.traverse((child) => {
      if ((child.isMesh || child.isSkinnedMesh) && child.geometry) {
        const posAttr = child.geometry.attributes && child.geometry.attributes.position;
        if (posAttr && posAttr.count > 0) {
          const el = child.matrixWorld && child.matrixWorld.elements ? child.matrixWorld.elements : null;
          for (let i = 0; i < posAttr.count; i++) {
            const vx = posAttr.getX ? posAttr.getX(i) : posAttr.array[i * 3];
            const vy = posAttr.getY ? posAttr.getY(i) : posAttr.array[i * 3 + 1];
            const vz = posAttr.getZ ? posAttr.getZ(i) : posAttr.array[i * 3 + 2];

            let wx = vx, wy = vy, wz = vz;
            if (el) {
              wx = el[0] * vx + el[4] * vy + el[8] * vz + el[12];
              wy = el[1] * vx + el[5] * vy + el[9] * vz + el[13];
              wz = el[2] * vx + el[6] * vy + el[10] * vz + el[14];
            }

            if (wx < minX) minX = wx;
            if (wy < minY) minY = wy;
            if (wz < minZ) minZ = wz;
            if (wx > maxX) maxX = wx;
            if (wy > maxY) maxY = wy;
            if (wz > maxZ) maxZ = wz;
            hasVertices = true;
          }
        }
      }
    });

    if (!hasVertices) {
      return { width: 0, height: 0, depth: 0, minY: 0, maxY: 0, centerX: 0, centerZ: 0 };
    }

    const width = Math.max(0, maxX - minX);
    const height = Math.max(0, maxY - minY);
    const depth = Math.max(0, maxZ - minZ);
    const centerX = (minX + maxX) * 0.5;
    const centerZ = (minZ + maxZ) * 0.5;

    return { width, height, depth, minY, maxY, centerX, centerZ };
  }

  /**
   * Constrói o relatório estruturado de métricas de footprint, ancoragem e Dogma de Medição.
   * @private
   */
  static _buildMetricsResult(width, height, depth, minY, maxY, centerX, centerZ) {
    const cleanW = parseFloat(width.toFixed(3));
    const cleanH = parseFloat(height.toFixed(3));
    const cleanD = parseFloat(depth.toFixed(3));
    const cleanMinY = parseFloat(minY.toFixed(4));
    const cleanMaxY = parseFloat(maxY.toFixed(4));
    const centerOffsetX = parseFloat(centerX.toFixed(4));
    const centerOffsetZ = parseFloat(centerZ.toFixed(4));

    const maxHorizontal = Math.max(cleanW, cleanD);
    const minSpanXZ = Math.min(cleanW, cleanD);
    const aspectXZ = minSpanXZ > 0.001 ? maxHorizontal / minSpanXZ : 1.0;

    // Inferência do footprint isométrico 2:1 ideal
    let idealFootprint = '1x1';
    if (aspectXZ >= 1.65 && maxHorizontal > 2.2 && maxHorizontal <= 4.5 && minSpanXZ <= 2.3) {
      idealFootprint = '2x1';
    } else if (maxHorizontal <= 2.2) {
      idealFootprint = '1x1';
    } else if (maxHorizontal <= 4.4) {
      idealFootprint = '2x2';
    } else if (maxHorizontal <= 6.5) {
      idealFootprint = '3x3';
    } else {
      idealFootprint = '4x4';
    }

    const spec = FOOTPRINT_SPECS[idealFootprint] || FOOTPRINT_SPECS['1x1'];
    const maxFp = Math.max(spec.tilesX, spec.tilesZ);
    const isGrounded = Math.abs(cleanMinY) <= GROUNDING_TOLERANCE;
    const groundingDelta = parseFloat((-cleanMinY).toFixed(4));
    const isCenteredXZ = Math.hypot(centerOffsetX, centerOffsetZ) <= CENTER_TOLERANCE;

    // Proporção de altura (Height-to-Base Ratio) e escala recomendada para a célula ideal no Forge
    const heightRatio = maxHorizontal > 0.001 ? parseFloat((cleanH / maxHorizontal).toFixed(2)) : 1.0;
    const targetSpanM = Math.max(spec.widthM, spec.depthM) * 0.9; // 90% de preenchimento saudável do tile no Forge
    const recommendedScale = maxHorizontal > 0.001 ? parseFloat((targetSpanM / maxHorizontal).toFixed(3)) : 1.0;

    // Fórmula Canônica Exata do ThreeMapEngine.js (linha 1033 do town-builder)
    const townBuilderTargetSpan3D = Number((maxFp * TOWN_BUILDER_TILE_SIZE_3D * (maxFp > 1 ? 0.90 : 0.88)).toFixed(4));
    const townBuilderScaleFactor = maxHorizontal > 0.0001
      ? Number((townBuilderTargetSpan3D / maxHorizontal).toFixed(4))
      : 1.0;

    return {
      width: cleanW,
      height: cleanH,
      depth: cleanD,
      minY: cleanMinY,
      maxY: cleanMaxY,
      centerX: centerOffsetX,
      centerZ: centerOffsetZ,
      isGrounded,
      groundingDelta,
      centerOffsetX,
      centerOffsetZ,
      isCenteredXZ,
      heightRatio,
      recommendedFootprint: idealFootprint,
      tiles: idealFootprint,
      tileCount: spec.tileCount,
      areaM2: spec.areaM2,
      recommendedScale,
      townBuilderTargetSpan3D,
      townBuilderScaleFactor,
      dogma: DOGMA_MEDICAO
    };
  }

  /**
   * Valida as métricas geométricas medidas contra o Footprint declarado no Dicionário Canônico.
   * @param {Object} metrics Objeto retornado por FootprintValidator.analyze() ou objeto 3D
   * @param {string} declaredFootprint Footprint declarado (ex: '1x1', '2x1', '2x2', '3x3', '4x4')
   * @returns {Object} { valid, recommendedFootprint, declaredFootprint, groundingDelta, scaleAdjustment, townBuilderTargetSpan3D, townBuilderScaleFactor, dogma, warnings }
   */
  static validateAgainstDeclared(metrics, declaredFootprint = '1x1') {
    const m = (metrics && metrics.recommendedFootprint) ? metrics : this.analyze(metrics);
    const normalizedDeclared = String(declaredFootprint || '1x1').replace(/×/g, 'x').toLowerCase();
    const spec = FOOTPRINT_SPECS[normalizedDeclared] || FOOTPRINT_SPECS['1x1'];
    const declaredMaxFp = Math.max(spec.tilesX, spec.tilesZ);

    const warnings = [];
    const maxSpanXZ = Math.max(m.width, m.depth);
    const targetSpanM = Math.max(spec.widthM, spec.depthM);

    // 1. Verifica ancoragem vertical (Y = 0)
    if (!m.isGrounded) {
      if (m.minY < -GROUNDING_TOLERANCE) {
        warnings.push(`Malha afundada no solo (minY = ${m.minY}m). Elevar em +${Math.abs(m.minY).toFixed(3)}m.`);
      } else {
        warnings.push(`Malha flutuando acima do solo (minY = +${m.minY}m). Assentar em ${m.groundingDelta}m.`);
      }
    }

    // 2. Verifica centralização no plano XZ
    if (!m.isCenteredXZ) {
      warnings.push(`Desvio de centro XZ detectado (dX = ${m.centerOffsetX}m, dZ = ${m.centerOffsetZ}m).`);
    }

    // 3. Verifica compatibilidade de ocupação com o Footprint declarado
    let scaleAdjustment = 1.0;
    if (maxSpanXZ > 0.001) {
      scaleAdjustment = parseFloat(((targetSpanM * 0.9) / maxSpanXZ).toFixed(3));
    }

    if (m.recommendedFootprint !== normalizedDeclared) {
      warnings.push(
        `Footprint medido (${m.recommendedFootprint}, span ${maxSpanXZ}m) diverge do declarado (${normalizedDeclared}, alvo ${targetSpanM}m).`
      );
    } else if (maxSpanXZ > spec.maxSpan) {
      warnings.push(
        `Transbordo de borda: extensão XZ (${maxSpanXZ}m) excede o limite seguro do tile ${normalizedDeclared} (${spec.maxSpan}m).`
      );
    }

    const townBuilderTargetSpan3D = Number((declaredMaxFp * TOWN_BUILDER_TILE_SIZE_3D * (declaredMaxFp > 1 ? 0.90 : 0.88)).toFixed(4));
    const townBuilderScaleFactor = maxSpanXZ > 0.0001
      ? Number((townBuilderTargetSpan3D / maxSpanXZ).toFixed(4))
      : 1.0;

    const valid = warnings.length === 0;

    return {
      valid,
      recommendedFootprint: m.recommendedFootprint,
      declaredFootprint: normalizedDeclared,
      groundingDelta: m.groundingDelta,
      isGrounded: m.isGrounded,
      isCenteredXZ: m.isCenteredXZ,
      scaleAdjustment,
      townBuilderTargetSpan3D,
      townBuilderScaleFactor,
      dogma: DOGMA_MEDICAO,
      warnings
    };
  }

  /**
   * Assa fisicamente a escala métrica e ancoragem (Y=0, centro XZ) de uma malha 3D.
   * Modifica diretamente os atributos de geometria (position) e congela a escala local em (1, 1, 1).
   * @param {Object} object3D Malha ou Grupo Three.js
   * @param {string} declaredFootprint '1x1', '2x2', '3x3', '4x4'
   * @param {boolean} isProp Se for adereço decorativo menor, usa proporção refinada
   * @returns {Object} { object3D, scaleFactor, metrics }
   */
  static bakeFootprintScale(object3D, declaredFootprint = '1x1', isProp = false) {
    if (!object3D) return null;
    const normalizedFp = String(declaredFootprint || '1x1').replace(/×/g, 'x').toLowerCase();
    const spec = FOOTPRINT_SPECS[normalizedFp] || FOOTPRINT_SPECS['1x1'];

    // 1. Assegura que transformações hierárquicas sejam incorporadas aos vértices
    if (typeof object3D.updateMatrixWorld === 'function') {
      object3D.updateMatrixWorld(true);
    }

    object3D.traverse((child) => {
      if ((child.isMesh || child.isSkinnedMesh) && child.geometry) {
        if (child.matrixWorld && typeof child.geometry.applyMatrix4 === 'function') {
          child.geometry.applyMatrix4(child.matrixWorld);
          child.position.set(0, 0, 0);
          child.rotation.set(0, 0, 0);
          child.scale.set(1, 1, 1);
          child.updateMatrix();
        }
      }
    });

    object3D.position.set(0, 0, 0);
    object3D.rotation.set(0, 0, 0);
    object3D.scale.set(1, 1, 1);
    if (typeof object3D.updateMatrixWorld === 'function') {
      object3D.updateMatrixWorld(true);
    }

    // 2. Mede a Bounding Box real consolidada no espaço local consolidado
    const bounds = this._computeObjectBounds(object3D);
    const maxHorizontal = Math.max(0.001, Math.max(bounds.width, bounds.depth));
    const targetSpanM = Math.max(spec.widthM, spec.depthM) * (isProp ? 0.55 : 0.90);
    const scaleFactor = targetSpanM / maxHorizontal;

    // 3. Centraliza em XZ, assenta em Y=0 e escala uniformemente
    object3D.traverse((child) => {
      if ((child.isMesh || child.isSkinnedMesh) && child.geometry) {
        if (typeof child.geometry.translate === 'function' && typeof child.geometry.scale === 'function') {
          child.geometry.translate(-bounds.centerX, -bounds.minY, -bounds.centerZ);
          child.geometry.scale(scaleFactor, scaleFactor, scaleFactor);
          if (child.geometry.computeBoundingBox) child.geometry.computeBoundingBox();
          if (child.geometry.computeBoundingSphere) child.geometry.computeBoundingSphere();
        }
      }
    });

    if (typeof object3D.updateMatrixWorld === 'function') {
      object3D.updateMatrixWorld(true);
    }

    const updatedMetrics = this.analyze(object3D);
    return {
      object3D,
      scaleFactor,
      metrics: updatedMetrics
    };
  }
}
