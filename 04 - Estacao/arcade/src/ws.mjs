// ws.mjs — WebSocket mínimo (RFC 6455), sem dependências.
// Só o que a sala precisa: texto em JSON, ping/pong, fecho, fragmentação.
// Um servidor de WS a sério é um projecto; isto é a fatia que usamos —
// e por isso é pequena, legível e testada no relé.
import crypto from "node:crypto";

const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const LIMITE_BYTES = 32 * 1024 * 1024; // 32 MB: uma captura em base64 cabe folgada

const OP = { continuacao: 0x0, texto: 0x1, binario: 0x2, fecho: 0x8, ping: 0x9, pong: 0xa };

function aceite(chave) {
  return crypto.createHash("sha1").update(chave + GUID).digest("base64");
}

/** Monta um frame de servidor (sem máscara, como manda a norma). */
function frame(opcode, dados) {
  const carga = Buffer.isBuffer(dados) ? dados : Buffer.from(String(dados), "utf8");
  const n = carga.length;
  let cabeca;
  if (n < 126) {
    cabeca = Buffer.alloc(2);
    cabeca[1] = n;
  } else if (n < 65536) {
    cabeca = Buffer.alloc(4);
    cabeca[1] = 126;
    cabeca.writeUInt16BE(n, 2);
  } else {
    cabeca = Buffer.alloc(10);
    cabeca[1] = 127;
    cabeca.writeBigUInt64BE(BigInt(n), 2);
  }
  cabeca[0] = 0x80 | opcode;
  return Buffer.concat([cabeca, carga]);
}

/** Um canal: o que o resto do serviço vê de uma ligação. */
export class Canal {
  constructor(socket) {
    this.socket = socket;
    this.vivo = true;
    this.dados = {}; // espaço do chamador (papel, nome, etc.)
    this._ouvintes = { mensagem: [], fecho: [] };
    this._buf = Buffer.alloc(0);
    this._frag = null;
    this._opFrag = 0;

    socket.setNoDelay(true);
    socket.on("data", (b) => this._receber(b));
    socket.on("error", () => this.fechar(1006));
    socket.on("close", () => this._morrer());
  }

  on(evento, fn) {
    (this._ouvintes[evento] ||= []).push(fn);
    return this;
  }

  _emitir(evento, ...args) {
    for (const fn of this._ouvintes[evento] || []) {
      try {
        fn(...args);
      } catch (e) {
        console.error(`[ws] ouvinte ${evento} falhou:`, e.message);
      }
    }
  }

  enviar(obj) {
    if (!this.vivo) return false;
    try {
      this.socket.write(frame(OP.texto, typeof obj === "string" ? obj : JSON.stringify(obj)));
      return true;
    } catch {
      this.fechar(1011);
      return false;
    }
  }

  _receber(b) {
    this._buf = this._buf.length ? Buffer.concat([this._buf, b]) : b;
    while (this._buf.length >= 2) {
      const b0 = this._buf[0];
      const b1 = this._buf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const mascarado = (b1 & 0x80) !== 0;
      let n = b1 & 0x7f;
      let off = 2;

      if (n === 126) {
        if (this._buf.length < 4) return;
        n = this._buf.readUInt16BE(2);
        off = 4;
      } else if (n === 127) {
        if (this._buf.length < 10) return;
        const grande = this._buf.readBigUInt64BE(2);
        if (grande > BigInt(LIMITE_BYTES)) return this.fechar(1009);
        n = Number(grande);
        off = 10;
      }
      if (n > LIMITE_BYTES) return this.fechar(1009);
      // Um cliente TEM de mascarar (RFC 6455 §5.1).
      if (!mascarado) return this.fechar(1002);

      if (this._buf.length < off + 4 + n) return; // ainda não chegou tudo
      const chave = this._buf.subarray(off, off + 4);
      off += 4;
      const carga = Buffer.allocUnsafe(n);
      for (let i = 0; i < n; i++) carga[i] = this._buf[off + i] ^ chave[i & 3];
      this._buf = this._buf.subarray(off + n);

      if (opcode === OP.ping) {
        this._escreverFrame(OP.pong, carga);
        continue;
      }
      if (opcode === OP.pong) continue;
      if (opcode === OP.fecho) {
        this._escreverFrame(OP.fecho, carga.subarray(0, 2));
        this.fechar(1000);
        return;
      }
      if (opcode === OP.continuacao) {
        if (!this._frag) return this.fechar(1002);
        this._frag = Buffer.concat([this._frag, carga]);
        if (fin) this._entregar(this._opFrag, this._frag);
        continue;
      }
      if (!fin) {
        this._frag = carga;
        this._opFrag = opcode;
        continue;
      }
      this._entregar(opcode, carga);
    }
  }

  _escreverFrame(opcode, dados) {
    if (!this.vivo) return;
    try {
      this.socket.write(frame(opcode, dados));
    } catch {
      this.fechar(1011);
    }
  }

  _entregar(opcode, carga) {
    this._frag = null;
    if (opcode !== OP.texto) return; // binário não é usado: a sala fala JSON
    let obj;
    try {
      obj = JSON.parse(carga.toString("utf8"));
    } catch {
      this.enviar({ tipo: "erro", motivo: "mensagem não é JSON" });
      return;
    }
    this._emitir("mensagem", obj, this);
  }

  fechar(codigo = 1000) {
    if (!this.vivo) return;
    const c = Buffer.alloc(2);
    c.writeUInt16BE(codigo, 0);
    this._escreverFrame(OP.fecho, c);
    this.vivo = false;
    try {
      this.socket.end();
    } catch {
      /* já fechado */
    }
    // Se o par está congelado (bfcache) o FIN não chega a sair: a força resolve.
    const t = setTimeout(() => {
      try { this.socket.destroy(); } catch { /* já ido */ }
    }, 1500);
    t.unref?.();
    this._morrer();
  }

  _morrer() {
    if (this.dados._morto) return;
    this.dados._morto = true;
    this.vivo = false;
    this._emitir("fecho", this);
  }
}

/**
 * Prende os canais WebSocket ao servidor HTTP.
 * `rotas` é um mapa caminho → função(canal, pedido).
 */
export function prender(servidorHttp, rotas) {
  servidorHttp.on("upgrade", (req, socket, head) => {
    const caminho = new URL(req.url, "http://x").pathname;
    const fn = rotas[caminho];
    const chave = req.headers["sec-websocket-key"];
    if (!fn || req.headers.upgrade?.toLowerCase() !== "websocket" || !chave) {
      socket.write("HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
    const cabecalhos = [
      "HTTP/1.1 101 Switching Protocols",
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Accept: ${aceite(chave)}`,
      "\r\n",
    ].join("\r\n");
    socket.write(cabecalhos);
    if (head && head.length) socket.unshift(head);
    const canal = new Canal(socket);
    try {
      fn(canal, req);
    } catch (e) {
      console.error("[ws] rota falhou:", e.message);
      canal.fechar(1011);
    }
  });
}
