/**
 * MAP SERIALIZER · PERSISTÊNCIA SOBERANA DE CENAS E EXPORTAÇÃO GODOT (.TSCN)
 * Converte o grafo 3D vivo do FBX Forge em mapas JSON editáveis e cenas Godot 4.3+,
 * encerrando a era puramente procedural volátil e instituindo o Nível Persistente.
 */

export class MapSerializer {
  /**
   * Serializa um grupo 3D (MasterScene) em um JSON de Mapa Soberano.
   * @param {Object} sceneGroup THREE.Group contendo os nós instanciados
   * @param {Object} projectDesc Descritor do projeto (ProjectGovernance)
   * @param {Object} sceneDesc Descritor da cena/ato/estrato ativo
   * @param {Object} catalog AssetCatalog para enriquecer metadados de bone
   */
  static serializeSceneGroup(sceneGroup, projectDesc, sceneDesc, catalog) {
    if (!sceneGroup || !sceneGroup.children) {
      throw new Error('[MapSerializer] Grupo de cena inválido para serialização.');
    }

    const isNecro = (projectDesc?.id === 'necro');
    const nodes = [];
    let idx = 0;

    for (const child of sceneGroup.children) {
      if (child.userData?.isTerrainLayer) continue;
      if (child.visible === false) continue;

      let hasVisibleMesh = false;
      if (typeof child.traverse === 'function') {
        child.traverse((c) => {
          if (c.isMesh && c.visible !== false) hasVisibleMesh = true;
        });
      } else {
        hasVisibleMesh = true;
      }
      if (!hasVisibleMesh) continue;

      const rawName = child.name || `node_${idx}`;
      const baseModelId = rawName.replace(/\.[^/.]+$/, '').toLowerCase();
      const catalogItem = catalog?.items?.find(
        i => (i.modelId || '').toLowerCase() === baseModelId ||
             (i.name || '').toLowerCase() === rawName.toLowerCase() ||
             i.id === rawName
      );

      const [offX, offY, offZ] = child.userData?.calibOffset || [0, 0, 0];
      const calibScale = child.userData?.calibScale || 1.0;

      const rawPx = Number(((child.position?.x ?? 0) - offX).toFixed(3));
      const py = Number(((child.position?.y ?? 0) - offY).toFixed(3));
      const rawPz = Number(((child.position?.z ?? 0) - offZ).toFixed(3));
      const rx = Number((child.rotation?.x ?? 0).toFixed(4));
      const ry = Number((child.rotation?.y ?? 0).toFixed(4));
      const rz = Number((child.rotation?.z ?? 0).toFixed(4));
      const sx = Number(((child.scale?.x ?? 1) / (calibScale || 1)).toFixed(3));
      const sy = Number(((child.scale?.y ?? 1) / (calibScale || 1)).toFixed(3));
      const sz = Number(((child.scale?.z ?? 1) / (calibScale || 1)).toFixed(3));

      const col = Math.max(0, Math.min(23, Math.round((rawPx + 46.0) / 4.0)));
      const row = Math.max(0, Math.min(23, Math.round((rawPz + 46.0) / 4.0)));
      const px = Number(((col - 11.5) * 4.0).toFixed(3));
      const pz = Number(((row - 11.5) * 4.0).toFixed(3));

      const resolvedModelId = catalogItem ? catalogItem.modelId : baseModelId;
      const gridObjectId = child.userData?.gridObjectId || resolvedModelId;
      const nodeLights = catalogItem?.luzes || child.userData?.luzes || [];

      nodes.push({
        instanceId: `${baseModelId}_${idx}`,
        modelId: resolvedModelId,
        gridObjectId,
        name: rawName,
        path: catalogItem ? catalogItem.path : `assets/packs/ato2_talho/interiores/${rawName}`,
        format: catalogItem ? catalogItem.format : 'glb',
        category: catalogItem ? catalogItem.category : 'INFRA',
        subpack: catalogItem ? catalogItem.subpack : 'INFRA',
        footprint: catalogItem ? catalogItem.footprint : '1x1',
        luzes: nodeLights,
        transform: {
          position: [px, py, pz],
          rotation: [rx, ry, rz],
          scale: [sx, sy, sz]
        },
        gridCoords: {
          col,
          row
        }
      });
      idx++;
    }

    // Preserva e sincroniza a malha de terreno 24x24 (terrainGrid) com as novas coordenadas dos nós
    let terrainGrid = undefined;
    if (Array.isArray(sceneGroup.userData?.terrainGrid)) {
      const defaultFloor = isNecro ? 'dark_grass' : 'butcher_stone';
      terrainGrid = sceneGroup.userData.terrainGrid.map(colArr =>
        Array.isArray(colArr)
          ? colArr.map(cell => ({
              terreno: cell?.terreno || defaultFloor,
              elevacao: cell?.elevacao || 0,
              objeto: null
            }))
          : []
      );
      for (const n of nodes) {
        const c = n.gridCoords?.col;
        const r = n.gridCoords?.row;
        if (c >= 0 && c < 24 && r >= 0 && r < 24 && terrainGrid[c]?.[r]) {
          terrainGrid[c][r].objeto = n.gridObjectId || n.modelId;
        }
      }
    }

    const result = {
      schemaVersion: '3.1.0-persistent-map',
      topologySolverVersion: 2,
      projectId: projectDesc?.id || 'dungeon',
      projectName: projectDesc?.nome || 'Gothic Dungeon Builder',
      sceneId: sceneDesc?.id || 'estrato_1_cripta',
      sceneName: sceneDesc?.nome || 'Estrato I: Cripta dos Ossos',
      godotScenePath: sceneDesc?.cena_godot || 'res://scenes/strata_01_crypt.tscn',
      updatedAt: new Date().toISOString(),
      gridSpecs: projectDesc?.engine_governance?.grid_isometrica || {
        proporcao: '2:1',
        tile_dimensao_m: [2.0, 2.0]
      },
      nodeCount: nodes.length,
      nodes
    };
    if (terrainGrid) {
      result.terrainGrid = terrainGrid;
    }
    return result;
  }

