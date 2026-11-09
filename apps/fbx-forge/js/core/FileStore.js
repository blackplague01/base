/**
 * FILE STORE · O PORTAL DE ARQUIVOS DO VAZIO
 * Gerencia acesso à pasta local via File System Access API ou Fallback Input.
 * Suporta leitura de FBX, GLB e GLTF, exclusão física no disco, e gravação direta do manifesto JSON.
 */

export class FileStore {
  constructor() {
    this.directoryHandle = null;
    this.fileHandles = new Map(); // path/name -> FileSystemFileHandle
    this.fileBlobs = new Map();   // path/name -> File/Blob
    this.textureBlobs = new Map(); // filename.png -> Blob
    this.activeTextureURL = null;
    this.folderName = '';
  }

  /**
   * Verifica se o navegador suporta a moderna File System Access API
   */
  hasNativeDirectoryAccess() {
    return typeof window.showDirectoryPicker === 'function';
  }

  /**
   * Abre o seletor nativo de diretório do sistema operacional
   */
  async openDirectoryPicker() {
    if (!this.hasNativeDirectoryAccess()) {
      throw new Error('File System Access API não é suportada neste navegador.');
    }

    try {
      this.directoryHandle = await window.showDirectoryPicker({
        mode: 'readwrite'
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        return null;
      }
      throw err;
    }

    this.folderName = this.directoryHandle.name;
    this.fileHandles.clear();
    this.fileBlobs.clear();
    this.textureBlobs.clear();
    this.activeTextureURL = null;

    await this._scanDirectoryRecursive(this.directoryHandle, '');
    return {
      folderName: this.folderName,
      modelCount: this.fileHandles.size,
      textureCount: this.textureBlobs.size
    };
  }

  /**
   * Varre o diretório e indexa arquivos 3D (FBX, GLB, GLTF), Billboards 2.5D (PNG, WebP) e Texturas
   */
  async _scanDirectoryRecursive(dirHandle, currentPath) {
    for await (const entry of dirHandle.values()) {
      const relPath = currentPath ? `${currentPath}/${entry.name}` : entry.name;
      if (entry.kind === 'file') {
        const lower = entry.name.toLowerCase();
        if (lower.endsWith('.fbx') || lower.endsWith('.glb') || lower.endsWith('.gltf') || lower.endsWith('.png') || lower.endsWith('.webp')) {
          this.fileHandles.set(relPath, entry);
        }
        if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.tga') || lower.endsWith('.webp')) {
          const file = await entry.getFile();
          this.textureBlobs.set(entry.name.toLowerCase(), file);
          if (!this.activeTextureURL) {
            this.activeTextureURL = URL.createObjectURL(file);
          }
        }
      } else if (entry.kind === 'directory') {
        // Varre subdiretórios hierarquicamente
        await this._scanDirectoryRecursive(entry, relPath);
      }
    }
  }

