// =============================================================================
// 🩸 MALICE STUDIO · StageViewport3D (Three.js r128 Orbital Stage)
// Véu entre Mundos: renders ONLY the 3D world (GLB actors, lights, fog, ash).
// =============================================================================

const DEFAULT_PARAMETRIC = Object.freeze({
  paranoia: 0.35, escassez: 0.5, estranheza: 0.25, pressao_acustica: 0.4, profundidade_poco: 1
});
const ASH_COUNT = 260;
const ASH_RADIUS = 5.4;
const ASH_HEIGHT = 4.6;

function clamp(v, min, max) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
}

function disposeObject3D(root) {
  if (!root) return;
  root.traverse((node) => {
    if (node.geometry?.dispose) node.geometry.dispose();
    if (!node.material) return;
    for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!mat) continue;
      for (const val of Object.values(mat)) if (val?.isTexture) val.dispose?.();
      mat.dispose?.();
    }
  });
}

export class StageViewport3D {
  constructor({ host, registry, api }) {
    if (!host) throw new Error('StageViewport3D requires a valid host element.');
    if (!window.THREE) throw new Error('Global THREE (r128) is not loaded.');

    this.host = host;
    this.registry = registry;
    this.api = api;
    this._disposed = false;
    this._rafId = 0;
    this._unsubs = [];
    this._loadToken = 0;
    this._actorRoot = this._mixer = this._activeAction = null;
    this._clips = [];
    this._activeClipName = '';
    this._lastBroadcastTs = 0;
    this._animState = { paused: false, loop: true, speed: 1.0 };
    this._options = { autoRotate: false, wireframe: false, showGrid: true };
    this._parametric = { ...DEFAULT_PARAMETRIC };
    this._atmo = { sodiumIntensity: 2.3, crimsonIntensity: 1.65, flickerDepth: 0.08, flickerFreq: 6, ashSpeed: 0.24, ashSwirl: 0.25 };

    const THREE = window.THREE;
    this._defaultCamPos = new THREE.Vector3(2.3, 1.8, 3.4);
    this._defaultTarget = new THREE.Vector3(0, 0.95, 0);

    this._initScene();
    this._initEnvironmentAndLights();
    this._initAshParticles();
    this._bindEvents();
    this._applyParametricField(this._parametric);
    this._handleResize();

    this._resizeObserver = new ResizeObserver(() => this._handleResize());
    this._resizeObserver.observe(this.host);
    this._clock = new THREE.Clock();
    this._elapsed = 0;
    this._animate = this._animate.bind(this);
    this._rafId = requestAnimationFrame(this._animate);
  }