  /**
   * Gera o conteúdo de um arquivo PackedScene (.tscn) compatível com Godot 4.3+
   * a partir do JSON do mapa serializado.
   * @param {Object} mapData Mapa serializado por serializeSceneGroup
   * @returns {string} Conteúdo do arquivo .tscn
   */
  static exportToGodotTscn(mapData) {
    if (!mapData || !Array.isArray(mapData.nodes)) {
      throw new Error('[MapSerializer] Dados de mapa inválidos para exportação Godot.');
    }

    const uniqueResources = new Map();
    let extIdCounter = 1;

    for (const node of mapData.nodes) {
      const cleanPath = (node.path || '').replace(/^\.\.\/town-builder\//, '').replace(/^\.\//, '');
      const resPath = `res://${cleanPath}`;
      if (!uniqueResources.has(node.modelId)) {
        uniqueResources.set(node.modelId, {
          id: `${extIdCounter}_model`,
          resPath
        });
        extIdCounter++;
      }
    }

    const loadSteps = uniqueResources.size + 1;
    const lines = [];
    lines.push(`[gd_scene load_steps=${loadSteps} format=3 uid="uid://${mapData.projectId}_${mapData.sceneId}"]`);
    lines.push('');

    for (const [, resInfo] of uniqueResources.entries()) {
      lines.push(`[ext_resource type="PackedScene" path="${resInfo.resPath}" id="${resInfo.id}"]`);
    }
    lines.push('');

    const rootName = `${mapData.projectId.toUpperCase()}_${mapData.sceneId.toUpperCase()}`;
    lines.push(`[node name="${rootName}" type="Node3D"]`);
    lines.push(`metadata/project_id = "${mapData.projectId}"`);
    lines.push(`metadata/scene_id = "${mapData.sceneId}"`);
    lines.push(`metadata/schema_version = "${mapData.schemaVersion}"`);
    lines.push('');

    for (const node of mapData.nodes) {
      const resInfo = uniqueResources.get(node.modelId);
      const [px, py, pz] = node.transform.position;
      const [, ry] = node.transform.rotation;
      const [sx, sy, sz] = node.transform.scale;

      const cosY = Number((Math.cos(ry) * sx).toFixed(4));
      const sinY = Number((Math.sin(ry) * sx).toFixed(4));
      const negSinY = Number((-Math.sin(ry) * sz).toFixed(4));
      const cosZ = Number((Math.cos(ry) * sz).toFixed(4));

      lines.push(`[node name="${node.instanceId}" parent="." instance=ExtResource("${resInfo.id}")]`);
      lines.push(`transform = Transform3D(${cosY}, 0, ${sinY}, 0, ${sy}, 0, ${negSinY}, 0, ${cosZ}, ${px}, ${py}, ${pz})`);
      lines.push(`metadata/footprint = "${node.footprint || '1x1'}"`);
      lines.push(`metadata/model_id = "${node.modelId}"`);
      lines.push('');

      // Instanciação de Nós de Luz Filhos (OmniLight3D / SpotLight3D)
      if (Array.isArray(node.luzes) && node.luzes.length > 0) {
        node.luzes.forEach((luz, lIdx) => {
          const lType = (luz.tipo === 'SpotLight3D') ? 'SpotLight3D' : 'OmniLight3D';
          const lName = (luz.name || `Light_${lIdx + 1}`).replace(/[^a-zA-Z0-9_]/g, '_');
          const [lx, ly, lz] = luz.offset || [0, 1.5, 0];
          const rawHex = (luz.cor || '#fbbf24').replace('#', '');
          const r = (parseInt(rawHex.substring(0, 2) || 'fb', 16) / 255).toFixed(3);
          const g = (parseInt(rawHex.substring(2, 4) || 'bf', 16) / 255).toFixed(3);
          const b = (parseInt(rawHex.substring(4, 6) || '24', 16) / 255).toFixed(3);
          const energy = Number(luz.energia || 1.5).toFixed(2);
          const range = Number(luz.alcance || 12).toFixed(1);

          lines.push(`[node name="${lName}" type="${lType}" parent="${node.instanceId}"]`);
          lines.push(`transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${lx}, ${ly}, ${lz})`);
          lines.push(`light_color = Color(${r}, ${g}, ${b}, 1)`);
          lines.push(`light_energy = ${energy}`);
          if (lType === 'OmniLight3D') {
            lines.push(`omni_range = ${range}`);
          } else {
            lines.push(`spot_range = ${range}`);
            lines.push(`spot_angle = ${Number(luz.spotAngle || 45).toFixed(1)}`);
          }
          lines.push(`shadow_enabled = ${luz.sombras !== false ? 'true' : 'false'}`);
          lines.push('');
        });
      }
    }

    // Instanciação de Marcador de Nascimento do Herói (PlayerSpawn)
    if (mapData.playerSpawn) {
      const [spx, spy, spz] = mapData.playerSpawn.position || [0, 0, 0];
      lines.push('[node name="PlayerSpawn" type="Marker3D" parent="."]');
      lines.push(`transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${spx}, ${spy}, ${spz})`);
      lines.push('metadata/spawn_type = "player_hero"');
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * Salva o mapa editado no armazenamento persistente local e retorna a chave.
   */
  static saveToLocalCache(mapData) {
    if (!mapData) return null;
    const key = `fbx_forge_map_${mapData.projectId}_${mapData.sceneId}`;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(mapData));
      }
    } catch (e) {
      console.warn('[MapSerializer] Falha ao gravar em localStorage:', e);
    }
    return key;
  }

