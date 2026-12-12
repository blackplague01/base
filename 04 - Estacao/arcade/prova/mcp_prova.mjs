// mcp_prova.mjs — a prova de F3: eu, pelo protocolo, a ver e a mexer a máquina.
// Fala com mcp.mjs por stdio, exactamente como o TUI e a consola falam.
//
//   node prova/mcp_prova.mjs
//
// Sai 0 só se todas as asserções passarem. Guarda a imagem em out/mcp_ecra.png.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

let falhas = 0;
const ok = (cond, texto, extra = "") => {
  console.log(`${cond ? "  ok  " : " FALHA"} · ${texto}${extra ? ` — ${extra}` : ""}`);
  if (!cond) falhas++;
};

const ds = (r) => r?.content?.find((c) => c.type === "text")?.text ?? "";
const j = (r) => {
  try { return JSON.parse(ds(r)); } catch { return null; }
};

const transporte = new StdioClientTransport({
  command: process.execPath,
  args: [path.join(RAIZ, "mcp.mjs")],
  cwd: RAIZ,
  stderr: "pipe",
});
const cliente = new Client({ name: "prova-raven", version: "0.0.1" });
await cliente.connect(transporte);

try {
  const lista = await cliente.listTools();
  const nomes = lista.tools.map((t) => t.name).sort();
  ok(nomes.length >= 9, "o servidor declara as ferramentas", nomes.join(", "));
  for (const esperada of ["ecra", "tecla", "carregar_rom", "estado_sala", "listar_roms"]) {
    ok(nomes.includes(esperada), `…inclui «${esperada}»`);
  }

  const e1 = j(await cliente.callTool({ name: "estado_sala", arguments: {} }));
  ok(e1?.corpo === "aberto", "a sala está aberta (corpo ligado)", `corpo=${e1?.corpo}`);
  ok(e1?.porta === 7801, "e é o relé da casa", `porta=${e1?.porta}`);

  const roms = ds(await cliente.callTool({ name: "listar_roms", arguments: {} }));
  ok(/Beetlejuice/.test(roms), "vê as ROMs do Criador");
  ok(/raven_teste\.nes/.test(roms), "e a ROM da casa");

  const carga = j(await cliente.callTool({
    name: "carregar_rom",
    arguments: { maquina: "nes", rom: "Beetlejuice (USA).nes" },
  }));
  ok(carga?.ok === true, "carregou o Beetlejuice pelo protocolo", JSON.stringify(carga));

  const espera = j(await cliente.callTool({ name: "esperar", arguments: { frames: 240 } }));
  ok(espera?.ok === true, "deixou correr 240 quadros", `quadros=${espera?.quadros}`);

  const tela = await cliente.callTool({ name: "ecra", arguments: {} });
  const imagem = tela.content?.find((c) => c.type === "image");
  ok(!!imagem, "o ecra devolveu uma imagem");
  const bytes = Buffer.from(imagem?.data ?? "", "base64");
  ok(bytes.length > 2000, "com tamanho de imagem a sério", `${bytes.length} bytes`);
  ok(bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "e é mesmo PNG");
  const alvo = path.join(RAIZ, "out", "mcp_ecra.png");
  fs.writeFileSync(alvo, bytes);
  ok(fs.existsSync(alvo), "guardada em disco", alvo);

  const tecla = j(await cliente.callTool({ name: "tecla", arguments: { botao: "start" } }));
  ok(tecla?.ok === true, "pressionou start (as mãos obedecem)");

  const pausa = j(await cliente.callTool({ name: "pausar", arguments: { valor: true } }));
  ok(pausa?.ok === true, "pausou a máquina", `pausado=${pausa?.pausado}`);
  const retomar = j(await cliente.callTool({ name: "pausar", arguments: { valor: false } }));
  ok(retomar?.ok === true && retomar?.pausado === false, "e retomou");

  const guardar = j(await cliente.callTool({ name: "guardar_estado", arguments: { nome: "prova" } }));
  ok(guardar?.ok === true, "guardou um estado", `bytes=${guardar?.bytes}`);
  const voltar = j(await cliente.callTool({ name: "carregar_estado", arguments: { estado: "prova" } }));
  ok(voltar?.ok === true, "e voltou a ele");

  // Um erro honesto: rom que não existe.
  const falta = await cliente.callTool({ name: "carregar_rom", arguments: { maquina: "nes", rom: "nao_existe.nes" } });
  const jf = j(falta);
  ok(jf?.ok === false && /não encontrada/.test(jf?.erro || ""), "uma rom inexistente é recusada com motivo", jf?.erro);
} catch (e) {
  console.error(`\n EXPLODIU · ${e.stack || e.message}`);
  falhas++;
} finally {
  await cliente.close();
}

console.log(`\n${falhas === 0 ? "PASSOU" : `FALHOU (${falhas})`} — prova do MCP da sala`);
process.exit(falhas === 0 ? 0 : 1);