  _initScene() {
    const THREE = window.THREE;
    const w = Math.max(this.host.clientWidth || 1, 1);
    const h = Math.max(this.host.clientHeight || 1, 1);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c0d13);
    this.scene.fog = new THREE.FogExp2(0x0c0d13, 0.068);
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.05, 120);
    this.camera.position.copy(this._defaultCamPos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    Object.assign(this.renderer, { outputEncoding: THREE.sRGBEncoding, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.host.innerHTML = '';
    this.host.appendChild(this.renderer.domElement);

    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, {
      enableDamping: true, dampingFactor: 0.07, minDistance: 0.7, maxDistance: 16, maxPolarAngle: Math.PI * 0.495
    });
    this.controls.target.copy(this._defaultTarget);
    this.controls.update();
    this.loader = new THREE.GLTFLoader();
  }

  _initEnvironmentAndLights() {
    const THREE = window.THREE;
    this._floor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 64),
      new THREE.MeshStandardMaterial({ color: 0x101119, roughness: 0.92, metalness: 0.08 })
    );
    this._floor.rotation.x = -Math.PI / 2;
    this._floor.receiveShadow = true;

    this._grid = new THREE.GridHelper(16, 16, 0x4b3a22, 0x1e2130);
    this._grid.position.y = 0.003;

    this._ritualRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 0.96, 64),
      new THREE.MeshBasicMaterial({ color: 0xd93842, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
    );
    this._ritualRing.rotation.x = -Math.PI / 2;
    this._ritualRing.position.y = 0.006;

    this._ambientLight = new THREE.AmbientLight(0x2a2d3d, 0.55);
    this._hemiLight = new THREE.HemisphereLight(0x6b604e, 0x12131d, 0.48);

    this._sodiumLight = new THREE.SpotLight(0xf2a849, 2.3, 24, Math.PI * 0.3, 0.58, 1.3);
    this._sodiumLight.position.set(2.8, 5.2, 3.2);
    this._sodiumLight.castShadow = true;
    this._sodiumLight.shadow.mapSize.set(1024, 1024);
    this._sodiumLight.shadow.bias = -0.0004;
    this._sodiumLight.target.position.set(0, 0.9, 0);

    this._crimsonRim = new THREE.PointLight(0xd93842, 1.65, 14, 1.6);
    this._crimsonRim.position.set(-2.6, 2.2, -2.5);
    this._abyssFill = new THREE.PointLight(0x3a486e, 0.45, 12, 1.8);
    this._abyssFill.position.set(0.4, 0.35, -1.8);

    this.scene.add(
      this._floor, this._grid, this._ritualRing, this._ambientLight, this._hemiLight,
      this._sodiumLight, this._sodiumLight.target, this._crimsonRim, this._abyssFill
    );
  }

  _initAshParticles() {
    const THREE = window.THREE;
    const pos = new Float32Array(ASH_COUNT * 3);
    this._ashSeeds = new Float32Array(ASH_COUNT * 2);
    for (let i = 0; i < ASH_COUNT; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.45 + Math.sqrt(Math.random()) * ASH_RADIUS;
      pos.set([Math.cos(a) * r, Math.random() * ASH_HEIGHT, Math.sin(a) * r], i * 3);
      this._ashSeeds.set([Math.random() * Math.PI * 2, 0.5 + Math.random() * 0.9], i * 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this._ashPoints = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xd6c7b2, size: 0.042, sizeAttenuation: true,
      transparent: true, opacity: 0.52, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    this.scene.add(this._ashPoints);
  }

  _bindEvents() {
    if (!this.registry) return;
    this._unsubs.push(
      this.registry.on('actor:selected', (p) => this.loadActor(p?.actor || p)),
      this.registry.on('stage:playAnimation', (p) => this._handlePlayAnimation(p || {})),
      this.registry.on('stage:seekAnimation', (p) => this._handleSeekAnimation(p || {})),
      this.registry.on('stage:resetCamera', () => this.resetCamera()),
      this.registry.on('stage:setOptions', (p) => this._handleSetOptions(p || {})),
      this.registry.on('campaign:parametricChanged', (p) => {
        const field = p?.parametricField || p;
        if (field && typeof field === 'object') this._applyParametricField(field);
      })
    );
  }

  _resolveModelUrl(actor) {
    if (!actor) return '';
    if (actor.modelPath) {
      if (typeof this.api?.getAssetUrl === 'function') return this.api.getAssetUrl(actor.modelPath);
      if (typeof this.api?.assetUrl === 'function') return this.api.assetUrl(actor.modelPath);
    }
    return actor.modelUrl || '';
  }

  loadActor(actor) {
    if (this._disposed) return;
    const url = this._resolveModelUrl(actor);
    const token = ++this._loadToken;
    if (!url) {
      this._disposeCurrentActor();
      this.registry.emit('stage:animationsLoaded', { animations: [], active: '', actor });
      this.registry.emit('stage:error', { message: 'Ator sem caminho de modelo .glb associado.', actor });
      return;
    }

    this.registry.emit('stage:loading', { actor, url });
    this.loader.load(
      url,
      (gltf) => (this._disposed || token !== this._loadToken ? disposeObject3D(gltf.scene) : this._mountLoadedModel(gltf, actor)),
      undefined,
      (error) => {
        if (this._disposed || token !== this._loadToken) return;
        this._disposeCurrentActor();
        this.registry.emit('stage:animationsLoaded', { animations: [], active: '', actor });
        this.registry.emit('stage:error', { message: `Falha ao carregar modelo 3D: ${actor.modelPath || url}`, error, actor });
      }
    );
  }

  _mountLoadedModel(gltf, actor) {
    const THREE = window.THREE;
    this._disposeCurrentActor();
    const root = new THREE.Group();
    root.name = `actor_${actor?.id || 'model'}`;
    const model = gltf.scene;

    model.traverse((c) => {
      if (!c.isMesh) return;
      c.castShadow = true;
      c.receiveShadow = true;
      for (const m of Array.isArray(c.material) ? c.material : [c.material]) {
        if (m && 'wireframe' in m) m.wireframe = this._options.wireframe;
      }
    });

    root.add(model);
    this.scene.add(root);
    root.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(model);
    if (!box.isEmpty()) {
      const center = box.getCenter(new THREE.Vector3());
      model.position.set(model.position.x - center.x, model.position.y - box.min.y, model.position.z - center.z);
    }
    root.updateMatrixWorld(true);
    this._actorRoot = root;
    this._frameBoundingBox(new THREE.Box3().setFromObject(root));

    this._clips = Array.isArray(gltf.animations) ? gltf.animations : [];
    if (this._clips.length > 0) {
      this._mixer = new THREE.AnimationMixer(model);
      const preferred = this._selectInitialClip(this._clips);
      this._playClipByName(preferred.name, { speed: this._animState.speed, loop: this._animState.loop, paused: false });
    }

    const animations = this._clips.map((c) => ({ name: c.name, duration: Number(c.duration.toFixed(3)) }));
    this.registry.emit('stage:animationsLoaded', { animations, active: this._activeClipName, actor });
    this.registry.emit('stage:actorLoaded', { actor, clipCount: animations.length });
    this._broadcastAnimationTime(true);
  }

  _selectInitialClip(clips) {
    if (!Array.isArray(clips) || clips.length === 0) return null;
    const norm = (c) => String(c?.name || '').trim().toLowerCase();
    const isDeath = (c) => /(?:^|[^a-z])(death|die|dead)(?:[^a-z]|$)/i.test(norm(c));
    return (
      clips.find((c) => norm(c) === 'idle') ||
      clips.find((c) => norm(c) === 'idle_nervous') ||
      clips.find((c) => /idle/i.test(norm(c)) && !isDeath(c)) ||
      clips.find((c) => norm(c) === 'walk') ||
      clips.find((c) => /walk/i.test(norm(c)) && !isDeath(c)) ||
      clips.find((c) => !isDeath(c)) ||
      clips[0]
    );
  }

  _frameBoundingBox(box) {
    const THREE = window.THREE;
    if (!box || box.isEmpty()) {
      this._defaultTarget.set(0, 0.95, 0);
      this._defaultCamPos.set(2.3, 1.8, 3.4);
      return this.resetCamera();
    }
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.8);
    const dist = clamp((maxDim / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2))) * 1.48, 1.5, 11);

    this._defaultTarget.set(0, Math.max(center.y, 0.45), 0);
    this._defaultCamPos.set(dist * 0.54, Math.max(size.y * 0.72, 1.05), dist * 0.88);
    this.controls.minDistance = Math.max(0.55, maxDim * 0.35);
    this.controls.maxDistance = Math.max(12, maxDim * 6.5);
    this.resetCamera();
  }

  resetCamera() {
    if (!this.camera || !this.controls) return;
    this.camera.position.copy(this._defaultCamPos);
    this.controls.target.copy(this._defaultTarget);
    this.controls.update();
  }

  _playClipByName(name, opts = {}) {
    const THREE = window.THREE;
    if (!this._mixer || this._clips.length === 0) return;
    const clip = this._clips.find((c) => c.name === name) || this._clips[0];
    if (!clip) return;

    const next = this._mixer.clipAction(clip);
    const loop = opts.loop !== undefined ? Boolean(opts.loop) : this._animState.loop;
    const speed = opts.speed !== undefined ? clamp(opts.speed, 0.05, 4) : this._animState.speed;
    const paused = opts.paused !== undefined ? Boolean(opts.paused) : this._animState.paused;
    this._animState = { loop, speed, paused };

    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    next.timeScale = speed;
    if (this._activeAction !== next) {
      next.reset();
      next.play();
      if (this._activeAction) this._activeAction.crossFadeTo(next, 0.18, false);
    }
    next.paused = paused;
    this._activeAction = next;
    this._activeClipName = clip.name;
    this._mixer.update(0);
  }

  _handlePlayAnimation({ name, speed, loop, paused }) {
    const THREE = window.THREE;
    if (!this._mixer || this._clips.length === 0) return;
    if ((name && name !== this._activeClipName) || !this._activeAction) {
      this._playClipByName(name || this._clips[0].name, { speed, loop, paused });
      return this._broadcastAnimationTime(true);
    }
    if (loop !== undefined) {
      this._animState.loop = Boolean(loop);
      this._activeAction.setLoop(this._animState.loop ? THREE.LoopRepeat : THREE.LoopOnce, this._animState.loop ? Infinity : 1);
      this._activeAction.clampWhenFinished = !this._animState.loop;
    }
    if (speed !== undefined) {
      this._animState.speed = clamp(speed, 0.05, 4);
      this._activeAction.timeScale = this._animState.speed;
    }
    if (paused !== undefined) {
      this._animState.paused = Boolean(paused);
      const dur = this._activeAction.getClip().duration;
      if (!this._animState.paused && !this._animState.loop && dur > 0 && this._activeAction.time >= dur - 0.001) {
        this._activeAction.reset();
      }
      this._activeAction.paused = this._animState.paused;
    }
    this._broadcastAnimationTime(true);
  }

  _handleSeekAnimation({ progress, time }) {
    if (!this._mixer || !this._activeAction) return;
    const dur = this._activeAction.getClip().duration || 0;
    if (dur <= 0) return;
    const wasPaused = this._activeAction.paused;
    this._activeAction.paused = false;
    this._activeAction.time = time !== undefined ? clamp(time, 0, dur) : clamp(progress, 0, 1) * dur;
    this._mixer.update(0);
    this._activeAction.paused = wasPaused;
    this._broadcastAnimationTime(true);
  }

  _handleSetOptions({ autoRotate, wireframe, showGrid }) {
    if (autoRotate !== undefined) {
      this._options.autoRotate = Boolean(autoRotate);
      this.controls.autoRotate = this._options.autoRotate;
      this.controls.autoRotateSpeed = 1.4;
    }
    if (showGrid !== undefined) {
      this._options.showGrid = Boolean(showGrid);
      this._grid.visible = this._options.showGrid;
    }
    if (wireframe !== undefined) {
      this._options.wireframe = Boolean(wireframe);
      this._actorRoot?.traverse((c) => {
        if (!c.isMesh || !c.material) return;
        for (const m of Array.isArray(c.material) ? c.material : [c.material]) {
          if ('wireframe' in m) m.wireframe = this._options.wireframe;
        }
      });
    }
  }

  _applyParametricField(field) {
    const THREE = window.THREE;
    const paranoia = clamp(field.paranoia ?? this._parametric.paranoia, 0, 1);
    const escassez = clamp(field.escassez ?? this._parametric.escassez, 0, 1);
    const estranheza = clamp(field.estranheza ?? this._parametric.estranheza, 0, 1);
    const pressao = clamp(field.pressao_acustica ?? this._parametric.pressao_acustica, 0, 1);
    const poco = clamp(field.profundidade_poco ?? this._parametric.profundidade_poco, 0, 12);
    const pocoNorm = poco / 12;
    this._parametric = { paranoia, escassez, estranheza, pressao_acustica: pressao, profundidade_poco: poco };

    const fogColor = new THREE.Color(0x0c0d13).lerp(new THREE.Color(0x2a1d11), escassez * 0.42)
      .lerp(new THREE.Color(0x260c14), (paranoia * 0.55 + estranheza * 0.45) * 0.65).lerp(new THREE.Color(0x090b16), pocoNorm * 0.4);
    this.scene.fog.color.copy(fogColor);
    this.scene.background.copy(fogColor);
    this.scene.fog.density = 0.044 + paranoia * 0.048 + estranheza * 0.036 + pocoNorm * 0.034;

    this._sodiumLight.color.setHSL(clamp(0.095 - paranoia * 0.035 + estranheza * 0.025, 0.03, 0.16), clamp(0.72 + escassez * 0.2, 0.4, 1), clamp(0.62 - pocoNorm * 0.14, 0.35, 0.72));
    this._atmo = {
      sodiumIntensity: 2.65 - escassez * 0.75 - pocoNorm * 0.45,
      flickerDepth: 0.05 + pressao * 0.42 + paranoia * 0.22,
      flickerFreq: 4.5 + pressao * 14.0 + estranheza * 6.0,
      crimsonIntensity: 1.05 + paranoia * 2.25 + estranheza * 1.15,
      ashSpeed: 0.14 + pressao * 0.68 + estranheza * 0.52,
      ashSwirl: 0.15 + estranheza * 0.9 + paranoia * 0.45
    };
    this._crimsonRim.color.setHSL(0.985 - estranheza * 0.09, 0.78 + paranoia * 0.2, 0.52);
    this._abyssFill.intensity = 0.3 + pocoNorm * 1.35 + estranheza * 0.4;
    this._ritualRing.material.opacity = 0.2 + paranoia * 0.45 + estranheza * 0.2;
    this._ashPoints.material.color.setHex(0xd6c7b2).lerp(new THREE.Color(0xff5e66), paranoia * 0.55 + estranheza * 0.3);
    this._ashPoints.material.opacity = 0.32 + estranheza * 0.36 + paranoia * 0.22;
    this.renderer.toneMappingExposure = 1.12 - pocoNorm * 0.2 - escassez * 0.1;
  }

  _updateAshAndLighting(dt) {
    this._elapsed += dt;
    const t = this._elapsed;
    const f = this._atmo.flickerFreq;
    const wave = Math.sin(t * f) * 0.55 + Math.sin(t * f * 2.37 + 1.3) * 0.3 + Math.sin(t * f * 5.13) * 0.15;
    this._sodiumLight.intensity = this._atmo.sodiumIntensity * Math.max(0.28, 1 - Math.max(0, wave) * this._atmo.flickerDepth);
    this._crimsonRim.intensity = this._atmo.crimsonIntensity * (1 + Math.sin(t * (1.8 + this._parametric.paranoia * 3.5)) * (0.08 + this._parametric.paranoia * 0.18));

    const posAttr = this._ashPoints.geometry.getAttribute('position');
    const arr = posAttr.array;
    for (let i = 0; i < ASH_COUNT; i++) {
      const idx = i * 3;
      const phase = this._ashSeeds[i * 2];
      arr[idx] += Math.sin(t * 0.7 + phase) * this._atmo.ashSwirl * dt * 0.45;
      arr[idx + 1] += this._atmo.ashSpeed * this._ashSeeds[i * 2 + 1] * dt;
      arr[idx + 2] += Math.cos(t * 0.63 + phase) * this._atmo.ashSwirl * dt * 0.45;
      if (arr[idx + 1] > ASH_HEIGHT) {
        const a = Math.random() * Math.PI * 2;
        const r = 0.45 + Math.sqrt(Math.random()) * ASH_RADIUS;
        arr.set([Math.cos(a) * r, 0.04, Math.sin(a) * r], idx);
      }
    }
    posAttr.needsUpdate = true;
  }

  _broadcastAnimationTime(force = false) {
    if (!this.registry || !this._activeAction) return;
    const now = performance.now();
    if (!force && now - this._lastBroadcastTs < 50) return;
    this._lastBroadcastTs = now;
    const duration = this._activeAction.getClip().duration || 0;
    const rawTime = this._activeAction.time || 0;
    const currentTime = duration > 0
      ? (this._animState.loop ? (rawTime % duration) : clamp(rawTime, 0, duration))
      : 0;
    this.registry.emit('stage:animationTime', {
      name: this._activeClipName, currentTime, duration,
      progress: duration > 0 ? clamp(currentTime / duration, 0, 1) : 0,
      paused: this._animState.paused, speed: this._animState.speed, loop: this._animState.loop
    });
  }

  _handleResize() {
    if (this._disposed || !this.host || !this.renderer || !this.camera) return;
    const w = Math.max(this.host.clientWidth || 1, 1);
    const h = Math.max(this.host.clientHeight || 1, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _animate() {
    if (this._disposed) return;
    this._rafId = requestAnimationFrame(this._animate);
    const dt = Math.min(this._clock.getDelta(), 0.1);
    if (this._mixer) {
      this._mixer.update(dt);
      this._broadcastAnimationTime(false);
    }
    this._updateAshAndLighting(dt);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  _disposeCurrentActor() {
    if (this._mixer) {
      const root = this._mixer.getRoot();
      this._mixer.stopAllAction();
      if (root) this._mixer.uncacheRoot(root);
      this._mixer = null;
    }
    this._clips = [];
    this._activeAction = null;
    this._activeClipName = '';
    if (!this._actorRoot) return;
    this.scene.remove(this._actorRoot);
    disposeObject3D(this._actorRoot);
    this._actorRoot = null;
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._rafId = 0;
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    this._unsubs.forEach((u) => u?.());
    this._unsubs = [];
    this._disposeCurrentActor();
    for (const obj of [this._floor, this._grid, this._ritualRing, this._ashPoints]) {
      if (obj) { this.scene.remove(obj); disposeObject3D(obj); }
    }
    this._floor = this._grid = this._ritualRing = this._ashPoints = null;
    this._sodiumLight?.shadow?.map?.dispose();
    this.scene?.clear();
    this.controls?.dispose();
    this.controls = null;
    this.renderer?.dispose();
    this.renderer?.domElement?.parentNode?.removeChild(this.renderer.domElement);
    this.renderer = null;
  }
}

export default StageViewport3D;
