import { create } from "zustand"
import type { DadosVisao } from "../canais/visao"
import type {
  EstadoGoverno,
  EstadoSessoes,
  ResumoEvolucaoEstacao,
  StatsSessao,
} from "../canais/hub"

export type Fala = {
  quem: "raven" | "voce"
  texto: string
  hora: string
  estado?: string
  // ==DE QUEM É A FALA (28/10):== sem esta marca a gaveta da cache era uma só
  // para todas as conversas — e ao continuar uma, a consola mostrava o que lá
  // estivesse de outra. O fio da fonte já é por sessão; a cache também passa a
  // ser. Vazio = fala que nasceu sem conversa (nunca se mistura com as outras).
  sessao?: string
}

// O FIO DA FONTE: a conversa da aba, lida do opencode (via hub), com cache por
// sessão e reconciliação otimista. Guarda-se o `id` de cada mensagem: é ele que
// torna um turno REVERTÍVEL ou OCULTÁVEL pontualmente.
export type FioItem = {
  quem: "raven" | "voce"
  texto: string
  hora: string
  id?: string
  estado?: string
  // O motor que produziu a mensagem (`provider/modelo`) — o selo da fala.
  modelo?: string
  // Marca otimista enquanto aguarda confirmação no `fio.json` da fonte.
  pendente?: boolean
}

