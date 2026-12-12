// ───────────────────────────────────────────────────────────────────────────
//  SUBSISTEMA DE APARÊNCIA & TEMAS DA RAVEN (Design System Dinâmico)
//
//  Governa:
//  - Modo do tema: Sistema, Claro, Escuro
//  - Nível de contraste: Padrão, Forte
//  - Presets de Dark Theme (Default Dark, Cyber-Gótico, OLED, Obsidian, etc.)
//  - Cores personalizadas: Background, Foreground (texto) e Accent (destaque)
//  - Injeção das variáveis CSS no :root com persistência em localStorage
// ───────────────────────────────────────────────────────────────────────────

export type ModoTema = "sistema" | "claro" | "escuro"
export type Contraste = "padrao" | "forte"

export type IdPreset =
  | "default-dark"
  | "cyber-gotico"
  | "abismo-oled"
  | "obsidian"
  | "ametista"
  | "esmeralda"
  | "personalizado"

export type CoresPreset = {
  fundo: string
  texto: string
  acento: string
}

export type InfoPreset = {
  id: IdPreset
  nome: string
  descricao: string
  cores: CoresPreset
}

export type ConfiguracaoAparencia = {
  modo: ModoTema
  contraste: Contraste
  preset: IdPreset
  cores: CoresPreset
}

export const CHAVE_STORAGE_TEMA = "raven.aparencia"

export const PRESETS_DARK: Record<IdPreset, InfoPreset> = {
  "default-dark": {
    id: "default-dark",
    nome: "Default Dark",
    descricao: "Preto neutro com texto puro e acento âmbar suave (#ffc799)",
    cores: {
      fundo: "#101010",
      texto: "#ffffff",
      acento: "#ffc799",
    },
  },
  "cyber-gotico": {
    id: "cyber-gotico",
    nome: "Cyber-Gótico Raven",
    descricao: "O tema clássico da Estação — azul-noite profundo e ouro alquímico",
    cores: {
      fundo: "#0c0d13",
      texto: "#d8d8e0",
      acento: "#c9a227",
    },
  },
  "abismo-oled": {
    id: "abismo-oled",
    nome: "Abismo OLED (Pitch Black)",
    descricao: "Preto absoluto para ecrãs OLED e contraste cirúrgico",
    cores: {
      fundo: "#000000",
      texto: "#f2f2f2",
      acento: "#e6a838",
    },
  },
  "obsidian": {
    id: "obsidian",
    nome: "Obsidian Slate",
    descricao: "Tons de ardósia espacial e azul ciano moderno",
    cores: {
      fundo: "#0e1117",
      texto: "#e6edf3",
      acento: "#58a6ff",
    },
  },
  "ametista": {
    id: "ametista",
    nome: "Catedral Ametista",
    descricao: "Púrpura arcana gótica com acento violeta radiante",
    cores: {
      fundo: "#0d0b14",
      texto: "#ece4f9",
      acento: "#a388e6",
    },
  },
  "esmeralda": {
    id: "esmeralda",
    nome: "Terminal Esmeralda",
    descricao: "Fundo floresta negra com verde fósforo de terminal",
    cores: {
      fundo: "#0a0d0a",
      texto: "#d4f7dc",
      acento: "#38ef7d",
    },
  },
  "personalizado": {
    id: "personalizado",
    nome: "Personalizado (Custom)",
    descricao: "Paleta livre ajustada pelo utilizador",
    cores: {
      fundo: "#101010",
      texto: "#ffffff",
      acento: "#ffc799",
    },
  },
}

export const CONFIGURACAO_PADRAO: ConfiguracaoAparencia = {
  modo: "escuro",
  contraste: "padrao",
  preset: "default-dark",
  cores: {
    fundo: PRESETS_DARK["default-dark"].cores.fundo,
    texto: PRESETS_DARK["default-dark"].cores.texto,
    acento: PRESETS_DARK["default-dark"].cores.acento,
  },
}

/** Ajusta o brilho de uma cor hexadecimal com clamping em [0, 255]. */
export function ajustarBrilho(hex: string, percentual: number): string {
  let c = hex.replace(/^#/, "")
  if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2]
  const num = parseInt(c, 16)
  if (isNaN(num)) return hex

  const delta = Math.round(255 * (percentual / 100))
  const r = Math.min(255, Math.max(0, (num >> 16) + delta))
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + delta))
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + delta))

  const rr = r.toString(16).padStart(2, "0")
  const gg = g.toString(16).padStart(2, "0")
  const bb = b.toString(16).padStart(2, "0")

  return `#${rr}${gg}${bb}`
}

/** Valida se uma string é um hex de 3 ou 6 caracteres válido. */
export function normalizarHex(hex: string, fallback: string): string {
  const limpo = hex.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(limpo)) return limpo.toLowerCase()
  if (/^#[0-9a-fA-F]{3}$/.test(limpo)) {
    const c = limpo.slice(1)
    return `#${c[0]}${c[0]}${c[1]}${c[1]}${c[2]}${c[2]}`.toLowerCase()
  }
  return fallback
}

