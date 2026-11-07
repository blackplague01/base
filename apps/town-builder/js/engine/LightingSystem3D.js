/**
 * LIGHTING SYSTEM 3D · O ARQUITETO DO VAZIO (VOID_OS)
 * Sistema Soberano de Iluminação Física, Atmosfera Dark Fantasy e Ciclo Cósmico.
 * 
 * Responsabilidades:
 * - Controle unificado de luzes celestiais (Sol Direcional, Luar, Hemisfério, Preenchimento e Contraluz).
 * - Calibração rigorosa PBR (sem estouro de branco / sem sobreposição de luzes em lux excessivo).
 * - Gerenciamento de PointLights físicas locais por infraestrutura com ciclo de vida estrito.
 * - Halos de solo em NormalBlending suave (eliminação de queima aditiva de branco).
 * - Proteção de memória: cache de texturas procedurais e descarte seguro (dispose) de nós e materiais.
 */

export class LightingSystem3D {
  /**
   * @param {THREE.Scene} scene Cena principal do Three.js
   * @param {THREE.WebGLRenderer} renderer Renderer para controle de exposição física
   */
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;

    this.luzesGroup = null;
    this.luzSolar = null;
    this.luzAmbiente = null;
    this.luzHemisferio = null;
    this.fillLight = null;
    this.rimLight = null;
    this.pontoLuzMarcante = null;
    this.beaconGroup = null;

    // Registro Soberano de Luzes de Infraestrutura: "x,y" -> descriptor
    this.infraLuzes = new Map();

    // Pool de luzes de emanação secundárias (sem sombras) para estruturas móveis ou rituais
    this.luzesEmanacaoPool = [];

    // Caches compartilhados para economia estrita de GPU e prevenção de vazamentos
    this._haloTextureCache = new Map();
    this._haloGeom = null;
    this._emberGeom = null;
    this._bulbGeom = null;

