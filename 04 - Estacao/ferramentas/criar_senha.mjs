// criar_senha.mjs — cria a senha de uma raiz do FTP da Raven.
// Escreve o hash (scrypt com sal) no ficheiro indicado; a senha sai no stdout UMA vez.
// Uso: node criar_senha.mjs ~/raven/docs.senha.json
import fs from 'node:fs';
import crypto from 'node:crypto';

const alvo = process.argv[2];
if (!alvo) {
  console.error('falta o caminho do ficheiro de senha');
  process.exit(2);
}

const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem I, O, 0, 1
const bloco = (n) => Array.from({ length: n }, () => alfabeto[crypto.randomInt(alfabeto.length)]).join('');
const senha = `${bloco(4)}-${bloco(4)}-${bloco(4)}`;
const salt = crypto.randomBytes(16).toString('hex');
const hash = crypto.scryptSync(senha, salt, 32).toString('hex');

fs.writeFileSync(alvo, JSON.stringify({ salt, hash, criado_em: new Date().toISOString() }, null, 2));
fs.chmodSync(alvo, 0o600);
console.log(senha);
