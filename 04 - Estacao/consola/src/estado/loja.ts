import { create } from "zustand"
import type { DadosVisao } from "../canais/visao"
import type { EstadoGoverno, EstadoSessoes, StatsSessao } from "../canais/hub"

export type Fala = {
  quem: "raven" | "voce"
  texto: string
  hora: string
  estado?: string
}

// O PULSO DO JOGO (Fase 4): a vida interior que a MENTE publica (o snapshot real
// do motor). A consola nunca o cria — so o le. `fonte` diz de que mundo veio
// ("jogo"); `idade_s` diz ha quanto tempo o motor falou (numero velho nao finge
// estar vivo).
export type Pulso = {
  disponivel: boolean
  fonte?: string
  estado?: string
  postura?: string
  desejo?: number
  sanidade?: number
  lucidez?: number
  afinidade?: number
  reflexos?: string
  insight_ml?: string
  marcos_vistos?: string
  ts?: string
  idade_s?: number
}

// A MEDIDA HONESTA (F5): o que o hub (/api/estado) funde das testemunhas vivas.
// ==Nunca um numero sem a sua confianca== — a licao do «92%».
export type FonteMedida = {
  fonte: string // "jogo" (o corpo) · "boca" (o texto)
  estado: string
  sinais?: { sanidade?: number | null; afinidade?: number | null }
}

export type Medida = {
  valencia: number | null
  ativacao: number | null
  confianca: number
  fontes: FonteMedida[]
  estado: string
}

// A TELEMETRIA (o `diag`): os sinais vitais da propria cara, medidos no browser.
export type Telemetria = {
  glb: boolean
  morphs: number
  faltam: number
  fps: number
}

export type ModoCamera = "close" | "torso" | "inteiro"

export type TelemetriaGesto = {
  usos: number
  maestria: number
  ultimo_uso: string | null
}