  /**
   * Carrega o mapa salvo do armazenamento local ou de arquivo em disco/rede.
   */
  static async loadSavedMap(projectId, sceneId, diskPath = null) {
    const key = `fbx_forge_map_${projectId}_${sceneId}`;
    try {
      if (typeof localStorage !== 'undefined') {
        const cached = localStorage.getItem(key);
        if (cached) {
          const parsed = JSON.parse(cached);
          const isStaleDungeonCache =
            projectId === 'dungeon' &&
            parsed?.topologySolverVersion !== 2 &&
            parsed?.generatorMeta?.topologySolverVersion !== 2;
          if (isStaleDungeonCache) {
            localStorage.removeItem(key);
          } else if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
            return { source: 'local_storage', data: parsed };
          }
        }
      }
    } catch (e) {}

    if (diskPath) {
      const fileName = diskPath.split('/').pop();
      const candidateUrls = [
        diskPath,
        `/${diskPath.replace(/^\/+/, '')}`,
        `../dungeon/data/maps/${fileName}`,
        `../town-builder/js/data/maps/${fileName}`,
        `/apps/dungeon/data/maps/${fileName}`,
        `/apps/town-builder/js/data/maps/${fileName}`,
        `./data/maps/${fileName}`
      ];

      for (const url of candidateUrls) {
        try {
          if (typeof fetch !== 'undefined') {
            const resp = await fetch(url);
            if (resp.ok) {
              const cType = resp.headers.get('content-type') || '';
              if (!cType.includes('text/html')) {
                const json = await resp.json();
                if (json && Array.isArray(json.nodes)) {
                  return { source: 'disk_url', data: json };
                }
              }
            }
          }
        } catch (e) {}
      }

      // Ambiente Node.js para testes E2E
      if (typeof process !== 'undefined' && process.versions?.node) {
        try {
          const fs = await import('node:fs');
          const path = await import('node:path');
          const fsCandidates = [
            path.resolve(diskPath),
            path.resolve('..', diskPath.replace(/^apps\//, '')),
            path.resolve('../..', diskPath)
          ];
          for (const resolved of fsCandidates) {
            if (fs.existsSync(resolved)) {
              const raw = fs.readFileSync(resolved, 'utf8');
              return { source: 'node_fs', data: JSON.parse(raw) };
            }
          }
        } catch (e) {}
      }
    }

    return null;
  }

  /**
   * Purga todas as instâncias de um conjunto de modelIds do mapa persistente do Ato/Estrato,
   * atualizando o terrainGrid, localStorage e retornando o mapa purificado.
   */
  static async purgeModelsFromSavedMap(projectId, sceneId, diskPath, deletedModelIds = []) {
    if (!deletedModelIds || deletedModelIds.length === 0) return null;
    const lowerSet = new Set(deletedModelIds.map(id => String(id).replace(/\.[^/.]+$/, '').toLowerCase()));
    const loaded = await MapSerializer.loadSavedMap(projectId, sceneId, diskPath);
    if (!loaded || !loaded.data || !Array.isArray(loaded.data.nodes)) return null;

    const mapData = loaded.data;
    const beforeCount = mapData.nodes.length;
    mapData.nodes = mapData.nodes.filter((n) => {
      const mId = String(n.modelId || '').replace(/\.[^/.]+$/, '').toLowerCase();
      const gId = String(n.gridObjectId || '').replace(/\.[^/.]+$/, '').toLowerCase();
      const nName = String(n.name || '').replace(/\.[^/.]+$/, '').toLowerCase();
      return !lowerSet.has(mId) && !lowerSet.has(gId) && !lowerSet.has(nName);
    });
    mapData.nodeCount = mapData.nodes.length;
    mapData.updatedAt = new Date().toISOString();

    if (Array.isArray(mapData.terrainGrid)) {
      for (let gx = 0; gx < mapData.terrainGrid.length; gx++) {
        const col = mapData.terrainGrid[gx];
        if (!Array.isArray(col)) continue;
        for (let gy = 0; gy < col.length; gy++) {
          if (col[gy]) col[gy].objeto = null;
        }
      }
      for (const n of mapData.nodes) {
        const c = n.gridCoords?.col;
        const r = n.gridCoords?.row;
        if (c >= 0 && c < 24 && r >= 0 && r < 24 && mapData.terrainGrid[c]?.[r]) {
          mapData.terrainGrid[c][r].objeto = n.gridObjectId || n.modelId;
        }
      }
    }

    if (mapData.nodes.length !== beforeCount) {
      MapSerializer.saveToLocalCache(mapData);
    }
    return mapData;
  }
}