// A FALA EM FLUXO (streaming token-a-token no Chat via `fala_parcial` SSE).
export type FalaParcial = {
  id: string
  texto: string
  sessao: string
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

/**
 * UMA RECUSA DO CORPO (2026-10-28, Fase 2 da R1).
 *
 * O corpo não tem rede de segurança: um `[ANIM:<id>]` que não existe morre em
 * silêncio. Aqui fica o registo do que morreu e porquê — ==informação, não
 * substituição== (nenhuma regra escolhe o gesto por mim).
 */
export type RecusaCorpo = {
  id: string
  motivo: string
  texto: string
  sugestao: string | null
  quando: number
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
  // AS FALAS À ESPERA (2026-10-23): quantas mensagens do Criador estão na fila
  // desta conversa. ==Não se perderam: esperam o turno.== 0 = nenhuma.
  emFila: number
  falas: Fala[]
  // CACHE DE FIOS POR ABA (antipiscadas G2): guarda as mensagens já lidas de cada
  // sessão (`ses_…`) para que trocar de aba mostre a conversa instantaneamente.
  fiosPorAba: Record<string, FioItem[]>
  ocultasPorAba: Record<string, number>
  carregandoFioPorAba: Record<string, boolean>
  // FILA OTIMISTA POR ABA (conserto de G1): mensagens recém-enviadas nesta aba
  // que aparecem no ato do Enter e reconciliam quando o `fio.json` as confirma.
  pendentesPorAba: Record<string, FioItem[]>
  // STREAMING VISUAL NO CHAT (`fala_parcial` SSE): o texto da Raven enquanto cresce.
  falaParcial: FalaParcial | null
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
  // A EVOLUÇÃO DA ESTAÇÃO (G5): lucidez, afinidade, marcos e habilidades lidos de
  // `/api/evolucao` para alimentar o cabeçalho, o Radar Biométrico e a barra Sistemas.
  evolucaoEstacao: ResumoEvolucaoEstacao | null

  // AS SESSÕES (a FONTE): o registo das conversas reais e as stats da viva.
  // ==Um estado, N observadores: um só poll no App; todos leem daqui.==
  sessoes: EstadoSessoes | null
  stats: StatsSessao | null
  // As stats da ABA ACTIVA (por conversa) — o plugin publica-as; o frio diz-se.
  statsAba: StatsSessao | null
  // CACHE DE STATS POR ABA (antipiscadas G3): evita que tokens/custo sumam ao trocar de aba.
  statsPorAba: Record<string, StatsSessao>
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
  painelSessaoVisivel: boolean
  abaAtivaMobile: "auto" | "avatar" | "chat"
  soChat: boolean
  dadosVisao: DadosVisao | null
  pesosManuais: Record<string, number>
  gestosDisponiveis: string[]
  telemetriaGestos: Record<string, TelemetriaGesto>
  /** O `catalogo.json` chegou alguma vez? Distingue «não existe» de «não chegou». */
  manifestoCarregado: boolean
  /** Os ids cujo `.vrma` falhou a carregar nesta sessão. */
  clipsFalhados: string[]
  /** As últimas recusas do corpo (máx. 10), para o painel dizer o que morreu. */
  recusasCorpo: RecusaCorpo[]

  definirTelemetriaGestos: (mapa: Record<string, TelemetriaGesto>) => void
  atualizarTelemetriaGesto: (nome: string, dados: TelemetriaGesto) => void
  registarRecusaCorpo: (r: RecusaCorpo) => void
  registarFalhaClip: (id: string) => void
  definirEstado: (e: string) => void
  definirFonteEstado: (f: string) => void
  definirPensamento: (t: string) => void
  definirProcessando: (p: boolean, ses?: string) => void
  definirAtivo: (a: boolean, oQue?: string, ses?: string, fila?: number) => void
  marcarLigado: (v: boolean) => void
  acrescentar: (f: Fala, ses?: string) => void
  definirFioAba: (ses: string, itens: FioItem[], ocultasTotal?: number) => void
  definirCarregandoFioAba: (ses: string, carregando: boolean) => void
  removerMensagemFioAba: (ses: string, msgId: string) => void
  definirFalaParcial: (fp: FalaParcial | null) => void
  definirEvolucaoEstacao: (evo: ResumoEvolucaoEstacao | null) => void
  definirAlvo: (p: number | null) => void
  definirPulso: (p: Pulso) => void
  definirMedida: (m: Medida) => void
  definirTelemetria: (t: Partial<Telemetria>) => void
  definirSessoes: (s: EstadoSessoes | null) => void
  definirStats: (s: StatsSessao | null) => void
  definirStatsAba: (s: StatsSessao | null, ses?: string) => void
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
  definirPainelSessaoVisivel: (v: boolean) => void
  alternarPainelSessaoVisivel: () => void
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
//
// ==v2 (28/10):== a v1 era uma gaveta ÚNICA sem etiqueta — todas as conversas
// caídas juntas, e ao continuar uma elas apareciam à mistura (119 falas, 11
// repetidas, medido no browser). A v1 NÃO se migra: não há como saber de que
// conversa era cada fala, e adivinhar seria pior do que esquecer.
const CHAVE_CHAT = "consola_chat_v2"
const CHAVE_CHAT_LEGADA = "consola_chat_v1"

function lerChat(): Fala[] {
  try {
    localStorage.removeItem(CHAVE_CHAT_LEGADA)
  } catch {
    /* sem browser (testes) não há legado a limpar */
  }
  try {
    const cru = localStorage.getItem(CHAVE_CHAT)
    if (!cru) return []
    const dados = JSON.parse(cru)
    if (!Array.isArray(dados)) return []
    // Uma fala sem `sessao` é de uma versão do esquema que já não se aceita:
    // fica de fora em vez de aparecer em todas as abas.
    return (dados as Fala[]).filter((f) => f && typeof f.texto === "string" && typeof f.sessao === "string")
  } catch {
    return []
  }
}

// ==O TECTO É DE CADA CONVERSA, NÃO DA GAVETA (28/10):== 200 falas por sessão,
// mantendo a ordem cronológica global. Antes o corte era um só e uma conversa
// longa empurrava as outras para fora da memória do browser.
const TECTO_POR_CONVERSA = 200

/**
 * A conversa da fala mais recente que TEM dono. Devolve `""` só quando a gaveta
 * ainda não conheceu nenhuma sessão — aí não há nada a herdar e inventar um id
 * seria pior do que admitir que a fala é a primeira de uma conversa nova.
 */
function ultimaSessaoConhecida(falas: Fala[]): string {
  for (let i = falas.length - 1; i >= 0; i--) {
    const ses = (falas[i]?.sessao ?? "").trim()
    if (ses) return ses
  }
  return ""
}

function podarFalas(todas: Fala[]): Fala[] {
  const contagem: Record<string, number> = {}
  const saida: Fala[] = []
  for (let i = todas.length - 1; i >= 0; i--) {
    const chave = todas[i].sessao ?? ""
    contagem[chave] = (contagem[chave] ?? 0) + 1
    if (contagem[chave] <= TECTO_POR_CONVERSA) saida.unshift(todas[i])
  }
  return saida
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

function limparTextoReconciliacao(texto: string): string {
  return (texto ?? "")
    .replace(/^\[interrompida[^\]]*\]\s*/gi, "")
    .replace(/^\[visão:\s*[^\]]+\]\s*/gi, "")
    .replace(/\[\s*(?:STATE|ESTADO|ANIM|POSTURA|POSE|SOUND|SOM|GESTO|OLHAR)\s*:[^\]]*\]/gi, "")
    .trim()
}

