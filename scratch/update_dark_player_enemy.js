import fs from 'node:fs';

const filePath = 'apps/dark/js/main.js';
let content = fs.readFileSync(filePath, 'utf8');

// 1. Replace _loadPlayerCharacter
const oldLoadPlayerPattern = /async _loadPlayerCharacter\(playerGroup, placeholderGroup\) \{[\s\S]*?console\.log\('⚔️ \[DarkEngine\] Player FBX[\s\S]*?\}\s*catch \(e\) \{[\s\S]*?\}\s*\}/;

const newLoadPlayer = `async _loadPlayerCharacter(playerGroup, placeholderGroup) {
    if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader === 'undefined') return;
    try {
      const gltfLoader = new THREE.GLTFLoader();
      const modelCandidates = [
        './assets/models/dr_plague.glb',
        '../dark/assets/models/dr_plague.glb',
        'apps/dark/assets/models/dr_plague.glb'
      ];
      let gltf = null;
      for (const mUrl of modelCandidates) {
        try {
          gltf = await new Promise((resolve, reject) => {
            gltfLoader.load(mUrl, resolve, undefined, reject);
          });
          if (gltf) break;
        } catch (e) {}
      }
      if (!gltf) return;

      const model = gltf.scene || gltf.scenes[0];
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      let scale = 1.0;
      if (size.y > 10) scale = 0.01;
      else if (size.y > 0 && Math.abs(size.y - 1.80) > 0.3) scale = 1.80 / size.y;

      model.scale.set(scale, scale, scale);
      model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

      model.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });

      if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(model);
        this.player.mixer = mixer;
        this.player.actions = {};
        gltf.animations.forEach((clip) => {
          const name = clip.name.toLowerCase();
          const action = mixer.clipAction(clip);
          this.player.actions[name] = action;
          if (name.includes('idle')) this.player.actions['idle'] = action;
          if (name.includes('walk') || name.includes('run')) this.player.actions['walk'] = action;
          if (name.includes('attack')) this.player.actions['attack'] = action;
        });
        if (this.player.actions.idle) {
          this.player.actions.idle.play();
          this.player.currentAction = 'idle';
        }
      }

      if (placeholderGroup && placeholderGroup.parent) {
        placeholderGroup.parent.remove(placeholderGroup);
      }

      model.name = 'VisualModel_Dr_Plague';
      playerGroup.add(model);
      console.log('⚔️ [DarkEngine] Protagonista Dr. Plague acoplado com sucesso ao jogador!');
    } catch (e) {
      console.warn('[DarkEngine] Falha ao carregar Dr. Plague:', e);
    }
  }`;

if (oldLoadPlayerPattern.test(content)) {
  content = content.replace(oldLoadPlayerPattern, newLoadPlayer);
  console.log('Successfully replaced _loadPlayerCharacter');
} else {
  console.error('Could not find _loadPlayerCharacter pattern');
}

// 2. Replace spawnDynamicInfected
const oldSpawnInfectedPattern = /spawnDynamicInfected\(x, z, isRunner = false\) \{[\s\S]*?this\.targets\.push\(targetObj\);\s*return targetObj;\s*\}/;

const newSpawnInfected = `getCavaleiroNegroTemplate() {
    if (this._cavaleiroNegroTemplate) return Promise.resolve(this._cavaleiroNegroTemplate);
    if (this._cavaleiroLoadingPromise) return this._cavaleiroLoadingPromise;
    this._cavaleiroLoadingPromise = new Promise((resolve) => {
      if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader === 'undefined') {
        resolve(null);
        return;
      }
      const loader = new THREE.GLTFLoader();
      const urls = [
        './assets/models/cavaleiro_negro.glb',
        '../dark/assets/models/cavaleiro_negro.glb',
        'apps/dark/assets/models/cavaleiro_negro.glb'
      ];
      const tryLoad = (idx) => {
        if (idx >= urls.length) { resolve(null); return; }
        loader.load(urls[idx], (gltf) => {
          const sc = gltf.scene || gltf.scenes[0];
          sc.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(sc);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          let scaleFactor = 1.0;
          if (size.y > 10) scaleFactor = 0.01;
          else if (size.y > 0 && Math.abs(size.y - 1.85) > 0.4) scaleFactor = 1.85 / size.y;
          sc.scale.set(scaleFactor, scaleFactor, scaleFactor);
          sc.position.set(-center.x * scaleFactor, -box.min.y * scaleFactor, -center.z * scaleFactor);
          sc.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
            }
          });
          const wrapper = new THREE.Group();
          wrapper.add(sc);
          wrapper.userData = { animations: gltf.animations || [] };
          this._cavaleiroNegroTemplate = wrapper;
          resolve(wrapper);
        }, undefined, () => tryLoad(idx + 1));
      };
      tryLoad(0);
    });
    return this._cavaleiroLoadingPromise;
  }

  spawnDynamicInfected(x, z, isRunner = false) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    this.sceneNodesGroup.add(group);

    this.getCavaleiroNegroTemplate().then((tmpl) => {
      if (tmpl) {
        const cloned = tmpl.clone(true);
        if (isRunner) {
          cloned.traverse((c) => {
            if (c.isMesh && c.material) {
              c.material = c.material.clone();
              c.material.color.setHex(0xa82020);
            }
          });
          cloned.scale.multiplyScalar(0.92);
        }
        group.add(cloned);
      }
    });

    const targetObj = {
      mesh: group,
      hp: isRunner ? 4 : 7,
      maxHp: isRunner ? 4 : 7,
      alive: true,
      instanceId: \`cavaleiro_\${Date.now()}_\${Math.random().toString(36).substr(2, 4)}\`,
      modelId: 'cavaleiro_negro',
      name: isRunner ? 'Cavaleiro Negro Ágil' : 'Cavaleiro Negro Guarda',
      seen: true,
      state: 'PURSUIT',
      speed: isRunner ? 4.2 : 2.6,
      attackCooldown: 0,
      spawnPos: new THREE.Vector3(x, 0, z),
      investigatePos: this.player.position.clone(),
      runner: isRunner,
      mixer: null,
      actions: null,
      currentAnim: 'walk'
    };

    this.targets.push(targetObj);
    return targetObj;
  }`;

if (oldSpawnInfectedPattern.test(content)) {
  content = content.replace(oldSpawnInfectedPattern, newSpawnInfected);
  console.log('Successfully replaced spawnDynamicInfected');
} else {
  console.error('Could not find spawnDynamicInfected pattern');
}

fs.writeFileSync(filePath, content, 'utf8');
console.log('Finished updating apps/dark/js/main.js');