type Loja = {
  estado: string
  fonteEstado: string
  pensamento: string
  processando: boolean
  // ==O ENVIO É DE UMA ABA, NÃO DA ESTAÇÃO:== quem escreve numa conversa não
  // acende a barra da outra. `processando` diz que a ESTAÇÃO tem trabalho a
  // decorrer (a barra); `processandoPor` diz QUEM o pediu — para o botão de
  // **parar** acertar na conversa certa. ==Sem isto, duas abas confundem-se.==
  processandoPor: Record<string, boolean>
  ativo: boolean
  oQueAtivo: string
  // ==A CONVERSA QUE ESTÁ A TRABALHAR:== o canal da atividade diz em QUÊ e em
  // QUEM. Com duas abas, a barra e o PARAR têm de saber a quem obedecem.
  trabalhoDe: string
  falas: Fala[]
  // A CONTAGEM DO FIO (a conversa da aba à vista): o Chat lê o fio da FONTE e
  // publica o tamanho aqui. ==O cabeçalho deixa de contar as falas que chegaram
  // por SSE (que voltam a zero ao recarregar) e passa a mostrar a conversa.==
  // `null` = ainda sem leitura (o cabeçalho diz `—`, nunca 0 por engano).
  fioContagem: number | null
  definirFioContagem: (n: number | null) => void
  ligado: boolean
  alvo: number | null
  pulso: Pulso
  medida: Medida
  telemetria: Telemetria

  // AS SESSÕES (a FONTE): o registo das conversas reais e as stats da viva.
  // ==Um estado, N observadores: um só poll no App; todos leem daqui.==
  sessoes: EstadoSessoes | null
  stats: StatsSessao | null
  // As stats da ABA ACTIVA (por conversa) — o plugin publica-as; o frio diz-se.
  statsAba: StatsSessao | null
  // A ABA ACTIVA: o `ses_…` da conversa que a consola mostra e endereça. Vazio =
  // a viva (==fechar uma aba não fecha a conversa; só deixa de a olhar.==)
  abaAtiva: string
  // O TRAVÃO DO CORPO (o modelo 3D/2D): ==ligado, a Raven MOVE-SE e REAGE (o
  // movimento, a expressão, o sentimento). Em pausa, o corpo congela — não reage
  // a nada.== É do CORPO, não da fala: o diálogo fica sempre livre.
  corpoAtivo: boolean
  // Os controlos sobre o busto (câmara, traje, ensaio) podem esconder-se:
  // ==o modelo é o sujeito; os botões são o «chrome»==. A escolha persiste.
  controlesAvatar: boolean
  // AS FIXADAS (o «pin» à Antigravity): ==as conversas que o Criador prende no
  // topo — e que a expiração NUNCA leva.== Guardadas no browser, como o fio.
  fixadas: Record<string, boolean>
  // OS PAINÉIS (o que se vê): ==cada leitura viva pode calar-se== — `mente` ·
  // `corpo` · `medida` · `boca`. Por omissão, todas à vista; o Criador escolhe.
  paineis: Record<string, boolean>
  // AS PASTAS (a árvore): ==cada conversa pode viver numa pasta-tema== (X, Y…) —
  // a TUA arrumação; o opencode não sabe de pastas. `pastas[ses] = "Nome"`.
  // `pastasFechadas` guarda as gavetas fechadas (a árvore colapsa).
  pastas: Record<string, string>
  pastasFechadas: Record<string, boolean>
  // O MOTOR POR ABA: ==o modelo VIAJA na fala== (`falar(..., modelo)`) — para a
  // mensagem levar o motor CERTO, sem o plugin adivinhar o de outra conversa.
  modeloPorAba: Record<string, string>
  // O modelo que o seletor mostra AGORA. É uma reserva de segurança para a
  // primeira fala de uma aba que ainda não tem motor guardado — nunca substitui
  // o motor de uma aba que já tem um.
  modeloVisivel: string
  // O GOVERNO (F3): o desfecho da última ação de sessão (nascer · resumir ·
  // arquivar · apagar · reverter · duplicar…). ==O que se pediu e o que ACONTECEU
  // — o opencode demora, e «enviado» não é «feito».==
  governo: EstadoGoverno | null

  // Controles Modais e Multimodais
  modoVisual: "3d" | "2d"
  /** O corpo montado: a Raven oficial (VRM 1.0) ou o modelo de ensaio. */
  modeloAvatar: "oficial" | "teste"
  cameraModo: ModoCamera
  /** As medidas do corpo carregado (para enquadrar as câmaras). */
  moldura: { base: number; topo: number; altura: number } | null
  roupaAtiva: boolean
  vozAtiva: boolean
  sonsAtivos: boolean
  escutaAtiva: boolean
  /** O utilizador falou por cima: a Raven foi interrompida (acende o botão). */
  vozInterrompida: boolean
  visaoAtiva: boolean
  debugAberto: boolean
  telemetriaVisivel: boolean
  abaAtivaMobile: "auto" | "avatar" | "chat"
  soChat: boolean
  dadosVisao: DadosVisao | null
  pesosManuais: Record<string, number>
  gestosDisponiveis: string[]
  telemetriaGestos: Record<string, TelemetriaGesto>

  definirTelemetriaGestos: (mapa: Record<string, TelemetriaGesto>) => void
  atualizarTelemetriaGesto: (nome: string, dados: TelemetriaGesto) => void
  definirEstado: (e: string) => void
  definirFonteEstado: (f: string) => void
  definirPensamento: (t: string) => void
  definirProcessando: (p: boolean, ses?: string) => void
  definirAtivo: (a: boolean, oQue?: string, ses?: string) => void
  marcarLigado: (v: boolean) => void
  acrescentar: (f: Fala) => void
  definirAlvo: (p: number | null) => void
  definirPulso: (p: Pulso) => void
  definirMedida: (m: Medida) => void
  definirTelemetria: (t: Partial<Telemetria>) => void
  definirSessoes: (s: EstadoSessoes | null) => void
  definirStats: (s: StatsSessao | null) => void
  definirStatsAba: (s: StatsSessao | null) => void
  definirAbaAtiva: (id: string) => void
  definirCorpoAtivo: (v: boolean) => void
  definirControlesAvatar: (v: boolean) => void
  definirFixada: (ses: string, fixada: boolean) => void
  definirPainel: (chave: string, visivel: boolean) => void
  definirPasta: (ses: string, pasta: string) => void
  alternarPasta: (pasta: string) => void
  definirModeloAba: (ses: string, modelo: string) => void
  definirModeloVisivel: (modelo: string) => void
  definirGoverno: (g: EstadoGoverno | null) => void

  definirModoVisual: (m: "3d" | "2d") => void
  alternarModeloAvatar: () => void
  definirCameraModo: (c: ModoCamera) => void
  definirMoldura: (m: { base: number; topo: number; altura: number } | null) => void
  alternarCameraModo: () => void
  definirRoupaAtiva: (r: boolean) => void
  alternarRoupaAtiva: () => void
  definirVozAtiva: (v: boolean) => void
  definirSonsAtivos: (v: boolean) => void
  alternarSonsAtivos: () => void
  definirEscutaAtiva: (e: boolean) => void
  definirVozInterrompida: (v: boolean) => void
  definirVisaoAtiva: (v: boolean) => void
  definirDebugAberto: (d: boolean) => void
  definirTelemetriaVisivel: (v: boolean) => void
  definirAbaAtivaMobile: (a: "auto" | "avatar" | "chat") => void
  definirSoChat: (v: boolean) => void
  definirDadosVisao: (d: DadosVisao | null) => void
  definirPesoManual: (morph: string, valor: number) => void
  resetarPesosManuais: () => void
  definirGestosDisponiveis: (g: string[]) => void
}