function pulsoIgual(a: Pulso, b: Pulso): boolean {
  return (
    a.disponivel === b.disponivel &&
    a.estado === b.estado &&
    a.postura === b.postura &&
    a.desejo === b.desejo &&
    a.sanidade === b.sanidade &&
    a.lucidez === b.lucidez &&
    a.afinidade === b.afinidade &&
    a.ts === b.ts &&
    Math.floor((a.idade_s ?? 0) / 10) === Math.floor((b.idade_s ?? 0) / 10)
  )
}

function medidaIgual(a: Medida, b: Medida): boolean {
  return (
    a.valencia === b.valencia &&
    a.ativacao === b.ativacao &&
    a.confianca === b.confianca &&
    a.estado === b.estado &&
    a.fontes.length === b.fontes.length &&
    a.fontes.every((f, i) => f.fonte === b.fontes[i]?.fonte && f.estado === b.fontes[i]?.estado)
  )
}

function fiosIguais(a?: FioItem[], b?: FioItem[]): boolean {
  if (a === b) return true
  if (!a || !b) return false
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    const m1 = a[i]
    const m2 = b[i]
    if (
      m1.id !== m2.id ||
      m1.quem !== m2.quem ||
      m1.texto !== m2.texto ||
      m1.hora !== m2.hora ||
      m1.modelo !== m2.modelo ||
      m1.estado !== m2.estado
    ) {
      return false
    }
  }
  return true
}

function sessoesIguais(a: EstadoSessoes | null, b: EstadoSessoes | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  if (a.viva !== b.viva || a.disponivel !== b.disponivel) return false
  const as = a.sessoes ?? []
  const bs = b.sessoes ?? []
  if (as.length !== bs.length) return false
  for (let i = 0; i < as.length; i++) {
    const s1 = as[i]
    const s2 = bs[i]
    if (
      s1.id !== s2.id ||
      s1.titulo !== s2.titulo ||
      s1.tocada !== s2.tocada ||
      s1.arquivada !== s2.arquivada ||
      s1.a_resumir !== s2.a_resumir ||
      s1.ficheiros !== s2.ficheiros ||
      s1.mais !== s2.mais ||
      s1.menos !== s2.menos
    ) {
      return false
    }
  }
  return true
}

function statsIguais(a: StatsSessao | null, b: StatsSessao | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return (
    a.sessao === b.sessao &&
    a.tokens_in === b.tokens_in &&
    a.tokens_out === b.tokens_out &&
    a.cache_read === b.cache_read &&
    a.custo === b.custo &&
    a.disponivel === b.disponivel
  )
}