    this.tempo = 0;
    this.isInitialized = false;
  }

  /**
   * Inicializa o grafo de cena de luzes com valores balanceados Dark Fantasy
   */
  init() {
    if (this.isInitialized || typeof THREE === "undefined") return;

    this.luzesGroup = new THREE.Group();
    this.luzesGroup.name = "LightingSystem3D_Root";

    // 1. Luz Ambiente Sombria (ardósia noturna profunda, sem lavar texturas de relevo)
    this.luzAmbiente = new THREE.AmbientLight(0x1a2233, 0.20);
    this.luzesGroup.add(this.luzAmbiente);

    // 2. Luz Hemisférica Dark Fantasy (Céu ardósia frio + Sombra abissal profunda)
    if (typeof THREE.HemisphereLight !== "undefined") {
      this.luzHemisferio = new THREE.HemisphereLight(0x64748b, 0x07110c, 0.22);
      this.luzHemisferio.position.set(0, 320, 0);
      this.luzesGroup.add(this.luzHemisferio);
    }

    // 3. Sol Direcional (Key Light) argênteo suave — 0.90 em vez de 1.35 para não queimar o solo
    this.luzSolar = new THREE.DirectionalLight(0xdbe4ee, 0.90);
    this.luzSolar.position.set(200, 360, 180);
    this.luzSolar.castShadow = true;

    const ehToque = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    const tamSombra = ehToque ? 1024 : 2048;
    this.luzSolar.shadow.mapSize.width = tamSombra;
    this.luzSolar.shadow.mapSize.height = tamSombra;
    this.luzSolar.shadow.camera.near = 50;
    this.luzSolar.shadow.camera.far = 1000;
    const d = 350;
    this.luzSolar.shadow.camera.left = -d;
    this.luzSolar.shadow.camera.right = d;
    this.luzSolar.shadow.camera.top = d;
    this.luzSolar.shadow.camera.bottom = -d;
    this.luzSolar.shadow.bias = -0.0004;
    if ("normalBias" in this.luzSolar.shadow) {
      this.luzSolar.shadow.normalBias = 0.02;
    }
    this.luzesGroup.add(this.luzSolar);

    // 4. Luz de Preenchimento Noturna (Azul crepuscular profundo e atenuado, sem tingimento ciano saturado)
    this.fillLight = new THREE.DirectionalLight(0x1e3a5f, 0.16);
    this.fillLight.position.set(-250, 120, -150);
    this.luzesGroup.add(this.fillLight);

    // 5. Contraluz Botânica de Silhueta (Esmeralda florestal escuro, acentuando copas)
    this.rimLight = new THREE.DirectionalLight(0x164e3b, 0.20);
    this.rimLight.position.set(-180, 160, -220);
    this.luzesGroup.add(this.rimLight);

    // 6. Baliza Focal Central Rúnica (Foco contido a 0.45, sem inundar a vila)
    this.pontoLuzMarcante = new THREE.PointLight(0xf59e0b, 0.45, 90, 2.0);
    this.pontoLuzMarcante.position.set(0, 32, 0);
    this.pontoLuzMarcante.castShadow = false;
    this.luzesGroup.add(this.pontoLuzMarcante);

    // 7. Núcleo Rúnico Físico Flutuante da Baliza
    this.beaconGroup = new THREE.Group();
    this.beaconGroup.position.set(0, 32, 0);

    const coreGeom = new THREE.OctahedronGeometry(2.4, 0);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const coreMesh = new THREE.Mesh(coreGeom, coreMat);
    this.beaconGroup.add(coreMesh);

    const haloGeom = new THREE.RingGeometry(3.6, 4.6, 24);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65
    });
    const haloMesh = new THREE.Mesh(haloGeom, haloMat);
    haloMesh.rotation.x = Math.PI / 2;
    this.beaconGroup.add(haloMesh);
    this.luzesGroup.add(this.beaconGroup);

    // 8. Pool de 4 PointLights secundárias (sem sombras) para altares e rituais que não tenham infraLuz
    this.luzesEmanacaoPool = [];
    for (let i = 0; i < 4; i++) {
      const pt = new THREE.PointLight(0xf59e0b, 0, 60, 2.0);
      pt.castShadow = false;
      this.luzesGroup.add(pt);
      this.luzesEmanacaoPool.push(pt);
    }

    if (this.scene && typeof this.scene.add === 'function') {
      this.scene.add(this.luzesGroup);
    }
    this.isInitialized = true;
  }

  /**
   * Gera ou recupera uma textura procedural com decaimento quadrático suave para halos
   * @param {number} corHex Cor em formato hexadecimal
   */
  _obterTexturaHalo(corHex) {
    if (this._haloTextureCache.has(corHex)) {
      return this._haloTextureCache.get(corHex);
    }
    if (typeof document === "undefined" || !THREE.CanvasTexture) return null;

    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const c = new THREE.Color(corHex);
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);

    // Gradiente suave com queda orgânica, evitando picos brancos no centro
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.60)`);
    grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, 0.30)`);
    grad.addColorStop(0.70, `rgba(${r}, ${g}, ${b}, 0.08)`);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const tex = new THREE.CanvasTexture(canvas);
    this._haloTextureCache.set(corHex, tex);
    return tex;
  }

  /**
   * Converte string de cor (hex, rgb, rgba) para número hexadecimal
   */
  _parseColorHex(corStr) {
    if (!corStr) return 0xf59e0b;
    if (corStr.startsWith("#")) return parseInt(corStr.slice(1), 16);
    const m = corStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (m) {
      return (parseInt(m[1]) << 16) | (parseInt(m[2]) << 8) | parseInt(m[3]);
    }
    return 0xf59e0b;
  }

  /**
   * Anexa uma fonte de luz física calibrada, halo suave e ember a um edifício 3D
   * Garante exatamente 1 PointLight física por estrutura, sem duplicações cegas
   */
  attachStructureLight(key, obj3D, objetoId, def, gx, gy) {
    if (!def || !def.luz || !obj3D) return;

    // Se já existe luz cadastrada nesta célula, descarta a anterior
    this.detachStructureLight(key);

    const tipoLuz = def.tipoLuz || (def.cat === "magic" ? "magico" : (objetoId === "lantern" || objetoId === "post_lantern" ? "luminaria" : "magico"));
    const [offsetX, offsetY, raioOriginal, corStr] = def.luz;
    const corHex = this._parseColorHex(corStr);

    const raioMundo = Math.min(Math.max(raioOriginal * 0.75, 20), 44);
    const lx = offsetX * 0.35;
    const alturaLuz = Math.min(Math.max(-offsetY * 0.45, 8), 22);

    // 1. Halo de Rebatimento no Solo em NormalBlending com opacidade moderada
    let haloMesh = null;
    const tex = this._obterTexturaHalo(corHex);
    if (tex) {
      if (!this._haloGeom) {
        this._haloGeom = new THREE.PlaneGeometry(1, 1);
        this._haloGeom.rotateX(-Math.PI / 2);
      }
      const haloMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        blending: THREE.NormalBlending, // Previne saturação para branco estourado
        depthWrite: false,
        opacity: tipoLuz === "luminaria" ? 0.28 : 0.22
      });
      haloMesh = new THREE.Mesh(this._haloGeom, haloMat);
      haloMesh.position.set(0, 0.28, 0);
      haloMesh.scale.set(raioMundo * 1.15, 1, raioMundo * 1.15);
      obj3D.add(haloMesh);
    }

    // 2. Núcleo Físico Incandescente (Ember)
    if (!this._emberGeom) {
      this._emberGeom = new THREE.OctahedronGeometry(0.85, 1);
    }
    const emberMat = new THREE.MeshBasicMaterial({
      color: 0xffedd5,
      transparent: true,
      opacity: 0.88
    });
    const emberMesh = new THREE.Mesh(this._emberGeom, emberMat);
    emberMesh.position.set(lx, alturaLuz, 0);
    obj3D.add(emberMesh);

    // 3. Halo Volumétrico do Bulbo sutil
    let bulbHaloMesh = null;
    if (tex && this._haloGeom) {
      const bulbHaloMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.32,
        side: THREE.DoubleSide
      });
      bulbHaloMesh = new THREE.Mesh(this._haloGeom, bulbHaloMat);
      bulbHaloMesh.position.set(lx, alturaLuz, 0);
      bulbHaloMesh.scale.set(4.2, 1, 4.2);
      obj3D.add(bulbHaloMesh);
    }

    // 4. PointLight Física Única e Calibrada (Atenuação quadrática decay = 2.0, sem superexposição)
    const alcanceFisico = Math.min(Math.max(raioMundo * 3.1, 48), 82);
    const baseInt = tipoLuz === "luminaria" ? 1.6 : (tipoLuz === "vigilia" ? 1.5 : 1.35);
    const pointLight = new THREE.PointLight(corHex, baseInt, alcanceFisico, 2.0);
    pointLight.position.set(lx, alturaLuz, 0);
    pointLight.castShadow = false;
    obj3D.add(pointLight);

    const phase = (gx * 37 + gy * 71) % 12;
    this.infraLuzes.set(key, {
      light: pointLight,
      halo: haloMesh,
      ember: emberMesh,
      bulbHalo: bulbHaloMesh,
      corHex,
      baseIntensity: baseInt,
      baseOpacity: tipoLuz === "luminaria" ? 0.28 : 0.22,
      phase,
      tipoLuz,
      objetoId,
      gx,
      gy,
      notificacaoAte: 0,
      notificacaoCor: 0
    });
  }

  /**
   * Desanexa e purga recursos de luz de uma estrutura demolida ou realocada
   */
  detachStructureLight(key) {
    const item = this.infraLuzes.get(key);
    if (!item) return;

    if (item.light && item.light.parent) item.light.parent.remove(item.light);
    if (item.halo && item.halo.parent) {
      item.halo.parent.remove(item.halo);
      if (item.halo.material) item.halo.material.dispose();
    }
    if (item.ember && item.ember.parent) {
      item.ember.parent.remove(item.ember);
      if (item.ember.material) item.ember.material.dispose();
    }
    if (item.bulbHalo && item.bulbHalo.parent) {
      item.bulbHalo.parent.remove(item.bulbHalo);
      if (item.bulbHalo.material) item.bulbHalo.material.dispose();
    }
    this.infraLuzes.delete(key);
  }

  /**
   * Sincroniza luzes de emanação secundárias evitando colisão com infraLuzes
   */
  syncEmanationLights(edificioMeshes, gridToWorldFn, CATALOGO) {
    if (!this.luzesEmanacaoPool || this.luzesEmanacaoPool.length === 0) return;
    let slot = 0;
    const maxSlots = this.luzesEmanacaoPool.length;

    for (const [, mesh] of edificioMeshes.entries()) {
      if (slot >= maxSlots) break;
      const gx = mesh.userData?.gx;
      const gy = mesh.userData?.gy;
      const id = mesh.userData?.objetoId;
      if (gx == null || gy == null || !id) continue;

      // Se a estrutura já tem uma PointLight própria em infraLuzes, NÃO duplica!
      const key = `${gx},${gy}`;
      if (this.infraLuzes.has(key)) continue;

      // Evita o exato centro onde já repousa a baliza principal
      if (gx === 12 && gy === 12) continue;

      const def = CATALOGO ? CATALOGO[id] : null;
      if (!def || !def.luz) continue;

      const pt = this.luzesEmanacaoPool[slot++];
      const wpos = gridToWorldFn(gx, gy, 0);
      pt.position.set(wpos.x, wpos.y + 14, wpos.z);

      const corStr = String(def.luz[3] || "");
      let hexCor = 0xf59e0b;
      if (corStr.includes("220,38,38") || corStr.includes("244,63,94")) hexCor = 0xef4444;
      else if (corStr.includes("192,132,252") || corStr.includes("168,85,247") || corStr.includes("147,51,234")) hexCor = 0xa855f7;
      else if (corStr.includes("34,211,238") || corStr.includes("56,189,248")) hexCor = 0x38bdf8;
      else if (corStr.includes("74,222,128")) hexCor = 0x4ade80;

      pt.color.setHex(hexCor);
      pt.intensity = 0.65;
      pt.distance = 48;
      pt.visible = true;
    }

    for (let i = slot; i < maxSlots; i++) {
      const pt = this.luzesEmanacaoPool[i];
      pt.visible = false;
      pt.intensity = 0;
    }
  }

  /**
   * Atualização contínua do ciclo cósmico e flickering de tochas
   */
  update(passo, modoNoite, opacidadeNoite, sunAngle) {
    if (!this.isInitialized) return;
    this.tempo += passo;

    const nightFactor = opacidadeNoite > 0 ? Math.min(1.0, opacidadeNoite / 0.56) : (modoNoite ? 1.0 : 0.0);

    // 1. Exposição física balanceada: 0.95 no dia pleno até 1.25 na noite densa para realçar luminárias
    if (this.renderer && "toneMappingExposure" in this.renderer) {
      this.renderer.toneMappingExposure = 0.95 + nightFactor * 0.30;
    }

    // 2. Sol e Luar Direcional
    if (this.luzSolar) {
      const sx = Math.sin(sunAngle) * 280;
      const sz = Math.cos(sunAngle) * 280;
      this.luzSolar.position.set(sx, modoNoite ? 95 : 360, sz);

      if (this.luzSolar.color && this.luzSolar.color.setHex) {
        this.luzSolar.color.setHex(modoNoite ? 0x4b6cb7 : 0xdbe4ee);
      }
      this.luzSolar.intensity = modoNoite ? 0.16 : 0.90;

      if (this.rimLight) {
        this.rimLight.position.set(-sx * 0.75, 160, -sz * 0.75);
        this.rimLight.color.setHex(modoNoite ? 0x6366f1 : 0x164e3b);
        this.rimLight.intensity = modoNoite ? 0.14 : 0.20;
      }
    }

    // 3. Luz Hemisférica
    if (this.luzHemisferio) {
      this.luzHemisferio.color.setHex(modoNoite ? 0x0f172a : 0x64748b);
      if (this.luzHemisferio.groundColor) {
        this.luzHemisferio.groundColor.setHex(modoNoite ? 0x030712 : 0x07110c);
      }
      this.luzHemisferio.intensity = modoNoite ? 0.10 : 0.22;
    }

    // 4. Luz Ambiente
    if (this.luzAmbiente) {
      this.luzAmbiente.color.setHex(modoNoite ? 0x080e1a : 0x1a2233);
      this.luzAmbiente.intensity = modoNoite ? 0.06 : 0.18;
    }

    // 5. Baliza Rúnica Central Pulsante
    if (this.pontoLuzMarcante) {
      const pulse = Math.sin(this.tempo * 2.2);
      this.pontoLuzMarcante.intensity = (modoNoite ? 0.75 : 0.45) + pulse * 0.08;

      if (this.beaconGroup) {
        this.beaconGroup.rotation.y += 0.8 * passo;
        this.beaconGroup.position.y = 32 + pulse * 1.0;
      }
    }

    // 6. Atualização Orgânica das Luzes de Infraestrutura (Tochas, Lanternas, Altares)
    if (this.infraLuzes.size > 0) {
      const agoraMs = typeof performance !== "undefined" ? performance.now() : Date.now();

      this.infraLuzes.forEach((item) => {
        const osc = Math.sin(this.tempo * 5.2 + item.phase) * 0.08 + Math.cos(this.tempo * 2.3 + item.phase) * 0.04;
        const tipo = item.tipoLuz || "magico";

        const temNotificacao = item.notificacaoAte > agoraMs;
        const fatorNotificacao = temNotificacao ? Math.min(1.0, (item.notificacaoAte - agoraMs) / 1000) : 0;
        const pulsoNotificacao = temNotificacao ? Math.sin(this.tempo * 14.0) * 0.25 + 0.75 : 0;

        let multIntensidade = 0;
        let multOpacidade = 0;
        let emberVisivel = true;

        if (tipo === "luminaria") {
          // Lanternas públicas acendem no crepúsculo
          if (nightFactor <= 0.05 && !temNotificacao) {
            multIntensidade = 0;
            multOpacidade = 0;
            emberVisivel = false;
          } else {
            multIntensidade = (nightFactor * 2.2) + (fatorNotificacao * pulsoNotificacao * 1.8);
            multOpacidade = (nightFactor * 1.55) + (fatorNotificacao * 0.45);
            emberVisivel = true;
          }
        } else if (tipo === "magico") {
          // Efeitos Mágicos e Altares: Brilho arcano contido de dia (0.45), firme à noite (1.65)
          const baseDia = 0.45;
          const boostNoite = nightFactor * 1.65;
          multIntensidade = (baseDia + boostNoite) + (fatorNotificacao * pulsoNotificacao * 2.2);
          multOpacidade = (0.5 + nightFactor * 0.95) + (fatorNotificacao * 0.5);
          emberVisivel = true;
        } else if (tipo === "vigilia") {
          const baseDia = 0.25;
          const boostNoite = nightFactor * 1.95;
          multIntensidade = (baseDia + boostNoite) + (fatorNotificacao * pulsoNotificacao * 1.8);
          multOpacidade = (0.35 + nightFactor * 1.1) + (fatorNotificacao * 0.4);
          emberVisivel = true;
        } else if (tipo === "trono") {
          const baseDia = 0.6;
          const boostNoite = nightFactor * 1.65;
          multIntensidade = (baseDia + boostNoite) + (fatorNotificacao * pulsoNotificacao * 1.6);
          multOpacidade = (0.65 + nightFactor * 0.8) + (fatorNotificacao * 0.35);
          emberVisivel = true;
        }

        // Aplica na PointLight física
        if (item.light) {
          const finalIntensity = multIntensidade * (item.baseIntensity + osc);
          item.light.intensity = finalIntensity;
          item.light.visible = finalIntensity > 0.02;

          if (temNotificacao && item.notificacaoCor) {
            item.light.color.setHex(item.notificacaoCor);
          } else if (item.corHex) {
            item.light.color.setHex(item.corHex);
          }
        }

        // Aplica no Halo suave de solo
        if (item.halo && item.halo.material) {
          const finalOp = Math.min(0.65, multOpacidade * (item.baseOpacity + osc * 0.10));
          item.halo.material.opacity = finalOp;
          item.halo.visible = finalOp > 0.02;
        }

        // Aplica no Ember
        if (item.ember) {
          item.ember.visible = emberVisivel && multIntensidade > 0.04;
          if (item.ember.visible) {
            const sEmber = (0.80 + (modoNoite ? 0.20 : 0) + (temNotificacao ? pulsoNotificacao * 0.3 : 0)) + osc * 0.15;
            item.ember.scale.set(sEmber, sEmber, sEmber);
          }
        }

        // Aplica no Halo Volumétrico do bulbo
        if (item.bulbHalo && item.bulbHalo.material) {
          const finalBulbOp = Math.min(0.55, multOpacidade * (0.35 + osc * 0.10));
          item.bulbHalo.material.opacity = finalBulbOp;
          item.bulbHalo.visible = finalBulbOp > 0.02;
        }
      });
    }
  }

  /**
   * Destrói e limpa todas as luzes e recursos gráficos
   */
  dispose() {
    for (const key of Array.from(this.infraLuzes.keys())) {
      this.detachStructureLight(key);
    }
    this.infraLuzes.clear();

    if (this.luzesGroup && this.luzesGroup.parent) {
      this.luzesGroup.parent.remove(this.luzesGroup);
    }

    this._haloTextureCache.forEach((tex) => {
      if (tex && tex.dispose) tex.dispose();
    });
    this._haloTextureCache.clear();

    if (this._haloGeom) {
      this._haloGeom.dispose();
      this._haloGeom = null;
    }
    if (this._emberGeom) {
      this._emberGeom.dispose();
      this._emberGeom = null;
    }

    this.isInitialized = false;
  }
}