export const hora = () =>
  new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })

// O FIO VISÍVEL: as falas viviam SÓ em memória — um recarregamento (ou o HMR a
// aplicar código) apagava a conversa. Agora guardam-se no browser, para que
// «reiniciar» deixe de ser «perder». ==A consola não inventa; só não esquece.==
const CHAVE_CHAT = "consola_chat_v1"

function lerChat(): Fala[] {
  try {
    const cru = localStorage.getItem(CHAVE_CHAT)
    if (!cru) return []
    const dados = JSON.parse(cru)
    return Array.isArray(dados) ? (dados as Fala[]) : []
  } catch {
    return []
  }
}

// AS FIXADAS — o «pin» que sobrevive ao recarregamento. ==Quem o Criador prende
// no topo não o perde ao fechar a consola.==
const CHAVE_FIXADAS = "consola_fixadas_v1"

function lerFixadas(): Record<string, boolean> {
  try {
    const cru = localStorage.getItem(CHAVE_FIXADAS)
    if (!cru) return {}
    const dados = JSON.parse(cru)
    return dados && typeof dados === "object"
      ? (dados as Record<string, boolean>)
      : {}
  } catch {
    return {}
  }
}

// OS PAINÉIS — o que está à vista sobrevive ao recarregamento. ==O que o Criador
// cala, fica calado.==
const CHAVE_PAINEIS = "consola_paineis_v1"
const CHAVE_CONTROLES_AVATAR = "consola_avatar_controles_v1"

function lerControlesAvatar(): boolean {
  try {
    return localStorage.getItem(CHAVE_CONTROLES_AVATAR) !== "0"
  } catch {
    return true
  }
}

function lerPaineis(): Record<string, boolean> {
  try {
    const cru = localStorage.getItem(CHAVE_PAINEIS)
    if (!cru) return {}
    const dados = JSON.parse(cru)
    return dados && typeof dados === "object"
      ? (dados as Record<string, boolean>)
      : {}
  } catch {
    return {}
  }
}

// AS PASTAS (a árvore) — a tua arrumação sobrevive ao recarregamento.
const CHAVE_PASTAS = "consola_pastas_v1"
const CHAVE_GAVETAS = "consola_gavetas_v1"
const CHAVE_MODELOS = "consola_modelos_v1"

function lerMapa(chave: string): Record<string, string> {
  try {
    const cru = localStorage.getItem(chave)
    if (!cru) return {}
    const dados = JSON.parse(cru)
    return dados && typeof dados === "object"
      ? (dados as Record<string, string>)
      : {}
  } catch {
    return {}
  }
}

function lerGavetas(): Record<string, boolean> {
  try {
    const cru = localStorage.getItem(CHAVE_GAVETAS)
    if (!cru) return {}
    const dados = JSON.parse(cru)
    return dados && typeof dados === "object"
      ? (dados as Record<string, boolean>)
      : {}
  } catch {
    return {}
  }
}