/** Lê a configuração de aparência do localStorage ou devolve a padrão. */
export function carregarAparencia(): ConfiguracaoAparencia {
  if (typeof localStorage === "undefined") return { ...CONFIGURACAO_PADRAO }
  try {
    const raw = localStorage.getItem(CHAVE_STORAGE_TEMA)
    if (!raw) return { ...CONFIGURACAO_PADRAO }
    const parsed = JSON.parse(raw) as Partial<ConfiguracaoAparencia>

    const modo: ModoTema =
      parsed.modo === "sistema" || parsed.modo === "claro" || parsed.modo === "escuro"
        ? parsed.modo
        : CONFIGURACAO_PADRAO.modo

    const contraste: Contraste =
      parsed.contraste === "forte" ? "forte" : CONFIGURACAO_PADRAO.contraste

    const presetValido =
      parsed.preset && parsed.preset in PRESETS_DARK
        ? (parsed.preset as IdPreset)
        : CONFIGURACAO_PADRAO.preset

    const presetRef = PRESETS_DARK[presetValido]

    const fundo = normalizarHex(parsed.cores?.fundo || "", presetRef.cores.fundo)
    const texto = normalizarHex(parsed.cores?.texto || "", presetRef.cores.texto)
    const acento = normalizarHex(parsed.cores?.acento || "", presetRef.cores.acento)

    return {
      modo,
      contraste,
      preset: presetValido,
      cores: { fundo, texto, acento },
    }
  } catch {
    return { ...CONFIGURACAO_PADRAO }
  }
}

/** Salva a configuração no localStorage e espelha no servidor local (best-effort). */
export function guardarAparencia(config: ConfiguracaoAparencia): void {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(CHAVE_STORAGE_TEMA, JSON.stringify(config))
    } catch {
      // modo anónimo ou quota cheia: continua sem persistência persistente
    }
  }
  if (typeof fetch === "function" && typeof window !== "undefined") {
    const host = window.location.hostname
    if (["127.0.0.1", "localhost", "::1"].includes(host)) {
      void fetch("/api/atendimento/preferencias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aparencia: config }),
      }).catch(() => {})
    }
  }
}

/** Aplica as variáveis CSS e atributos HTML dinamicamente ao DOM. */
export function aplicarTema(config: ConfiguracaoAparencia): void {
  if (typeof document === "undefined") return

  const root = document.documentElement
  const ehClaro =
    config.modo === "claro" ||
    (config.modo === "sistema" &&
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: light)").matches)

  if (ehClaro) {
    root.style.setProperty("color-scheme", "light")
    root.style.setProperty("--fundo", "#f7f6f2")
    root.style.setProperty("--fundo2", "#ffffff")
    root.style.setProperty("--fundo3", "#ece9e0")
    root.style.setProperty(
      "--borda",
      config.contraste === "forte" ? "#8c8779" : "#ded9cc",
    )
    root.style.setProperty("--texto", "#141416")
    root.style.setProperty(
      "--fraco",
      config.contraste === "forte" ? "#2d2d33" : "#62626a",
    )
    root.style.setProperty("--ouro", config.cores.acento)
    root.setAttribute("data-theme", "light")
    root.setAttribute("data-contrast", config.contraste)
  } else {
    // Escuro
    root.style.setProperty("color-scheme", "dark")
    const fundo = config.cores.fundo
    const texto = config.cores.texto
    const acento = config.cores.acento

    const fundo2 = ajustarBrilho(fundo, 4)
    const fundo3 = ajustarBrilho(fundo, 8)
    const borda =
      config.contraste === "forte" ? ajustarBrilho(fundo, 28) : ajustarBrilho(fundo, 12)
    const fraco =
      config.contraste === "forte" ? ajustarBrilho(texto, -25) : ajustarBrilho(texto, -45)

    root.style.setProperty("--fundo", fundo)
    root.style.setProperty("--fundo2", fundo2)
    root.style.setProperty("--fundo3", fundo3)
    root.style.setProperty("--borda", borda)
    root.style.setProperty("--texto", texto)
    root.style.setProperty("--fraco", fraco)
    root.style.setProperty("--ouro", acento)
    root.setAttribute("data-theme", "dark")
    root.setAttribute("data-contrast", config.contraste)
  }
}

/** Inicializa o tema na arrancada da página (chamar no main.tsx). */
export function inicializarTema(): ConfiguracaoAparencia {
  const config = carregarAparencia()
  aplicarTema(config)

  // Se estiver em modo sistema, ouve mudanças do SO
  if (typeof window !== "undefined" && window.matchMedia) {
    try {
      const mq = window.matchMedia("(prefers-color-scheme: dark)")
      mq.addEventListener("change", () => {
        const atual = carregarAparencia()
        if (atual.modo === "sistema") {
          aplicarTema(atual)
        }
      })
    } catch {
      // navegadores antigos
    }
  }

  return config
}
