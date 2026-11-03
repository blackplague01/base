/**
 * FILE STORE · O PORTAL DE ARQUIVOS DO VAZIO
 * Gerencia acesso à pasta local via File System Access API ou Fallback Input.
 * Suporta leitura, exclusão física no disco, e detecção de texturas complementares.
 */

export class FileStore {
  constructor() {
    this.directoryHandle = null;
    this.fileHandles = new Map(); // path/name -> FileSystemFileHandle
    this.fileBlobs = new Map();   // path/name -> File/Blob
    this.textureBlobs = new Map(); // filename.png -> Blob
    this.remoteUrls = new Map();   // path/name -> HTTP URL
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

    await this._scanDirectoryRecursive(this.directoryHandle, '');
    return {
      folderName: this.folderName,
      fbxCount: this.fileHandles.size,
      textureCount: this.textureBlobs.size
    };
  }

  /**
   * Varre o diretório e indexa arquivos FBX e Texturas
   */
  async _scanDirectoryRecursive(dirHandle, currentPath) {
    for await (const entry of dirHandle.values()) {
      const relPath = currentPath ? `${currentPath}/${entry.name}` : entry.name;
      if (entry.kind === 'file') {
        const lower = entry.name.toLowerCase();
        if (lower.endsWith('.fbx')) {
          this.fileHandles.set(relPath, entry);
        } else if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.tga')) {
          const file = await entry.getFile();
          this.textureBlobs.set(entry.name.toLowerCase(), file);
          if (!this.activeTextureURL) {
            this.activeTextureURL = URL.createObjectURL(file);
          }
        }
      } else if (entry.kind === 'directory') {
        // Varre subdiretórios (ex: fbx/, textures/)
        await this._scanDirectoryRecursive(entry, relPath);
      }
    }
  }

  /**
   * Processa arquivos selecionados via fallback <input type="file" multiple webkitdirectory>
   * ou Drag & Drop
   */
  loadFromFilesList(fileList) {
    this.directoryHandle = null;
    this.fileHandles.clear();
    this.fileBlobs.clear();
    this.textureBlobs.clear();

    let folderDetected = '';
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const name = file.webkitRelativePath || file.name;
      const lower = file.name.toLowerCase();

      if (!folderDetected && file.webkitRelativePath) {
        folderDetected = file.webkitRelativePath.split('/')[0];
      }

      if (lower.endsWith('.fbx')) {
        this.fileBlobs.set(name, file);
      } else if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.tga')) {
        this.textureBlobs.set(file.name.toLowerCase(), file);
        if (!this.activeTextureURL) {
          this.activeTextureURL = URL.createObjectURL(file);
        }
      }
    }

    this.folderName = folderDetected || 'Arquivos Carregados';
    return {
      folderName: this.folderName,
      fbxCount: this.fileBlobs.size,
      textureCount: this.textureBlobs.size
    };
  }

  /**
   * Carrega o ArrayBuffer de um arquivo FBX específico (Local ou Remoto)
   */
  async getFBXArrayBuffer(filePath) {
    if (this.remoteUrls && this.remoteUrls.has(filePath)) {
      const url = this.remoteUrls.get(filePath);
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ao carregar modelo remoto: ${filePath}`);
      }
      return await res.arrayBuffer();
    }

    if (this.fileHandles.has(filePath)) {
      const handle = this.fileHandles.get(filePath);
      const file = await handle.getFile();
      return await file.arrayBuffer();
    }

    if (this.fileBlobs.has(filePath)) {
      const file = this.fileBlobs.get(filePath);
      return await file.arrayBuffer();
    }

    throw new Error(`Arquivo não encontrado no armazém: ${filePath}`);
  }

  /**
   * Carrega manifesto de modelos do servidor remoto
   */
  async loadFromManifest(manifestUrl, baseUrl = '') {
    this.directoryHandle = null;
    this.fileHandles.clear();
    this.fileBlobs.clear();
    this.remoteUrls.clear();
    this.folderName = 'Biblioteca Necro (128 FBX)';

    const res = await fetch(manifestUrl);
    if (!res.ok) throw new Error(`Falha ao carregar manifesto: HTTP ${res.status}`);
    const data = await res.json();

    const fileEntries = [];
    if (Array.isArray(data)) {
      for (const item of data) {
        const nome = item.novo || item.nomeCanonico || item.nome;
        if (nome) {
          const url = `${baseUrl}${nome}`;
          this.remoteUrls.set(nome, url);
          fileEntries.push({ path: nome, size: item.tamanhoBytes || 25000 });
        }
      }
    } else {
      for (const [orig, item] of Object.entries(data)) {
        const nome = (item && item.novo) ? item.novo : orig;
        const url = `${baseUrl}${nome}`;
        this.remoteUrls.set(nome, url);
        fileEntries.push({
          path: nome,
          size: (item && item.tamanhoBytes) ? item.tamanhoBytes : 25000
        });
      }
    }

    return {
      folderName: this.folderName,
      fileEntries,
      fbxCount: fileEntries.length
    };
  }

  /**
   * Retorna o File/Blob real de um caminho
   */
  async getFileObject(filePath) {
    if (this.fileHandles.has(filePath)) {
      const handle = this.fileHandles.get(filePath);
      return await handle.getFile();
    }
    if (this.fileBlobs.has(filePath)) {
      return this.fileBlobs.get(filePath);
    }
    return null;
  }

  /**
   * Deleta fisicamente o arquivo do disco rígido se houver DirectoryHandle
   */
  async deleteFilePermanently(filePath) {
    if (this.directoryHandle && this.fileHandles.has(filePath)) {
      const handle = this.fileHandles.get(filePath);
      if (typeof handle.remove === 'function') {
        await handle.remove();
      } else {
        // Fallback: removeEntry a partir da pasta raiz ou pai
        const parts = filePath.split('/');
        const fileName = parts.pop();
        let targetDir = this.directoryHandle;
        for (const dirName of parts) {
          targetDir = await targetDir.getDirectoryHandle(dirName);
        }
        await targetDir.removeEntry(fileName);
      }
      this.fileHandles.delete(filePath);
      return { success: true, mode: 'disk' };
    }

    // Se estiver em modo blob de formulário, remove apenas da memória
    if (this.fileBlobs.has(filePath)) {
      this.fileBlobs.delete(filePath);
      return { success: true, mode: 'memory' };
    }

    throw new Error(`Não foi possível remover ${filePath}: arquivo não existe`);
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