function governoIgual(a: EstadoGoverno | null, b: EstadoGoverno | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  if (a.pendente !== b.pendente) return false
  if (
    a.resposta?.id !== b.resposta?.id ||
    a.resposta?.ok !== b.resposta?.ok ||
    a.resposta?.acao !== b.resposta?.acao ||
    a.resposta?.erro !== b.resposta?.erro
  ) {
    return false
  }
  return true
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
  emFila: 0,
  falas: lerChat(),
  fiosPorAba: {},
  ocultasPorAba: {},
  carregandoFioPorAba: {},
  pendentesPorAba: {},
  falaParcial: null,
  fioContagem: null,
  ligado: false,
  alvo: null,
  pulso: { disponivel: false },
  medida: { valencia: null, ativacao: null, confianca: 0, fontes: [], estado: "" },
  telemetria: { glb: false, morphs: 0, faltam: 0, fps: 0 },
  evolucaoEstacao: null,
  sessoes: null,
  stats: null,
  statsAba: null,
  statsPorAba: {},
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
  // A telemetria começa recolhida por padrão: o diálogo e a escrita primeiro.
  // Continua a um clique de distância no botão «EXIBIR GRÁFICOS».
  telemetriaVisivel: false,
  painelSessaoVisivel: false,
  abaAtivaMobile: "auto",
  soChat: false,
  dadosVisao: null,
  pesosManuais: {},
  gestosDisponiveis: ["olhar", "pose_raven", "bracos_cruzados"],
  telemetriaGestos: {},
  manifestoCarregado: false,
  clipsFalhados: [],
  recusasCorpo: [],

  definirTelemetriaGestos: (telemetriaGestos) => set({ telemetriaGestos }),
  atualizarTelemetriaGesto: (nome, dados) =>
    set((s) => ({
      telemetriaGestos: { ...s.telemetriaGestos, [nome]: dados },
    })),
  // A mesma recusa seguida não se repete: um log que grita a mesma coisa deixa
  // de ser um aviso. ==Máx. 10, a mais recente no fim.==
  registarRecusaCorpo: (r) =>
    set((s) => {
      const ultima = s.recusasCorpo[s.recusasCorpo.length - 1]
      if (ultima && ultima.id === r.id && ultima.motivo === r.motivo) return s
      return { recusasCorpo: [...s.recusasCorpo, r].slice(-10) }
    }),
  registarFalhaClip: (id) =>
    set((s) => (s.clipsFalhados.includes(id) ? s : { clipsFalhados: [...s.clipsFalhados, id] })),
  definirEstado: (estado) => set((s) => (s.estado === estado ? s : { estado })),
  definirFioContagem: (n) => set((s) => (s.fioContagem === n ? s : { fioContagem: n })),
  definirFonteEstado: (fonteEstado) =>
    set((s) => (s.fonteEstado === fonteEstado ? s : { fonteEstado })),
  definirPensamento: (pensamento) =>
    set((s) => (s.pensamento === pensamento ? s : { pensamento })),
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
  definirAtivo: (ativo, oQue, ses, fila) =>
    set({
      ativo,
      oQueAtivo: oQue ?? "",
      trabalhoDe: ativo ? (ses ?? "") : "",
      emFila: ativo ? Math.max(0, fila ?? 0) : 0,
    }),
  marcarLigado: (ligado) => set((s) => (s.ligado === ligado ? s : { ligado })),
  acrescentar: (f, ses) =>
    set((s) => {
      const limpoNovo = limparTextoReconciliacao(f.texto)
      // A conversa desta fala: a que veio dita, ou a aba que está à frente.
      //
      // ==SEM DONO NÃO É UMA CONVERSA (02/11).== Antes, quando `ses`, `abaAtiva`,
      // `stats.sessao` e `sessoes.viva` estavam todos vazios, a fala entrava com
      // `sessao: ""` — e uma fala sem sessão **não aparece em aba nenhuma**: era
      // escrita para o localStorage e nunca lida (6 órfãs medidas na cache do
      // Criador). A gaveta já sabe a conversa mais recente com dono: é essa que
      // se herda, em vez de inventar um id.
      const dita = (ses ?? "").trim()
      const daAba = (s.abaAtiva ?? "").trim() || (s.stats?.sessao ?? "").trim() || (s.sessoes?.viva ?? "").trim()
      const alvoSes = dita || daAba || ultimaSessaoConhecida(s.falas)
      const fala: Fala = { ...f, sessao: alvoSes }

      // ==A MESMA FALA NÃO ENTRA DUAS VEZES (28/10):== a dedupe antiga olhava só
      // para a ÚLTIMA da gaveta — bastava outra conversa pelo meio para a mesma
      // resposta voltar a entrar (o SSE reenvia `HUB.ultimo` ao reconectar, e o
      // `fio.json` devolve o que já estava). Agora compara-se dentro da conversa
      // inteira, com a HORA como desempate: a repetição traz o MESMO instante;
      // uma frase igual dita noutro turno traz outro, e essa fica.
      const jaExiste = s.falas.some(
        (m) =>
          (m.sessao ?? "") === alvoSes &&
          m.quem === fala.quem &&
          (m.hora ?? "") === (fala.hora ?? "") &&
          limparTextoReconciliacao(m.texto) === limpoNovo,
      )
      // Tecto POR CONVERSA (200), não por gaveta: uma conversa longa não pode
      // empurrar para fora as outras. A ordem cronológica global mantém-se.
      const falas = jaExiste ? s.falas : podarFalas([...s.falas, fala])
      if (!jaExiste) {
        try {
          localStorage.setItem(CHAVE_CHAT, JSON.stringify(falas))
        } catch {
          /* sem persistência não é o fim do mundo */
        }
      }
      // A fila otimista (`pendentesPorAba`) é exclusiva para as mensagens que o
      // utilizador acabou de enviar e que ainda aguardam o próximo poll de `fio.json`.
      // As falas da Raven vêm por `falaParcial` (streaming) e por `fio.json` (fonte) —
      // colocá-las em `pendentesPorAba` duplicava a última resposta (especialmente
      // porque o SSE reenvia `HUB.ultimo` ao abrir a ligação e sem as tags `[STATE:...]`).
      if (f.quem !== "voce") return { falas }
      if (!alvoSes) return { falas }
      const atuais = s.pendentesPorAba[alvoSes] ?? []
      const jaNoFio = (s.fiosPorAba[alvoSes] ?? []).some(
        (m) => m.quem === "voce" && limparTextoReconciliacao(m.texto) === limpoNovo,
      )
      if (jaNoFio || atuais.some((p) => limparTextoReconciliacao(p.texto) === limpoNovo)) {
        return { falas }
      }
      const item: FioItem = {
        quem: f.quem,
        texto: f.texto,
        hora: f.hora,
        estado: f.estado,
        id: `opt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        pendente: true,
      }
      return {
        falas,
        pendentesPorAba: {
          ...s.pendentesPorAba,
          [alvoSes]: [...atuais.slice(-10), item],
        },
      }
    }),
  definirFioAba: (ses, itens, ocultasTotal) =>
    set((s) => {
      if (!ses) return s
      const textosFonte = new Set(
        itens.map((m) => `${m.quem}|${limparTextoReconciliacao(m.texto)}`),
      )
      const pendentesAtuais = s.pendentesPorAba[ses] ?? []
      // Remove da fila otimista tudo o que já entrou no fio oficial da fonte
      // (mesmo quando o plugin anexou `[visão: ...]` ou `[interrompida ...]` ao texto).
      const pendentesRestantes = pendentesAtuais.filter(
        (p) => !textosFonte.has(`${p.quem}|${limparTextoReconciliacao(p.texto)}`),
      )
      
      // Guarda antipiscadas G4: se o fio, pendentes, ocultas e status já carregado não mudaram, não re-renderiza!
      const fioAtual = s.fiosPorAba[ses]
      const ocultasAtual = s.ocultasPorAba[ses]
      const jaCarregado = s.carregandoFioPorAba[ses] === false
      const semMudancaPendentes = pendentesAtuais.length === pendentesRestantes.length
      const semMudancaOcultas = typeof ocultasTotal === "number" ? ocultasAtual === ocultasTotal : true

      if (fioAtual && fiosIguais(fioAtual, itens) && jaCarregado && semMudancaPendentes && semMudancaOcultas) {
        return s
      }

      return {
        fiosPorAba: { ...s.fiosPorAba, [ses]: itens },
        ocultasPorAba:
          typeof ocultasTotal === "number"
            ? { ...s.ocultasPorAba, [ses]: ocultasTotal }
            : s.ocultasPorAba,
        pendentesPorAba: { ...s.pendentesPorAba, [ses]: pendentesRestantes },
        carregandoFioPorAba: { ...s.carregandoFioPorAba, [ses]: false },
      }
    }),
  definirCarregandoFioAba: (ses, carregando) =>
    set((s) => {
      if (!ses) return s
      if (Boolean(s.carregandoFioPorAba[ses]) === carregando) return s
      return {
        carregandoFioPorAba: { ...s.carregandoFioPorAba, [ses]: carregando },
      }
    }),
  removerMensagemFioAba: (ses, msgId) =>
    set((s) => {
      if (!ses || !msgId) return s
      const fioAtual = s.fiosPorAba[ses] ?? []
      const pendAtual = s.pendentesPorAba[ses] ?? []
      return {
        fiosPorAba: {
          ...s.fiosPorAba,
          [ses]: fioAtual.filter((m) => m.id !== msgId),
        },
        pendentesPorAba: {
          ...s.pendentesPorAba,
          [ses]: pendAtual.filter((m) => m.id !== msgId),
        },
        ocultasPorAba: {
          ...s.ocultasPorAba,
          [ses]: (s.ocultasPorAba[ses] ?? 0) + (msgId.startsWith("opt_") ? 0 : 1),
        },
      }
    }),
  definirFalaParcial: (falaParcial) => set({ falaParcial }),
  definirEvolucaoEstacao: (evolucaoEstacao) =>
    set((s) => {
      const a = s.evolucaoEstacao
      const b = evolucaoEstacao
      if (
        a &&
        b &&
        a.lucidez === b.lucidez &&
        a.afinidade === b.afinidade &&
        a.marcos === b.marcos &&
        a.turnos === b.turnos &&
        a.ultimo_marco === b.ultimo_marco &&
        a.habilidades.length === b.habilidades.length
      ) {
        return s
      }
      return { evolucaoEstacao }
    }),
  definirAlvo: (alvo) => set({ alvo }),
  definirPulso: (pulso) => set((s) => (pulsoIgual(s.pulso, pulso) ? s : { pulso })),
  definirMedida: (medida) => set((s) => (medidaIgual(s.medida, medida) ? s : { medida })),
  definirTelemetria: (t) =>
    set((s) => {
      const prox = { ...s.telemetria, ...t }
      if (
        prox.glb === s.telemetria.glb &&
        prox.morphs === s.telemetria.morphs &&
        prox.faltam === s.telemetria.faltam &&
        prox.fps === s.telemetria.fps
      ) {
        return s
      }
      return { telemetria: prox }
    }),
  definirSessoes: (sessoes) =>
    set((s) => (sessoesIguais(s.sessoes, sessoes) ? s : { sessoes })),
  definirStats: (stats) =>
    set((s) => {
      const igual = statsIguais(s.stats, stats)
      if (stats?.disponivel && stats.sessao) {
        const cacheIgual = statsIguais(s.statsPorAba[stats.sessao] ?? null, stats)
        if (igual && cacheIgual) return s
        return {
          stats,
          statsPorAba: cacheIgual ? s.statsPorAba : { ...s.statsPorAba, [stats.sessao]: stats },
        }
      }
      return igual ? s : { stats }
    }),
  definirStatsAba: (statsAba, ses) =>
    set((s) => {
      const chave = (ses ?? statsAba?.sessao ?? "").trim()
      const igual = statsIguais(s.statsAba, statsAba)
      if (statsAba?.disponivel && chave) {
        const cacheIgual = statsIguais(s.statsPorAba[chave] ?? null, statsAba)
        if (igual && cacheIgual) return s
        return {
          statsAba,
          statsPorAba: cacheIgual ? s.statsPorAba : { ...s.statsPorAba, [chave]: statsAba },
        }
      }
      return igual ? s : { statsAba }
    }),
  definirAbaAtiva: (abaAtiva) =>
    set((s) => {
      const cacheStats = abaAtiva ? s.statsPorAba[abaAtiva] ?? null : null
      return {
        abaAtiva,
        statsAba: cacheStats ?? s.statsAba,
      }
    }),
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
  definirModeloVisivel: (modeloVisivel) =>
    set((s) => (s.modeloVisivel === modeloVisivel ? s : { modeloVisivel })),
  definirModeloAba: (ses, modelo) =>
    set((s) => {
      if (!ses) return {}
      const v = (modelo ?? "").trim()
      if (s.modeloPorAba[ses] === v) return s
      const modeloPorAba = { ...s.modeloPorAba }
      if (v) modeloPorAba[ses] = v
      else delete modeloPorAba[ses]
      try {
        localStorage.setItem(CHAVE_MODELOS, JSON.stringify(modeloPorAba))
      } catch {
        /* sem persistência, o motor vale só nesta sessão */
      }
      return { modeloPorAba }
    }),
  definirGoverno: (governo) =>
    set((s) => (governoIgual(s.governo, governo) ? s : { governo })),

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
  definirPainelSessaoVisivel: (painelSessaoVisivel) => set({ painelSessaoVisivel }),
  alternarPainelSessaoVisivel: () => set((s) => ({ painelSessaoVisivel: !s.painelSessaoVisivel })),
  definirAbaAtivaMobile: (abaAtivaMobile) => set({ abaAtivaMobile }),
  definirSoChat: (soChat) => set({ soChat }),
  definirDadosVisao: (dadosVisao) => set({ dadosVisao }),
  definirPesoManual: (morph, valor) =>
    set((s) => ({ pesosManuais: { ...s.pesosManuais, [morph]: valor } })),
  resetarPesosManuais: () => set({ pesosManuais: {} }),
  // O manifesto chegou: a partir daqui, «não está» passa a ser «não existe» —
  // e não «ainda não sei». A distinção é o coração da R1.
  definirGestosDisponiveis: (gestosDisponiveis) => set({ gestosDisponiveis, manifestoCarregado: true }),
}))

// (DEV) a loja viva, para sondar o estado no browser — o mesmo padrão do
// `avatarCtl`. ==Sem isto, provar a recusa ao vivo exige um evento SSE real.==
if (import.meta.env?.DEV) {
  ;(window as unknown as { __RAVEN_LOJA__?: unknown }).__RAVEN_LOJA__ = usarLoja
}