  /**
   * Processa arquivos selecionados via fallback <input type="file" multiple webkitdirectory>
   * ou Drag & Drop (aceita FBX, GLB, GLTF e Billboards PNG/WebP)
   */
  loadFromFilesList(fileList) {
    this.directoryHandle = null;
    this.fileHandles.clear();
    this.fileBlobs.clear();
    this.textureBlobs.clear();
    this.activeTextureURL = null;

    let folderDetected = '';
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const name = file.webkitRelativePath || file.name;
      const lower = file.name.toLowerCase();

      if (!folderDetected && file.webkitRelativePath) {
        folderDetected = file.webkitRelativePath.split('/')[0];
      }

      if (lower.endsWith('.fbx') || lower.endsWith('.glb') || lower.endsWith('.gltf') || lower.endsWith('.png') || lower.endsWith('.webp')) {
        this.fileBlobs.set(name, file);
      }
      if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.tga') || lower.endsWith('.webp')) {
        this.textureBlobs.set(file.name.toLowerCase(), file);
        if (!this.activeTextureURL) {
          this.activeTextureURL = URL.createObjectURL(file);
        }
      }
    }

    this.folderName = folderDetected || 'Arquivos Carregados';
    return {
      folderName: this.folderName,
      modelCount: this.fileBlobs.size,
      textureCount: this.textureBlobs.size
    };
  }

  /**
   * Carrega o ArrayBuffer de um arquivo 3D específico
   */
  async getModelArrayBuffer(filePath) {
    if (this.fileHandles.has(filePath)) {
      const handle = this.fileHandles.get(filePath);
      const file = await handle.getFile();
      return await file.arrayBuffer();
    }

    if (this.fileBlobs.has(filePath)) {
      const file = this.fileBlobs.get(filePath);
      return await file.arrayBuffer();
    }

    // Suporte a carregamento direto de URLs relativas ou remotas do ecossistema Void
    const isUrl = filePath.startsWith('http://') || filePath.startsWith('https://') || filePath.startsWith('/') || filePath.startsWith('../') || filePath.startsWith('./');
    const storedVer = (typeof localStorage !== 'undefined' && localStorage.getItem('necro_manifest_version')) || '2.4.1';
    const cacheVer = `?v=${storedVer}`;
    const baseToFetch = isUrl ? filePath : `./${filePath}`;
    const urlToFetch = baseToFetch.includes('?') ? baseToFetch : `${baseToFetch}${cacheVer}`;

    try {
      const resp = await fetch(urlToFetch, { cache: 'no-cache' });
      if (resp.ok) {
        const cType = resp.headers.get('content-type') || '';
        if (!cType.includes('text/html')) {
          return await resp.arrayBuffer();
        }
      }
    } catch (e) {}

    // Fallback especial para pacotes de Bioma (Ato 1 e Ato 2), Props, Cidades e Personagens caso o path seja relativo simples
    if (filePath.includes('.fbx') || filePath.includes('.glb') || filePath.includes('.gltf') || filePath.includes('.png') || filePath.includes('.webp')) {
      const baseName = filePath.split('/').pop();
      const possibleFallbackPaths = [
        `./data/${baseName}`,
        `data/${baseName}`,
        `/apps/fbx-forge/data/${baseName}`,
        `../dark/assets/models/${baseName}`,
        `/apps/dark/assets/models/${baseName}`,
        `apps/dark/assets/models/${baseName}`,
        `./assets/models/${baseName}`,
        `assets/models/${baseName}`,
        `../dungeon/assets/models/${baseName}`,
        `/apps/dungeon/assets/models/${baseName}`,
        `../town-builder/assets/packs/ato2_talho/interiores/${baseName}`,
        `/apps/town-builder/assets/packs/ato2_talho/interiores/${baseName}`,
        `http://192.168.15.42:8080/apps/town-builder/assets/packs/ato2_talho/interiores/${baseName}`,
        `../town-builder/assets/packs/ato1_floresta/infra/${baseName}`,
        `../town-builder/assets/packs/ato1_floresta/natureza/${baseName}`,
        `../town-builder/assets/packs/ato1_floresta/aderecos/${baseName}`,
        `../town-builder/assets/packs/ato1_floresta/vias/${baseName}`,
        `../town-builder/assets/packs/ato2_talho/infra/${baseName}`,
        `../town-builder/assets/packs/ato2_talho/aderecos/${baseName}`,
        `../town-builder/assets/characters/models/${baseName}`,
        `/apps/town-builder/assets/packs/ato1_floresta/natureza/${baseName}`,
        `./assets/${baseName}`,
        `/apps/fbx-forge/assets/${baseName}`
      ];

      for (const cand of possibleFallbackPaths) {
        try {
          const fallbackResp = await fetch(cand);
          if (fallbackResp.ok) {
            const cType = fallbackResp.headers.get('content-type') || '';
            if (!cType.includes('text/html')) {
              return await fallbackResp.arrayBuffer();
            }
          }
        } catch (e) {}
      }
    }

    throw new Error(`Arquivo não encontrado no armazém nem no servidor: ${filePath}`);
  }

  /**
   * Retorna o File/Blob real de um caminho
   */
  async getFileObject(filePath) {
    if (!filePath) return null;

    if (this.fileHandles.has(filePath)) {
      const handle = this.fileHandles.get(filePath);
      return await handle.getFile();
    }
    if (this.fileBlobs.has(filePath)) {
      return this.fileBlobs.get(filePath);
    }

    const baseName = filePath.split('/').pop().toLowerCase();
    for (const [key, blob] of this.fileBlobs.entries()) {
      if (key.toLowerCase() === baseName || key.toLowerCase().endsWith('/' + baseName)) {
        return blob;
      }
    }

    if (filePath.startsWith('http://') || filePath.startsWith('https://') || filePath.startsWith('/') || filePath.startsWith('../') || filePath.startsWith('./')) {
      try {
        const resp = await fetch(filePath);
        if (resp.ok) return await resp.blob();
      } catch (e) {}
    }

    // Tenta fetch relativo direto
    try {
      const resp = await fetch(`./${filePath}`);
      if (resp.ok) return await resp.blob();
    } catch (e) {}

    return null;
  }

  /**
   * Deleta fisicamente o arquivo do disco rígido se houver DirectoryHandle
   */
  async deleteFilePermanently(filePath) {
    if (this.directoryHandle && this.fileHandles.has(filePath)) {
      const handle = this.fileHandles.get(filePath);
      const parts = filePath.split('/');
      const fileName = parts.pop();
      let targetDir = this.directoryHandle;
      for (const dirName of parts) {
        targetDir = await targetDir.getDirectoryHandle(dirName);
      }

      if (typeof handle.remove === 'function') {
        await handle.remove();
      } else {
        await targetDir.removeEntry(fileName);
      }
      this.fileHandles.delete(filePath);

      // Cascata: purga arquivo .import companion se existir
      try {
        await targetDir.removeEntry(`${fileName}.import`);
        this.fileHandles.delete(`${filePath}.import`);
      } catch (e) {
        // Ignora se não houver arquivo .import
      }

      return { success: true, mode: 'disk' };
    }

    if (this.fileBlobs.has(filePath)) {
      this.fileBlobs.delete(filePath);
      this.fileBlobs.delete(`${filePath}.import`);
      return { success: true, mode: 'memory' };
    }

    throw new Error(`Não foi possível remover ${filePath}: arquivo não existe`);
  }

  /**
   * Envia e persiste um arquivo binário ou texto diretamente no servidor do Bastião (Macbunto)
   */
  async saveBufferToServer(bufferOrBlob, targetPath) {
    if (!targetPath) return false;

    let serverUrl = null;
    if (targetPath.startsWith('../town-builder/')) {
      serverUrl = '/apps/town-builder/' + targetPath.replace(/^\.\.\/town-builder\//, '');
    } else if (targetPath.startsWith('../')) {
      serverUrl = '/apps/' + targetPath.replace(/^\.\.\//, '');
    } else if (targetPath.startsWith('/apps/')) {
      serverUrl = targetPath;
    } else if (targetPath.startsWith('assets/packs/') || targetPath.startsWith('assets/characters/') || targetPath.startsWith('assets/models/')) {
      serverUrl = '/apps/town-builder/' + targetPath;
    } else if (targetPath.startsWith('assets/')) {
      serverUrl = '/apps/fbx-forge/' + targetPath;
    } else if (targetPath.startsWith('./')) {
      serverUrl = '/apps/fbx-forge/' + targetPath.replace('./', '');
    } else if (!targetPath.startsWith('http')) {
      const lower = targetPath.toLowerCase();
      const fileName = targetPath.split('/').pop();
      if (lower.includes('ato2') || lower.includes('nexus') || lower.includes('talho') || lower.includes('cripta') || lower.includes('carne') || lower.includes('coffin')) {
        const pasta = lower.includes('coffin') || lower.includes('arch') || lower.includes('adereco') ? 'aderecos' : 'infra';
        serverUrl = `/apps/town-builder/assets/packs/ato2_talho/${pasta}/${fileName}`;
      } else {
        const pasta = (lower.includes('arvore') || lower.includes('flora') || lower.includes('natureza') || lower.includes('tree') || lower.includes('folha') || lower.includes('pinheiro') || lower.includes('carvalho'))
          ? 'natureza'
          : (lower.includes('piso') || lower.includes('via') || lower.includes('estrada') || lower.includes('tabua'))
            ? 'vias'
            : (lower.includes('prop') || lower.includes('penedo') || lower.includes('rocha') || lower.includes('poste') || lower.includes('banco') || lower.includes('abobora') || lower.includes('cerca') || lower.includes('fence'))
              ? 'aderecos'
              : 'infra';
        serverUrl = `/apps/town-builder/assets/packs/ato1_floresta/${pasta}/${fileName}`;
      }
    }

    if (!serverUrl) return false;

    try {
      const resp = await fetch(serverUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: bufferOrBlob
      });
      if (resp.ok) {
        console.log(`[FileStore] Persistido com sucesso no Macbunto via HTTP PUT: ${serverUrl}`);
        return { ok: true, url: serverUrl };
      }
      return false;
    } catch (err) {
      console.warn('Falha na persistência via HTTP PUT:', err);
      return false;
    }
  }

  /**
   * Salva o manifesto_assets.json diretamente no diretório aberto do disco ou servidor
   */
  async saveManifestToDisk(manifestObject, fileName = 'manifesto_necro_void.json') {
    const jsonStr = JSON.stringify(manifestObject, null, 2);

    // 1. Tenta persistir no servidor Bastião
    let serverOk = false;
    try {
      const r1 = await fetch(`/apps/fbx-forge/data/${fileName}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: jsonStr
      });
      await fetch(`/apps/town-builder/js/data/${fileName}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: jsonStr
      }).catch(() => {});
      if (r1.ok) serverOk = true;
    } catch (e) {}

    // Dispara sinal assíncrono para o Town Builder (BroadcastChannel & localStorage)
    try {
      const channel = new BroadcastChannel('necro_void_sync');
      channel.postMessage({ type: 'MANIFEST_UPDATED', timestamp: Date.now() });
      channel.close();
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('necro_manifest_version', Date.now().toString());
      }
    } catch (e) {}

    // 2. Se tiver File System Handle aberto no disco local
    if (this.directoryHandle) {
      const fileHandle = await this.directoryHandle.getFileHandle(fileName, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(jsonStr);
      await writable.close();
      return { success: true, mode: 'disk', path: fileName, serverOk };
    }

    if (serverOk) {
      return { success: true, mode: 'disk', path: fileName, serverOk };
    }

    // Fallback: download no navegador
    const blob = new Blob([jsonStr], { type: 'application/json' });
    this.downloadBlob(blob, fileName);
    return { success: true, mode: 'download', path: fileName };
  }

  /**
   * Salva ou exporta um novo arquivo GLB no disco ou servidor
   */
  async saveGLBToDisk(blob, fileName = 'modelo_modificado.glb', targetPath = null) {
    this.fileBlobs.set(fileName, blob);
    this.fileBlobs.set(fileName.toLowerCase(), blob);

    // 1. Tenta gravar no servidor Bastião se caminho fornecido
    const savePath = targetPath || fileName;
    const serverOk = await this.saveBufferToServer(blob, savePath);

    if (this.directoryHandle) {
      try {
        const fileHandle = await this.directoryHandle.getFileHandle(fileName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(blob);
        await writable.close();
        this.fileHandles.set(fileName, fileHandle);
        return { success: true, mode: 'disk', fileName, serverOk };
      } catch (err) {
        console.warn('Fallback para download após erro em gravação de GLB:', err);
      }
    }

    if (!serverOk) {
      this.downloadBlob(blob, fileName);
      return { success: true, mode: 'download', fileName };
    }

    // Dispara sinal assíncrono de substituição de GLB
    try {
      const channel = new BroadcastChannel('necro_void_sync');
      const baseModelId = fileName.replace(/\.[^/.]+$/, '');
      channel.postMessage({ type: 'MANIFEST_UPDATED', evictModelId: baseModelId, timestamp: Date.now() });
      channel.close();
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('necro_manifest_version', Date.now().toString());
      }
    } catch (e) {}

    return { success: true, mode: 'disk', fileName, serverOk: true };
  }

  /**
   * Define manualmente uma textura complementar
   */
  setTextureFile(file) {
    if (this.activeTextureURL) {
      URL.revokeObjectURL(this.activeTextureURL);
    }
    this.activeTextureURL = URL.createObjectURL(file);
    return this.activeTextureURL;
  }

  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * Limpa recursos e URLs criadas
   */
  destroy() {
    if (this.activeTextureURL) {
      URL.revokeObjectURL(this.activeTextureURL);
      this.activeTextureURL = null;
    }
    this.fileHandles.clear();
    this.fileBlobs.clear();
    this.textureBlobs.clear();
    this.directoryHandle = null;
  }
}
