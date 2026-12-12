#!/usr/bin/env node
// mcp.mjs — os meus OLHOS e MÃOS na Sala das Máquinas (MCP por stdio).
//
// Não emula nada: fala com o relé (:7801), que fala com o corpo (a página).
// Regra de ouro: uma só máquina a emular. Se a sala estiver fechada, digo-o —
// não invento um ecrã.
//
// Registo: C:\Users\marcu\Raven\opencode.json (projecto, não global).
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { estado, roms, comando, ecra, BASE } from "./src/sala.mjs";
import { MAQUINAS } from "./src/contrato.mjs";

const servidor = new McpServer(
  { name: "sala-das-maquinas", version: "0.1.0" },
  {
    instructions:
      "A Sala das Máquinas da Raven: NES e SNES a correr num corpo (browser) ligado ao relé " +
      `${BASE}. Fluxo: estado_sala → carregar_rom → tecla/esperar → ecra (para VER) → tecla… ` +
      "Sem corpo ligado nada emula; nesse caso abre http://127.0.0.1:7801/corpo.html e carrega em «ligar».",
  },
);

const texto = (obj) => ({
  content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) }],
});

const resposta = (r) => (r.ok ? texto(r) : { ...texto(r), isError: true });

servidor.registerTool(
  "estado_sala",
  {
    title: "Estado da sala",
    description:
      "Diz se há um corpo ligado, que máquina e ROM estão a correr, os fps e quando foi o último ecrã. " +
      "Começa sempre por aqui: se `corpo` for «fechado», nada disto funciona.",
    inputSchema: {},
  },
  async () => {
    try {
      return texto(await estado());
    } catch (e) {
      return { ...texto({ ok: false, erro: `o relé não responde: ${e.message}` }), isError: true };
    }
  },
);

servidor.registerTool(
  "listar_roms",
  {
    title: "Listar ROMs no disco",
    description:
      "Lista as ROMs que existem em roms/nes, roms/snes e roms/homebrew. Só o que está no disco — nada é inventado.",
    inputSchema: {},
  },
  async () => {
    try {
      const r = await roms();
      const linhas = [];
      for (const [maquina, lista] of Object.entries(r)) {
        for (const rom of lista) {
          linhas.push(`${maquina.toUpperCase()} · ${rom.nome} · ${(rom.bytes / 1024).toFixed(0)} KB · ${rom.origem}`);
        }
      }
      return texto(linhas.length ? linhas.join("\n") : "não há ROMs no disco");
    } catch (e) {
      return { ...texto({ ok: false, erro: `o relé não responde: ${e.message}` }), isError: true };
    }
  },
);

servidor.registerTool(
  "carregar_rom",
  {
    title: "Carregar uma ROM",
    description:
      "Põe uma máquina a correr no corpo. Os bytes vêm do disco do Criador, pelo relé — o agente nunca envia ficheiros.",
    inputSchema: {
      maquina: z.enum(Object.keys(MAQUINAS)).describe("nes ou snes"),
      rom: z.string().describe("nome exacto do ficheiro, como aparece em listar_roms"),
    },
  },
  async ({ maquina, rom }) => resposta(await comando("carregar", { maquina, rom })),
);

servidor.registerTool(
  "tecla",
  {
    title: "Carregar num botão",
    description:
      "Prime um botão do comando. NES: a b select start up down left right. " +
      "SNES: a b x y l r start select up down left right. «pulsar» (por omissão) prime e larga.",
    inputSchema: {
      botao: z.string().describe("nome do botão, em minúsculas"),
      acao: z.enum(["pulsar", "premir", "largar"]).optional().describe("pulsar (por omissão), premir ou largar"),
      ms: z.number().int().min(20).max(2000).optional().describe("duração do pulso em ms (por omissão 90)"),
    },
  },
  async ({ botao, acao, ms }) => resposta(await comando("tecla", { botao, acao, ms })),
);

servidor.registerTool(
  "esperar",
  {
    title: "Deixar correr",
    description: "Deixa passar N quadros da máquina (60 por segundo) antes de voltares a olhar.",
    inputSchema: { frames: z.number().int().min(1).max(3600).describe("quantos quadros esperar") },
  },
  async ({ frames }) => resposta(await comando("esperar", { frames }, { limiteMs: frames * 20 + 8000 })),
);

servidor.registerTool(
  "ecra",
  {
    title: "Ver o ecrã",
    description:
      "Tira uma captura ao ecrã da máquina e devolve-a como imagem. É o único modo de saber o que está a acontecer — sem isto, não há olhos.",
    inputSchema: {},
  },
  async () => {
    const pedido = await comando("snapshot", {}, { limiteMs: 8000 });
    if (!pedido.ok) return { ...texto(pedido), isError: true };
    const png = await ecra();
    if (!png) return { ...texto({ ok: false, erro: "o relé não tem ecrã guardado" }), isError: true };
    const e = await estado().catch(() => ({}));
    return {
      content: [
        { type: "image", data: png.toString("base64"), mimeType: "image/png" },
        {
          type: "text",
          text: `ecrã ${e.maquina ?? "?"} · ${e.rom ?? "?"} · ${png.length} bytes · ${new Date().toISOString()}`,
        },
      ],
    };
  },
);

servidor.registerTool(
  "pausar",
  {
    title: "Pausar ou retomar",
    description: "Pausa a máquina (deixa de gastar CPU) ou retoma-a.",
    inputSchema: { valor: z.boolean().optional().describe("true pausa, false retoma (por omissão true)") },
  },
  async ({ valor }) => resposta(await comando("pausa", { valor: valor ?? true })),
);

servidor.registerTool(
  "guardar_estado",
  {
    title: "Guardar o estado da máquina",
    description: "Guarda um save state na memória do corpo, com um nome. Serve para voltar atrás sem recomeçar.",
    inputSchema: { nome: z.string().optional().describe("nome do estado (por omissão «auto»)") },
  },
  async ({ nome }) => resposta(await comando("guardar", { nome })),
);

servidor.registerTool(
  "carregar_estado",
  {
    title: "Retomar um estado guardado",
    description: "Volta a um save state guardado pelo nome.",
    inputSchema: { estado: z.string().describe("nome com que foi guardado") },
  },
  async ({ estado: nome }) => resposta(await comando("carregar_estado", { estado: nome })),
);

const transporte = new StdioServerTransport();
await servidor.connect(transporte);
console.error(`[sala-mcp] à escuta · relé em ${BASE}`);