export const usarLoja = create<Loja>((set) => ({
  estado: "Foco",
  fonteEstado: "—",
  pensamento: "",
  processando: false,
  processandoPor: {},
  ativo: false,
  oQueAtivo: "",
  trabalhoDe: "",
  falas: lerChat(),
  fioContagem: null,
  ligado: false,
  alvo: null,
  pulso: { disponivel: false },
  medida: { valencia: null, ativacao: null, confianca: 0, fontes: [], estado: "" },
  telemetria: { glb: false, morphs: 0, faltam: 0, fps: 0 },
  sessoes: null,
  stats: null,
  statsAba: null,
  abaAtiva: "",
  // ==Por omissão, a LISTA (o modelo é o «plus»):== o corpo só aparece quando o
  // ligas (o `ON` no topo).
  // O GLB é pesado; a consola nasce com a LISTA (leve) e só carrega o busto
  // quando o Criador o pede. ==O modelo é o «plus», não o arranque.==
  corpoAtivo:
    typeof window !== "undefined" &&
    (new URLSearchParams(window.location.search).has("vrm") ||
      new URLSearchParams(window.location.search).has("corpo") ||
      new URLSearchParams(window.location.search).has("captura") ||
      localStorage.getItem("consola_corpo_ativo") === "1"),
  controlesAvatar: lerControlesAvatar(),
  fixadas: lerFixadas(),
  paineis: lerPaineis(),
  pastas: lerMapa(CHAVE_PASTAS),
  pastasFechadas: lerGavetas(),
  modeloPorAba: lerMapa(CHAVE_MODELOS),
  modeloVisivel: "",
  governo: null,

  modoVisual: "3d",
  modeloAvatar: "oficial",
  cameraModo: "close",
  moldura: null,
  roupaAtiva: true,
  vozAtiva:
    typeof window === "undefined"
      ? true
      : localStorage.getItem("consola_voz") !== "0",
  // Sons começam OFF; a voz (TTS) começa ON.
  sonsAtivos:
    typeof window === "undefined"
      ? false
      : localStorage.getItem("consola_sons") === "1",
  escutaAtiva: false,
  vozInterrompida: false,
  visaoAtiva: false,
  debugAberto: false,
  // No telefone, a telemetria começa recolhida: o fio e a escrita primeiro.
  // Continua a um clique de distância no botão «EXIBIR GRÁFICOS».
  telemetriaVisivel:
    typeof window === "undefined" ? true : window.innerWidth > 860,
  abaAtivaMobile: "auto",
  soChat: false,
  dadosVisao: null,
  pesosManuais: {},
  gestosDisponiveis: ["olhar", "pose_raven", "bracos_cruzados"],
  telemetriaGestos: {},

  definirTelemetriaGestos: (telemetriaGestos) => set({ telemetriaGestos }),
  atualizarTelemetriaGesto: (nome, dados) =>
    set((s) => ({
      telemetriaGestos: { ...s.telemetriaGestos, [nome]: dados },
    })),
  definirEstado: (estado) => set({ estado }),
  definirFioContagem: (n) => set({ fioContagem: n }),
  definirFonteEstado: (fonteEstado) => set({ fonteEstado }),
  definirPensamento: (pensamento) => set({ pensamento }),
  definirProcessando: (processando, ses) =>
    set((s) => {
      // SEM sessão = o ciclo fechou (a fala chegou, ou a rede de segurança
      // disparou): ==fecha TUDO, nada fica preso a rodar.==
      if (!ses) {
        return processando ? { processando } : { processando: false, processandoPor: {} }
      }
      const por = { ...s.processandoPor }
      if (processando) por[ses] = true
      else delete por[ses]
      return { processando: Object.keys(por).length > 0, processandoPor: por }
    }),
  definirAtivo: (ativo, oQue, ses) =>
    set({ ativo, oQueAtivo: oQue ?? "", trabalhoDe: ativo ? (ses ?? "") : "" }),
  marcarLigado: (ligado) => set({ ligado }),
  acrescentar: (f) =>
    set((s) => {
      const falas = [...s.falas.slice(-200), f]
      try {
        localStorage.setItem(CHAVE_CHAT, JSON.stringify(falas))
      } catch {
        /* sem persistência não é o fim do mundo */
      }
      return { falas }
    }),
  definirAlvo: (alvo) => set({ alvo }),
  definirPulso: (pulso) => set({ pulso }),
  definirMedida: (medida) => set({ medida }),
  definirTelemetria: (t) =>
    set((s) => ({ telemetria: { ...s.telemetria, ...t } })),
  definirSessoes: (sessoes) => set({ sessoes }),
  definirStats: (stats) => set({ stats }),
  definirStatsAba: (statsAba) => set({ statsAba }),
  definirAbaAtiva: (abaAtiva) => set({ abaAtiva }),
  definirCorpoAtivo: (corpoAtivo) => {
    try {
      localStorage.setItem("consola_corpo_ativo", corpoAtivo ? "1" : "0")
    } catch {
      /* sem persistência, a escolha vale só nesta sessão */
    }
    set({ corpoAtivo })
  },
  definirControlesAvatar: (controlesAvatar) => {
    try {
      localStorage.setItem(CHAVE_CONTROLES_AVATAR, controlesAvatar ? "1" : "0")
    } catch {
      /* sem persistência, a escolha vale só nesta sessão */
    }
    set({ controlesAvatar })
  },
  definirFixada: (ses, fixada) =>
    set((s) => {
      const fixadas = { ...s.fixadas }
      if (fixada) fixadas[ses] = true
      else delete fixadas[ses]
      try {
        localStorage.setItem(CHAVE_FIXADAS, JSON.stringify(fixadas))
      } catch {
        /* sem persistência, o pin vale só nesta sessão */
      }
      return { fixadas }
    }),
  definirPainel: (chave, visivel) =>
    set((s) => {
      const paineis = { ...s.paineis }
      if (visivel) delete paineis[chave]
      else paineis[chave] = false
      try {
        localStorage.setItem(CHAVE_PAINEIS, JSON.stringify(paineis))
      } catch {
        /* sem persistência, o painel vale só nesta sessão */
      }
      return { paineis }
    }),
  definirPasta: (ses, pasta) =>
    set((s) => {
      const pastas = { ...s.pastas }
      const nome = (pasta ?? "").trim()
      if (nome) pastas[ses] = nome
      else delete pastas[ses]
      try {
        localStorage.setItem(CHAVE_PASTAS, JSON.stringify(pastas))
      } catch {
        /* sem persistência, a gaveta vale só nesta sessão */
      }
      return { pastas }
    }),
  alternarPasta: (pasta) =>
    set((s) => {
      const pastasFechadas = { ...s.pastasFechadas }
      if (pastasFechadas[pasta]) delete pastasFechadas[pasta]
      else pastasFechadas[pasta] = true
      try {
        localStorage.setItem(CHAVE_GAVETAS, JSON.stringify(pastasFechadas))
      } catch {
        /* sem persistência, a gaveta vale só nesta sessão */
      }
      return { pastasFechadas }
    }),
  definirModeloVisivel: (modeloVisivel) => set({ modeloVisivel }),
  definirModeloAba: (ses, modelo) =>
    set((s) => {
      if (!ses) return {}
      const modeloPorAba = { ...s.modeloPorAba }
      const v = (modelo ?? "").trim()
      if (v) modeloPorAba[ses] = v
      else delete modeloPorAba[ses]
      try {
        localStorage.setItem(CHAVE_MODELOS, JSON.stringify(modeloPorAba))
      } catch {
        /* sem persistência, o motor vale só nesta sessão */
      }
      return { modeloPorAba }
    }),
  definirGoverno: (governo) => set({ governo }),

  definirModoVisual: (modoVisual) => set({ modoVisual }),
  definirCameraModo: (cameraModo) => set({ cameraModo }),
  definirMoldura: (moldura) => set({ moldura }),
  alternarCameraModo: () =>
    set((s) => {
      const seq: Record<ModoCamera, ModoCamera> = {
        close: "torso",
        torso: "inteiro",
        inteiro: "close",
      }
      return { cameraModo: seq[s.cameraModo] ?? "close" }
    }),
  definirRoupaAtiva: (roupaAtiva) => set({ roupaAtiva }),
  alternarRoupaAtiva: () => set((s) => ({ roupaAtiva: !s.roupaAtiva })),
  // ==O CORPO DE ENSAIO NAO E O OFICIAL:== troca-se em memoria, sem persistir.
  alternarModeloAvatar: () =>
    set((s) => ({ modeloAvatar: s.modeloAvatar === "teste" ? "oficial" : "teste" })),
  definirVozAtiva: (vozAtiva) => set({ vozAtiva }),
  definirSonsAtivos: (sonsAtivos) => {
    try {
      localStorage.setItem("consola_sons", sonsAtivos ? "1" : "0")
    } catch {
      /* silêncio */
    }
    set({ sonsAtivos })
  },
  alternarSonsAtivos: () =>
    set((s) => {
      const sonsAtivos = !s.sonsAtivos
      try {
        localStorage.setItem("consola_sons", sonsAtivos ? "1" : "0")
      } catch {
        /* silêncio */
      }
      return { sonsAtivos }
    }),
  definirEscutaAtiva: (escutaAtiva) => set({ escutaAtiva }),
  definirVozInterrompida: (vozInterrompida) => set({ vozInterrompida }),
  definirVisaoAtiva: (visaoAtiva) => set({ visaoAtiva }),
  definirDebugAberto: (debugAberto) => set({ debugAberto }),
  definirTelemetriaVisivel: (telemetriaVisivel) => set({ telemetriaVisivel }),
  definirAbaAtivaMobile: (abaAtivaMobile) => set({ abaAtivaMobile }),
  definirSoChat: (soChat) => set({ soChat }),
  definirDadosVisao: (dadosVisao) => set({ dadosVisao }),
  definirPesoManual: (morph, valor) =>
    set((s) => ({ pesosManuais: { ...s.pesosManuais, [morph]: valor } })),
  resetarPesosManuais: () => set({ pesosManuais: {} }),
  definirGestosDisponiveis: (gestosDisponiveis) => set({ gestosDisponiveis }),
}))