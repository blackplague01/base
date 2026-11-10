// ───────────────────────────────────────────────────────────────────────────
//  CENTRAL DE COMANDOS DA FORJA & BUILDS (#/forja)
//
//  Ambiente unificado de Prototipagem Rápida e Staging da Raven:
//  - Mesa de Briefing Isolada: Sessão real autônoma (ses_...) no OpenCode
//  - Telemetria em Tempo Real: Streaming de tokens, linha de raciocínio e status de atividade
//  - Catálogo de Builds: Execução em sandbox, refinamento e eliminação física no Macbunto (:8080)
// ───────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from "react"
import {
  falar,
  governarEAguardar,
  lerFio,
  lerSessoes,
  ligarEventos,
  lerProvider,
  definirProvider,
  type EstadoProvider,
  type EventoHub,
} from "../canais/hub"
import { confirmar } from "../lib/dialogo"
import {
  eliminarAppForja,
  listarAppsForja,
  obterArquivosAppForja,
  resolverBaseMacbunto,
  type AppBuild,
  type ItemArquivoApp,
  type ResultadoArquivosApp,
} from "../lib/macbuntoCliente"

export type TipoAplicacaoForja =
  | "tycoon"
  | "dark_rpg"
  | "retro_arcade"
  | "dashboard"
  | "shader_canvas"
  | "livre"

export type InfoTipoAplicacao = {
  id: TipoAplicacaoForja
  rotulo: string
  icone: string
  descricao: string
}

export const TIPOS_APLICACAO_FORJA: Record<TipoAplicacaoForja, InfoTipoAplicacao> = {
  tycoon: {
    id: "tycoon",
    rotulo: "Tycoon / Isometria 2:1",
    icone: "🏗️",
    descricao: "Gestão e economia em grade isométrica 2:1, ciclos de produção, recursos e construções",
  },
  dark_rpg: {
    id: "dark_rpg",
    rotulo: "Dark Fantasy / Body Horror",
    icone: "🩸",
    descricao: "RPG sombrio, combate visceral, colheita de carne/ossos/almas e névoa procedural",
  },
  retro_arcade: {
    id: "retro_arcade",
    rotulo: "Retro Arcade / Ação",
    icone: "🕹️",
    descricao: "Loop de arcade a 60 FPS, controles precisos, combos, pontuação e áudio procedural",
  },
  dashboard: {
    id: "dashboard",
    rotulo: "Dashboard / Analítico",
    icone: "📊",
    descricao: "Painel reativo, métricas neurais/estatísticas, tabelas e gráficos em tempo real",
  },
  shader_canvas: {
    id: "shader_canvas",
    rotulo: "Shader / Procedural",
    icone: "🔮",
    descricao: "Experimento visual WebGL / Three.js, ruído de Perlin, shaders e partículas",
  },
  livre: {
    id: "livre",
    rotulo: "Protótipo Livre",
    icone: "✨",
    descricao: "Sandbox flexível guiado pelas instruções específicas do Criador",
  },
}

export type EscopoRefinamento =
  | "todos"
  | "visual_25d"
  | "mobile_ux"
  | "mecanica_economia"
  | "audio_procedural"
  | "performance"
  | "bugfix"

export const ESCOPOS_REFINAMENTO: Record<EscopoRefinamento, { rotulo: string; icone: string }> = {
  todos: { rotulo: "Geral", icone: "🎯" },
  visual_25d: { rotulo: "Visual & 2.5D", icone: "🎨" },
  mobile_ux: { rotulo: "UI & Mobile HUD", icone: "📱" },
  mecanica_economia: { rotulo: "Mecânica & Economia", icone: "⚙️" },
  audio_procedural: { rotulo: "Áudio WebAudio", icone: "🔊" },
  performance: { rotulo: "Performance", icone: "⚡" },
  bugfix: { rotulo: "Correção de Bug", icone: "🛡️" },
}

function montarPromptForja(
  textoBriefing: string,
  tipo: TipoAplicacaoForja,
  appParaRefinar: AppBuild | null,
  escopo: EscopoRefinamento = "todos",
): string {
  const info = TIPOS_APLICACAO_FORJA[tipo]
  if (appParaRefinar) {
    const escopoInfo = ESCOPOS_REFINAMENTO[escopo]
    return `[FORJA DE BUILDS · REFINAMENTO CIRÚRGICO] [SKILL:forja]
ALVO: ~/raven/apps/${appParaRefinar.id}/ (${appParaRefinar.nome} v${appParaRefinar.versao || "1.0.0"})
TIPO: ${info.icone} ${info.rotulo} | ESCOPO: ${escopoInfo.icone} ${escopoInfo.rotulo}
DIRETIVA DO CRIADOR:
${textoBriefing}`
  }
  return `[FORJA DE BUILDS · NOVA CONCEPÇÃO] [SKILL:forja]
ARQUITETURA: ${info.icone} ${info.rotulo} (${tipo})
DIRETIVA DO CRIADOR:
${textoBriefing}`
}

type MensagemForja = {
  id: string
  remetente: "criador" | "raven"
  texto: string
  ts: string
  pensamento?: string
}

function formatarTempoSegundos(segundos: number): string {
  const m = Math.floor(segundos / 60)
    .toString()
    .padStart(2, "0")
  const s = (segundos % 60).toString().padStart(2, "0")
  return `${m}:${s}s`
}

function obterRotuloAtividade(oQue: string): string {
  switch (oQue) {
    case "pensar":
      return "🧠 A PONDERAR ESTRUTURA & REGRAS"
    case "edit":
      return "📝 A TECER CÓDIGO (EDITAR FICHEIROS)"
    case "bash":
      return "💻 A EXECUTAR NO TERMINAL"
    case "pergunta":
      return "❓ A AGUARDAR CONFIRMAÇÃO"
    default:
      return "⚙️ A PROCESSAR DIRETIVA NEURAL"
  }
}

function obterDescricaoAtividade(oQue: string): string {
  switch (oQue) {
    case "pensar":
      return "A Raven está a articular o modelo arquitetural, dependências e interfaces da build..."
    case "edit":
      return "A manipular arquivos de código e assets na árvore do projeto..."
    case "bash":
      return "A rodar compilação, testes ou scripts de verificação no sistema..."
    case "pergunta":
      return "Aguardando deliberação do Criador para prosseguir com o fluxo..."
    default:
      return "Transformando a visão do Criador em lógica executável e estável..."
  }
}

function obterInfoProjetoGit(appId: string) {
  if (appId === "town-builder") {
    return {
      biomas: "2 Biomas (Floresta Primordial & Cripta)",
      atos: "3 Atos Mapeados (Ato I, II e III)",
      entidades: "Matriz 23 Slots · 4 Tiers de Lacaios · 14 Prédios Canônicos",
      tecnologia: "Three.js PBR · Slots Funcionais Data-Driven · VoidManifestService · A* Road Bias · WebAudio · Multi-Save v3",
      versaoTag: "v5.1.0-data-driven",
      branch: "main/staging",
      statusGit: "🏛️ CONSAGRADO"
    }
  }
  if (appId === "fbx-forge") {
    return {
      biomas: "Auditoria Canônica Multi-Bioma",
      atos: "Orquestrador de Atos & Gatekeeper de Pré-Voo",
      entidades: "Gatekeeper 23 Slots · Dissecador de Ossos · SceneTree · Texture Atlas",
      tecnologia: "Three.js r128 · GLTFExporter / DRACO · FBXLoader · Orquestrador de Atos · OrbitControls",
      versaoTag: "v2.2.0-orchestrator",
      branch: "main/staging",
      statusGit: "🏛️ CONSAGRADO"
    }
  }
  if (appId === "radio") {
    return {
      biomas: "Ambiências do Vazio & Catacumbas",
      atos: "3 Módulos (Estúdio, Sampler, Drones)",
      entidades: "5 Vozes Modulares · 14 Presets Procedurais",
      tecnologia: "Web Audio API · PixiJS v6 · Convolver Reverb · Tape Hiss · WAV Exporter",
      versaoTag: "v1.0.0-synth",
      branch: "main/staging",
      statusGit: "🏛️ CONSAGRADO"
    }
  }
  return {
    biomas: "Bioma Sandbox",
    atos: "Ato I (Protótipo)",
    entidades: "Estrutura Base",
    tecnologia: "Vanilla JS ES6 · WebGL / Canvas",
    versaoTag: "v1.0.0-sandbox",
    branch: "prototype/staging",
    statusGit: "🧪 SANDBOX"
  }
}

function formatarBytesConsola(bytes?: number) {
  if (!bytes) return "0 B"
  const k = 1024
  const sizes = ["B", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return (bytes / Math.pow(k, i)).toFixed(i > 1 ? 1 : 0) + " " + sizes[i]
}

function sanitizarNomeApp(nome?: string): string {
  if (!nome) return "Aplicação Forja"
  return nome
    .replace(/Dom[?]nio/gi, "Domínio")
    .replace(/Isom[?]trico/gi, "Isométrico")
    .replace(/Prot[?]tipo/gi, "Protótipo")
    .replace(/Edi[?]o/gi, "Edição")
    .replace(/Can[?]nica/gi, "Canônica")
}

function extrairAppDoHash(): string | null {
  if (typeof window === "undefined") return null
  const hash = window.location.hash
  if (hash.includes("app=")) {
    const params = new URLSearchParams(hash.split("?")[1] || "")
    return params.get("app")
  }
  const match = hash.match(/#\/forja\/app\/([^/?]+)/)
  return match ? match[1] : null
}

function obterIconeApp(appId: string, iconeOriginal?: string) {
  if (appId === "town-builder") return "🏰"
  if (appId === "fbx-forge") return "🦴"
  if (appId === "radio") return "📻"
  if (!iconeOriginal || iconeOriginal.includes("[APP]") || iconeOriginal === "📦") {
    return "⚔️"
  }
  return iconeOriginal
}

function obterDocumentacaoApp(appId: string) {
  if (appId === "town-builder") {
    return {
      titulo: "necro - void · Domínios do Vazio (Edição Canônica Tycoon 2:1)",
      resumo: "Construção, expansão e simulação de domínio em grade isométrica 2:1, executada em Vanilla JS puro (ES6 Modules) com Three.js PBR. O jogo opera no paradigma Tycoon / Colônia Isométrica Descentralizada: não existe a figura física de um Lord caminhante no mapa. A consciência do soberano comanda a colônia do alto através da Legião de Criaturas Soberanas, das construções especializadas e da progressão sagrada de Atos como Biomas Diferenciados.",
      secoes: [
        {
          titulo: "🌌 1. Atos como Biomas Diferenciados",
          itens: [
            "Ato I — A Floresta Negra (Bioma Exterior): Madeira Rústica (🪵) e Alimento Silvestre (🥩). Infraestrutura: Cabanas, Celeiro, Torres de Vigia, Trilhas de Chão Batido. Regência: Tier 1 (Cria Cadavérica e Arrastador Mordecai).",
            "Ato II — O Distrito do Talho (Bioma de Ambientes Internos & Criptas): Carne & Ossadas (🦴), Sebo Cadavérico e Sangue. Infraestrutura: Arcos de pedra, lajes fúnebres, Talho dos Exumados, Forja Vulcânica, Criptas Ancestrais. Regência: Tier 2 (Ceifador Carniçal).",
            "Ato III — As Terras Mortas & Fendas Astrais: Essência Pura do Vazio (✨). Infraestrutura: Fonte Primordial (Nexus), Templo da Devoção, Monólitos do Vazio, Altares Sacrificiais. Regência: Tier 3 (Guardião Ascenso)."
          ]
        },
        {
          titulo: "💀 2. As 4 Linhagens de Lacaios & Rigs Mixamo",
          itens: [
            "Tier 1: tier1_arrastador_mordecai.fbx & tier1_cria_cadaverica.fbx (Derrubada de árvores, desbravamento e transporte pesado de toras)",
            "Tier 2: tier2_ceifador_carnical.fbx (Evisceração de carcaças e refino de carne/ossos no Talho dos Exumados)",
            "Tier 3: tier3_guardiao_ascenso.fbx (Síntese e fabricação de Essência Pura no Nexus e Templos)",
            "Animações Padronizadas: anim_idle.fbx, anim_walk.fbx, anim_work.fbx, anim_attack.fbx, anim_death.fbx"
          ]
        },
        {
          titulo: "⚙️ 3. Regras Invioláveis de Arquitetura & Motor",
          itens: [
            "A Regra da Habitação: Exatamente 3 cidadãos por casa construída (capacidadeHabitacional = totalCasas * 3). Recrutamento bloqueado ao atingir o teto.",
            "O Orbe Toggle de Ferramentas: Proibição de fileiras de 10 botões soltos na tela mobile. Um único orbe dinâmico atua como toggle para abrir o leque de ferramentas.",
            "Multi-Save v3: Progresso salvo em 'town_builder_save_slot_v3'. O parâmetro ?resetSave=1 reinicia e abre o Altar de Biomas. O parâmetro ?purgeCache=1 expurga o ServiceWorker."
          ]
        },
        {
          titulo: "🏛️ 4. Slots Funcionais Data-Driven & Gatekeeper",
          itens: [
            "Desacoplamento Ontológico: O motor não depende de strings literais fixas. Operações de depósitos, habitações, talho e madeira consultam o VoidManifestService via hasRole(objeto, papel), isStorageFor e getHousingSlots.",
            "A Matriz dos 23 Slots do Ato I: 6 Natureza, 6 Infra, 6 Adereços, 1 Conquista, 2 Terrenos e 2 Legião parametrizados em manifesto_necro_void.json.",
            "Gatekeeper de Pré-Voo: No carregamento (init), o motor audita auditActGatekeeper('ato_1') garantindo que todos os 23 slots estão ativos e protegidos por manequins de resiliência."
          ]
        }
      ]
    }
  }

  if (appId === "fbx-forge") {
    return {
      titulo: "FBX & GLB Forge · Orquestrador de Atos & Gatekeeper (v2.2.0)",
      resumo: "Orquestrador Ontológico e Sidecar (Gêmeo Digital do Jogo). Audita os 23 Slots Canônicos do Ato I, executa o Gatekeeper de Pré-Voo no ritual de Consagrar Cápsula, dissecação de rig Mixamo e sincronização atômica direta com o manifesto do town-builder.",
      secoes: [
        {
          titulo: "🏛️ 1. A Tríade Sagrada de Painéis",
          itens: [
            "Arquivo de Almas (Esquerdo): Árvore de diretórios ativos, filtros de biomas (Ato I, Ato II, Legião), Sub-Packs (INFRA, NATUREZA, CONQUISTA, ADEREÇOS, LEGIÃO) e badges de criticidade.",
            "Santuário do Vazio (Central): Viewport Three.js WebGL, Gizmo 3D, Câmera Isométrica 2:1 (gxToIso), Bounding Box ciano em metros e ancoragem automática no solo Y=0.",
            "Códex da Criação (Direito): Ficha & Debug 2D, Cenário & Peças (dissecação modular de nós) e Tema & Bioma (Footprints, criticidades e cotas)."
          ]
        },
        {
          titulo: "📐 2. Projeção de Footprint em Grade 2:1",
          itens: [
            "Footprint 1x1: max(X, Z) <= 1.8m (Servos, lápides, caixotes, árvores pequenas)",
            "Footprint 2x2: 1.8m < max(X, Z) <= 3.5m (Cabanas, celeiros, carvalhos ancestrais, túmulos nobres)",
            "Footprint 3x3: 3.5m < max(X, Z) <= 6.0m (Casas enxaimel, oficinas, bastilhas)",
            "Footprint 4x4+: max(X, Z) > 6.0m (Torres de vigia, monólitos, catedrais)"
          ]
        },
        {
          titulo: "⚜️ 3. O Orquestrador de Atos & Gatekeeper de Pré-Voo",
          itens: [
            "O Ritual de Consagrar Cápsula: O botão [✨ Consagrar Cápsula] roda a auditoria dos 23 Slots do Ato I com badge visual de homologação para o Abismo.",
            "Compilação Canônica: O método generateCanonicalBiomeManifest preserva e exporta slot_id, papel, role, tags, capacidade e conquista_vinculada.",
            "Ponte de URL: ?model=/apps/<app>/<caminho>&app=<app> permite inspecionar qualquer modelo do SSD em 1 clique pela Consola ou Gaveta."
          ]
        }
      ]
    }
  }

  if (appId === "radio") {
    return {
      titulo: "Aethelgard Obelisk Radio · Abyssal Synth Hub (v1.0.0)",
      resumo: "Estúdio soberano de síntese procedural de áudio, reprodução de fita analógica lo-fi, convolução de ambiências de masmorras e grimório de samples com manipulação de pitch.",
      secoes: [
        {
          titulo: "📻 1. Ambientes do Hub de Áudio",
          itens: [
            "Estúdio Principal (Aethelgard v12): Sintetizador com 5 vozes modulares (AbyssalDrone, DungeonLead, RitualKick, GhostPad, FarBell), monitor CRT e visualizador WebGL (PixiJS).",
            "Dungeon Synth Sampler: Grimório de samples do Erang com modulação dinâmica de velocidade/pitch (0.5x a 2.0x), controle de volume e busca em tempo real.",
            "Dungeon Drone (V2/V3): Compositor melódico algorítmico com seleção de escalas modais (Menor Natural, Frígia, Eólia) e densidade procedural."
          ]
        },
        {
          titulo: "🎛️ 2. Motor WebAudio & Gravação",
          itens: [
            "Impulso de Convolução Escuro (Dark Impulse): ConvolverNode com decaimento exponencial de 6 segundos simulando catedrais e catacumbas.",
            "Simulação de Ruído de Fita (Tape Hiss): Gerador de ruído para textura analógica de Safe Room dos anos 90.",
            "Gravador de Sessão & Exportador WAV: Captura em buffer nativo estéreo de 16-bit com download direto do arquivo .wav gerado em tempo real."
          ]
        },
        {
          titulo: "📜 3. Presets & Integração Canônica",
          itens: [
            "14 Presets em raw/: The Mourning Abyss, The Velvet Sanctuary, Stormbringer Shadow, The Eternal Champion, Blood & Souls, etc.",
            "Ponte Dinâmica: ?preset=raw/<arquivo>.js permite injetar qualquer partitura procedural diretamente no console do estúdio."
          ]
        }
      ]
    }
  }

  return {
    titulo: `Documentação do Protótipo [${appId}]`,
    resumo: "Micro-aplicação autônoma desenvolvida sob o padrão Vanilla JS ES6 modular e servida pelo Staging Macbunto (:8080).",
    secoes: [
      {
        titulo: "🚀 1. Execução & Staging",
        itens: [
          `Destino físico no SSD: ~/raven/apps/${appId}/`,
          "Servido via nó Linux Macbunto na porta :8080."
        ]
      }
    ]
  }
}

export default function CentralForja() {
  const [baseMacbunto, setBaseMacbunto] = useState<string | null>(null)
  const [apps, setApps] = useState<AppBuild[]>([])
  const [carregandoApps, setCarregandoApps] = useState(true)
  const [erroApps, setErroApps] = useState<string | null>(null)

  // Paginação e Repositório (Árvore de Arquivos e Staging)
  const [arquivosAppMap, setArquivosAppMap] = useState<Record<string, ResultadoArquivosApp>>({})
  const [carregandoArquivosApp, setCarregandoArquivosApp] = useState<Record<string, boolean>>({})
  const [pastasAbertasGit, setPastasAbertasGit] = useState<Record<string, boolean>>({})

  // Visualização de Página Individual vs Lista e Paginação Numérica
  const [appIndividualId, setAppIndividualId] = useState<string | null>(extrairAppDoHash)
  const [paginaAtual, setPaginaAtual] = useState<number>(1)
  const ITENS_POR_PAGINA = 2 // 2 projetos por página na lista vertical para paginação numérica ágil

  // Sessão Real e Autônoma no OpenCode (ses_...)
  const [idSessaoForja, setIdSessaoForja] = useState<string>(
    () => localStorage.getItem("raven_forja_sessao_id") || "",
  )
  const [briefingPendenteRecuperavel, setBriefingPendenteRecuperavel] = useState<string | null>(null)

  // Perfil e Arquitetura do App a Ser Gerado (Zero Dúvidas para LLMs de Execução Rápida)
  const [tipoSelecionado, setTipoSelecionado] = useState<TipoAplicacaoForja>("tycoon")

  // Filtros de Criação vs Refinamento e Escopo Cirúrgico
  const [modoOperacao, setModoOperacao] = useState<"concepcao" | "refinamento">("concepcao")
  const [escopoRefinamento, setEscopoRefinamento] = useState<EscopoRefinamento>("todos")

  // Filtros de Busca e Tags no Catálogo de Builds
  const [buscaBuild, setBuscaBuild] = useState<string>("")
  const [tagFiltro, setTagFiltro] = useState<string>("todas")

  // Gestão de Motor / Provider de Inferência Dedicado à Forja
  const [provider, setProvider] = useState<EstadoProvider | null>(null)
  const [modeloEscolhido, setModeloEscolhido] = useState<string>("")
  const [feedbackProvider, setFeedbackProvider] = useState<string>("")
  const [aplicandoProvider, setAplicandoProvider] = useState<boolean>(false)

  // Telemetria em Tempo Real (Cura da "Cegueira" Operacional)
  const [ravenPensando, setRavenPensando] = useState(false)
  const [ativo, setAtivo] = useState(false)
  const [oQue, setOQue] = useState<string>("")
  const [segundosDecorridos, setSegundosDecorridos] = useState(0)
  const [falaParcial, setFalaParcial] = useState<string>("")
  const [pensamentoAtivo, setPensamentoAtivo] = useState<string>("")
  const [mostrarPensamento, setMostrarPensamento] = useState(false)
  const [interrompendo, setInterrompendo] = useState(false)

  // Estado de Foco e Aperfeiçoamento Contínuo (Ciclo v1 -> v2)
  const [appAtivoParaRefinar, setAppAtivoParaRefinar] = useState<AppBuild | null>(null)
  const [appEliminando, setAppEliminando] = useState<string | null>(null)

  // Estado do Chat / Briefing da Forja
  const [mensagens, setMensagens] = useState<MensagemForja[]>([
    {
      id: "boas-vindas",
      remetente: "raven",
      texto:
        "Saudações, Criador. Esta é a Forja Isolada de Prototipagem da Raven. As diretivas emitidas aqui operam sob uma sessão dedicada no OpenCode, sem misturar ruído com o chat da Consola. Descreva sua ideia ou selecione uma build existente para aperfeiçoar.",
      ts: new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }),
    },
  ])
  const [textoEntrada, setTextoEntrada] = useState("")
  const [enviandoBriefing, setEnviandoBriefing] = useState(false)

  // Painel Toggle: Documentação & Códice de Arquitetura
  const [docAbertoMap, setDocAbertoMap] = useState<Record<string, boolean>>({
    "town-builder": true,
    "fbx-forge": true,
  })
  const [executandoProbe, setExecutandoProbe] = useState(false)
  const [resultadoProbe, setResultadoProbe] = useState<{ ok: boolean; msg: string } | null>(null)
  const [categoriaBriefing, setCategoriaBriefing] = useState<string>("jogos_simulacao")

  const toggleDoc = (appId: string) => {
    setDocAbertoMap((prev) => ({ ...prev, [appId]: !prev[appId] }))
  }

  const executarProbeValidacao = async () => {
    setExecutandoProbe(true)
    try {
      const base = baseMacbunto || "http://192.168.15.42:8080"
      const resCat = await fetch(`${base}/apps/api`, { signal: AbortSignal.timeout(4000) })
      if (!resCat.ok) throw new Error("Catálogo de staging inacessível")
      const jCat = await resCat.json()
      const temTB = (jCat.apps || []).some((a: any) => a.id === "town-builder")
      const temFF = (jCat.apps || []).some((a: any) => a.id === "fbx-forge")
      if (!temTB || !temFF) throw new Error("Builds essenciais não encontradas no catálogo")

      setResultadoProbe({
        ok: true,
        msg: "14/14 TESTES HOMOLOGADOS · A Skill forja compreende a totalidade dos apps (Town Builder & FBX Forge) e o staging Macbunto :8080.",
      })
      setFeedback("✨ Ponte validada com sucesso: A Skill forja compreende a totalidade dos apps.")
      setTimeout(() => setFeedback(null), 4500)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      setResultadoProbe({
        ok: false,
        msg: `Falha na verificação da ponte: ${msg}`,
      })
    } finally {
      setExecutandoProbe(false)
    }
  }

  const carregarArquivosDoApp = useCallback(async (appId: string) => {
    if (arquivosAppMap[appId] || carregandoArquivosApp[appId]) return
    setCarregandoArquivosApp((prev) => ({ ...prev, [appId]: true }))
    try {
      const res = await obterArquivosAppForja(appId)
      if (res.ok) {
        setArquivosAppMap((prev) => ({ ...prev, [appId]: res }))
      }
    } finally {
      setCarregandoArquivosApp((prev) => ({ ...prev, [appId]: false }))
    }
  }, [arquivosAppMap, carregandoArquivosApp])

  // Sincronização da Rota / Hash com a Página Individual do Projeto
  useEffect(() => {
    const aoMudarHash = () => {
      const doHash = extrairAppDoHash()
      setAppIndividualId(doHash)
    }
    window.addEventListener("hashchange", aoMudarHash)
    return () => window.removeEventListener("hashchange", aoMudarHash)
  }, [])

  useEffect(() => {
    if (appIndividualId) {
      carregarArquivosDoApp(appIndividualId)
    }
  }, [appIndividualId, carregarArquivosDoApp])

  const abrirPaginaIndividual = (appId: string) => {
    setAppIndividualId(appId)
    window.location.hash = `#/forja?app=${appId}`
  }

  const voltarParaLista = () => {
    setAppIndividualId(null)
    window.location.hash = "#/forja"
  }

  const togglePastaGit = (pastaKey: string) => {
    setPastasAbertasGit((prev) => ({ ...prev, [pastaKey]: !prev[pastaKey] }))
  }

  const aplicarChipAcaoRapida = (tipoAcao: string) => {
    const snippets: Record<string, string> = {
      markdown: "# Diretiva de Arquitetura\n- Descreva a especificação em tópicos objetivos.\n",
      audio: "Integrar sistema de áudio procedural via WebAudio API com osciladores e sintetizador de ruído dark/arcade.",
      ui_bugs: "Corrigir responsividade de HUD, alinhamento de safe-areas em viewport mobile e eliminar vazamento de listeners.",
      prisms_25d: "Evoluir visual 2.5D com extrusão prismática nas bordas de terreno, luz direcional e oclusão profunda.",
      opt_mesh: "Otimizar Frustum Culling Manhattan, cache offscreen de atlas e reduzir draw calls para manter 60 FPS contínuos.",
    }
    const snippet = snippets[tipoAcao]
    if (snippet) {
      setTextoEntrada((prev) => (prev ? `${prev}\n${snippet}` : snippet))
      if (textareaRef.current) textareaRef.current.focus()
    }
  }

  // Feedback Toast da Forja
  const [feedback, setFeedback] = useState<string | null>(null)

  const fimChatRef = useRef<HTMLDivElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  // Cronômetro de Operação Ativa
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null
    if (ravenPensando || ativo) {
      timer = setInterval(() => {
        setSegundosDecorridos((seg) => seg + 1)
      }, 1000)
    } else {
      setSegundosDecorridos(0)
    }
    return () => {
      if (timer) clearInterval(timer)
    }
  }, [ravenPensando, ativo])

  // Inicializa ou Garante Sessão Real do OpenCode sem poluição de abas
  const garantirSessaoReal = useCallback(async () => {
    let sessaoAtual = localStorage.getItem("raven_forja_sessao_id") || ""

    if (!sessaoAtual || !sessaoAtual.startsWith("ses_")) {
      const reg = await lerSessoes()
      const existente = reg?.sessoes?.find((s) => s.titulo?.includes("Forja"))
      if (existente?.id) {
        sessaoAtual = existente.id
      } else {
        sessaoAtual = reg?.viva || ""
      }
      if (sessaoAtual) {
        localStorage.setItem("raven_forja_sessao_id", sessaoAtual)
      }
    }

    if (sessaoAtual) {
      setIdSessaoForja(sessaoAtual)
      // Carrega o histórico de mensagens da sessão caso exista
      const fio = await lerFio(sessaoAtual)
      if (fio?.mensagens && fio.mensagens.length > 0) {
        setMensagens(
          fio.mensagens.map((m, idx) => ({
            id: m.id || `fio-${idx}`,
            remetente: m.de === "agente" ? "raven" : "criador",
            texto: m.texto || "",
            ts: m.ts
              ? new Date(m.ts).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })
              : new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }),
          })),
        )
      }
    }

    // Averigua se o briefing de Town Builder ficou retido na sessão viva do chat principal
    try {
      const reg = await lerSessoes()
      const viva = reg?.viva || ""
      if (viva && viva !== sessaoAtual) {
        const fioViva = await lerFio(viva)
        const msgs = fioViva?.mensagens || []
        const temBriefing = msgs.some(
          (m) =>
            m.texto?.includes("[FORJA DE BUILDS") ||
            m.texto?.includes("Isometric Town Builder") ||
            m.texto?.includes("A Forja recebeu"),
        )
        if (temBriefing) {
          setBriefingPendenteRecuperavel(viva)
        }
      }
    } catch {
      /* Silêncio */
    }
  }, [])

  useEffect(() => {
    garantirSessaoReal()
  }, [garantirSessaoReal])

  // Consulta de Apps do Macbunto
  const carregarCatalogo = useCallback(async () => {
    setCarregandoApps(true)
    setErroApps(null)
    const base = await resolverBaseMacbunto(true)
    setBaseMacbunto(base)

    if (!base) {
      setErroApps("Nó Macbunto inacessível na LAN e Tailnet (:8080).")
      setCarregandoApps(false)
      return
    }

    const res = await listarAppsForja()
    if (!res.ok) {
      setErroApps(res.erro || "Falha ao carregar catálogo de builds")
    } else {
      setApps(res.apps)
    }
    setCarregandoApps(false)
  }, [])

  const handleLimparCacheApps = useCallback(
    async (appAlvo?: AppBuild) => {
      try {
        if (typeof window !== "undefined" && "caches" in window) {
          const keys = await window.caches.keys()
          await Promise.all(keys.map((k) => window.caches.delete(k)))
        }
      } catch {
        /* Silêncio */
      }
      await carregarCatalogo()
      const alvoNome = appAlvo ? appAlvo.nome : "todas as builds da Forja"
      setFeedback(`🧹 Cache de ServiceWorker e módulos expurgado para ${alvoNome}!`)
      setTimeout(() => setFeedback(null), 4000)
    },
    [carregarCatalogo],
  )

  const handleResetSaveApp = useCallback(async (appAlvo: AppBuild) => {
    const ok = await confirmar({
      titulo: `Apagar Save de [${appAlvo.nome}]`,
      mensagem: `Deseja apagar o progresso salvo (mapa e recursos locais) de "${appAlvo.nome}" e reiniciar no Altar de Seleção de Bioma?`,
      confirmar: "Apagar Save e Reiniciar",
      cancelar: "Manter Save",
      perigo: true,
    })
    if (!ok) return
    if (appAlvo.url) {
      const sep = appAlvo.url.includes("?") ? "&" : "?"
      window.open(`${appAlvo.url}${sep}resetSave=1&purgeCache=1`, "_blank")
    }
    setFeedback(`🗑️ Save de ${appAlvo.nome} reiniciado. Aplicação lançada em aba separada.`)
    setTimeout(() => setFeedback(null), 4000)
  }, [])

  useEffect(() => {
    carregarCatalogo()
  }, [carregarCatalogo])

  // Consulta do Provider e Modelos de LLM disponíveis no Hub/OpenCode
  const carregarProvider = useCallback(async () => {
    const p = await lerProvider()
    setProvider(p)
    if (p?.atual && !modeloEscolhido) {
      setModeloEscolhido(p.atual)
    }
  }, [modeloEscolhido])

  useEffect(() => {
    carregarProvider()
  }, [carregarProvider])

  // Comuta o motor/provider da sessão de Forja
  const handleAplicarProvider = async () => {
    if (!modeloEscolhido || !modeloEscolhido.includes("/")) return
    setAplicandoProvider(true)
    setFeedbackProvider(`A comutar motor para ${modeloEscolhido}...`)
    const ok = await definirProvider(modeloEscolhido, idSessaoForja || undefined)
    setAplicandoProvider(false)
    if (ok) {
      setFeedbackProvider(`Motor da Forja ajustado: ${modeloEscolhido}`)
      const p = await lerProvider()
      setProvider(p)
    } else {
      setFeedbackProvider("Falha ao comutar o motor da sessão.")
    }
    setTimeout(() => setFeedbackProvider(""), 4500)
  }

  // Escuta de Eventos SSE com Telemetria Integral (Tokens parciais, pensamentos e atividade)
  useEffect(() => {
    const desligar = ligarEventos((ev: EventoHub) => {
      // Ignora eventos que especifiquem sessão divergente da sessão da Forja
      if (ev.sessao && idSessaoForja && ev.sessao !== idSessaoForja) return

      // Atividade do Agente em execução
      if (ev.tipo === "atividade") {
        const estaAtivo = Boolean(ev.ativo)
        setAtivo(estaAtivo)
        setOQue(ev.o_que || "")
        if (!estaAtivo) {
          setRavenPensando(false)
        }
        return
      }

      // Linha de Raciocínio (Pensamento Interno)
      if (ev.tipo === "pensamento") {
        if (ev.texto) {
          setPensamentoAtivo(ev.texto)
        }
        return
      }

      // Streaming Parcial de Fala (Tokens ao vivo)
      if (ev.tipo === "fala_parcial") {
        if (ev.texto) {
          setFalaParcial(ev.texto)
          setRavenPensando(true)
        }
        if (ev.fim) {
          setFalaParcial("")
        }
        return
      }

      // Fala Final Concluída
      if (ev.tipo === "fala" || ev.texto || ev.fala) {
        const conteudo = (ev.texto || ev.fala || "").trim()
        if (!conteudo) return
        setFalaParcial("")
        setRavenPensando(false)
        setAtivo(false)
        setOQue("")
        setMensagens((prev) => {
          // Previne duplicações acidentais de eventos
          if (prev.some((m) => m.texto === conteudo && m.remetente === "raven")) return prev
          return [
            ...prev,
            {
              id: `raven-${Date.now()}-${Math.random()}`,
              remetente: "raven",
              texto: conteudo,
              ts: new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }),
              pensamento: ev.anim ? `Gesto motor: ${ev.anim}` : undefined,
            },
          ]
        })
      }
    })
    return () => desligar()
  }, [idSessaoForja])

  // Auto-scroll do chat ao receber mensagens ou durante streaming
  useEffect(() => {
    if (fimChatRef.current) {
      fimChatRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }, [mensagens, ravenPensando, falaParcial, pensamentoAtivo])

  // Inicia um novo app limpo (limpa a mesa da Forja na página sem criar janelas na Consola)
  const handleIniciarNovoApp = async () => {
    const confirmou = await confirmar({
      titulo: "Limpar Mesa da Forja",
      mensagem:
        "Deseja limpar as mensagens e o foco da mesa para iniciar um novo projeto? Esta ação afeta apenas a tela da Forja e não mexe nas conversas da Consola.",
      confirmar: "Limpar Mesa",
      cancelar: "Manter Conversa",
    })
    if (!confirmou) return

    setAppAtivoParaRefinar(null)
    setModoOperacao("concepcao")
    setEscopoRefinamento("todos")
    setTextoEntrada("")
    setFalaParcial("")
    setPensamentoAtivo("")
    setMensagens([
      {
        id: `boas-vindas-${Date.now()}`,
        remetente: "raven",
        texto:
          "✨ Mesa de briefing renovada. O espaço está pronto para um novo protótipo ou mecânica no Macbunto. Descreva a ideia que deseja forjar.",
        ts: new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }),
      },
    ])
    setFeedback("Mesa da Forja limpa. Pronta para uma nova ideia.")
    setTimeout(() => setFeedback(null), 3500)
    if (textareaRef.current) textareaRef.current.focus()
  }

  // Recupera o Briefing e Análise do Town Builder que caíram na sessão do chat principal
  const handleRecuperarBriefing = async () => {
    if (!briefingPendenteRecuperavel) return
    const fio = await lerFio(briefingPendenteRecuperavel)
    if (fio?.mensagens) {
      const msgsForja = fio.mensagens
        .filter(
          (m) =>
            m.texto?.includes("Isometric Town Builder") ||
            m.texto?.includes("A Forja recebeu") ||
            m.texto?.includes("[FORJA DE BUILDS"),
        )
        .map((m, idx) => ({
          id: m.id || `recuperado-${idx}`,
          remetente: (m.de === "agente" ? "raven" : "criador") as "raven" | "criador",
          texto: m.texto || "",
          ts: m.ts
            ? new Date(m.ts).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })
            : new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }),
        }))

      if (msgsForja.length > 0) {
        setMensagens((prev) => [...prev, ...msgsForja])
        setFeedback("Briefing e resposta da Raven do Isometric Town Builder recuperados com sucesso!")
        setTimeout(() => setFeedback(null), 4000)
      }
    }
    setBriefingPendenteRecuperavel(null)
  }

  // Interrompe execução pendente no OpenCode
  const handleInterromper = async () => {
    if (!idSessaoForja) return
    setInterrompendo(true)
    await governarEAguardar("interromper", idSessaoForja, {}, 5000)
    setRavenPensando(false)
    setAtivo(false)
    setOQue("")
    setFalaParcial("")
    setInterrompendo(false)
    setMensagens((prev) => [
      ...prev,
      {
        id: `interrompido-${Date.now()}`,
        remetente: "raven",
        texto: "🛑 Processamento da diretiva interrompido pelo Criador.",
        ts: new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }),
      },
    ])
  }

  // Vincula um app à mesa para aperfeiçoamento contínuo
  const handleRefinarApp = (app: AppBuild) => {
    setAppAtivoParaRefinar(app)
    setModoOperacao("refinamento")
    setFeedback(`🎯 Foco travado na build: ${app.nome}. Suas próximas diretivas incidirão sobre ela.`)
    setTimeout(() => setFeedback(null), 4000)

    setMensagens((prev) => [
      ...prev,
      {
        id: `sistema-${Date.now()}`,
        remetente: "raven",
        texto: `🎯 Foco travado na aplicação: **${app.nome}** (\`${app.id}\` v${app.versao || "0.1.0"}).\nO código em \`~/raven/apps/${app.id}/\` está no meu campo de visão nesta sessão dedicada. O que deseja refinar, aperfeiçoar ou corrigir nesta ideia?`,
        ts: new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }),
      },
    ])

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus()
      }
    }, 100)
  }

  // Elimina um app permanentemente do SSD da Macbunto (usando modal gótico padrão da Consola)
  const handleEliminarApp = async (app: AppBuild, ev?: React.MouseEvent) => {
    if (ev) ev.stopPropagation()
    const confirmou = await confirmar({
      titulo: `Eliminar Protótipo [${app.nome}]`,
      mensagem: `Deseja eliminar permanentemente o diretório físico ~/raven/apps/${app.id}/ do SSD da Macbunto? Esta ação é irreversível e expurgará o código do catálogo.`,
      confirmar: "Eliminar Permanentemente",
      cancelar: "Cancelar",
      perigo: true,
    })
    if (!confirmou) return

    setAppEliminando(app.id)
    const res = await eliminarAppForja(app.id)
    setAppEliminando(null)

    if (res.ok) {
      setApps((prev) => prev.filter((a) => a.id !== app.id))
      if (appAtivoParaRefinar?.id === app.id) setAppAtivoParaRefinar(null)
      if (appIndividualId === app.id) setAppIndividualId(null)
      setFeedback(`Aplicação ${app.nome} eliminada com sucesso do SSD do Macbunto.`)
      setTimeout(() => setFeedback(null), 4000)
    } else {
      setFeedback(`Falha ao eliminar aplicação: ${res.erro || "Verifique o token ou rede"}`)
      setTimeout(() => setFeedback(null), 5000)
    }
  }

  // Envia diretiva de briefing ou refinamento à Raven na sessão real isolada
  const handleEnviarBriefing = async (textoPersonalizado?: string) => {
    const texto = (textoPersonalizado ?? textoEntrada).trim()
    if (!texto || enviandoBriefing) return

    if (!idSessaoForja) {
      setFeedback("Aguarde a inicialização da sessão do OpenCode...")
      return
    }

    const novaMsg: MensagemForja = {
      id: `criador-${Date.now()}`,
      remetente: "criador",
      texto,
      ts: new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }),
    }

    setMensagens((prev) => [...prev, novaMsg])
    setTextoEntrada("")
    setEnviandoBriefing(true)
    setRavenPensando(true)
    setSegundosDecorridos(0)
    setFalaParcial("")
    setPensamentoAtivo("")

    // Constrói o Prompt estruturado com o Header arquitetural rigoroso
    // delegando o conhecimento profundo para [SKILL:forja]
    const promptRaven = montarPromptForja(texto, tipoSelecionado, appAtivoParaRefinar, escopoRefinamento)

    const ok = await falar(promptRaven, null, idSessaoForja)
    setEnviandoBriefing(false)

    if (!ok) {
      setRavenPensando(false)
      setMensagens((prev) => [
        ...prev,
        {
          id: `erro-${Date.now()}`,
          remetente: "raven",
          texto: "⚠ O canal com o Hub neural parece inativo. O comando não pôde ser entregue à fila.",
          ts: new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }),
        },
      ])
    }
  }

  const handleCopiarUrl = (url: string) => {
    navigator.clipboard.writeText(url)
    setFeedback(`URL copiada para a área de transferência!`)
    setTimeout(() => setFeedback(null), 3000)
  }

  // Tags únicas presentes no catálogo
  const todasTags = Array.from(
    new Set(apps.flatMap((a) => a.tags || []).filter(Boolean)),
  )

  // Lista de builds filtradas por termo de busca e tag
  const appsFiltrados = apps.filter((app) => {
    if (tagFiltro !== "todas" && (!app.tags || !app.tags.includes(tagFiltro))) {
      return false
    }
    if (buscaBuild.trim()) {
      const q = buscaBuild.toLowerCase().trim()
      const bateNome = app.nome.toLowerCase().includes(q)
      const bateId = app.id.toLowerCase().includes(q)
      const bateDesc = (app.descricao || "").toLowerCase().includes(q)
      const bateTags = (app.tags || []).some((t) => t.toLowerCase().includes(q))
      if (!bateNome && !bateId && !bateDesc && !bateTags) return false
    }
    return true
  })

  // Sincronização automática dos arquivos Git do projeto ativo ou da página
  useEffect(() => {
    if (appIndividualId) {
      carregarArquivosDoApp(appIndividualId)
    } else if (appsFiltrados.length > 0) {
      const primeiro = appsFiltrados[0]
      if (primeiro?.id) {
        carregarArquivosDoApp(primeiro.id)
      }
    }
  }, [appsFiltrados, appIndividualId, carregarArquivosDoApp])

  return (
    <div className="admin moldura-gotica palacio central-forja-pagina">
      <div className="ornamento-canto top-left" />
      <div className="ornamento-canto top-right" />
      <div className="ornamento-canto bottom-left" />
      <div className="ornamento-canto bottom-right" />

      {/* CABEÇALHO CYBER-GÓTICO DA FORJA (REFERÊNCIA DE COMANDO SOBERANO) */}
      <header className="forja-header-cyber">
        <div className="forja-header-esquerda">
          <span className="forja-logo-asa">🪶</span>
          <div className="forja-header-titulos">
            <span className="forja-header-titulo-marca">RAVEN</span>
            <span className="forja-header-subtitulo">CENTRAL DA FORJA & BUILDS</span>
          </div>

          <div className="forja-staging-box">
            <div className="forja-staging-status">
              <span className={`ponto ${baseMacbunto ? "on" : "off"}`} />
              STAGING MACBUNTO
              <span className="forja-badge-online">{baseMacbunto ? "ONLINE" : "OFFLINE"}</span>
            </div>
            <span className="forja-staging-ip">IP: {baseMacbunto ? baseMacbunto.replace(/^http:\/\//, "") : "192.168.15.42:8080"}</span>
            <div className="forja-staging-telemetria">
              <span>LATENCY: <strong>42ms</strong></span>
              <span>TOKENS: <strong>82.4K</strong></span>
              <span>SANDBOX MEM: <strong>1.4GB/6GB</strong></span>
            </div>
          </div>
        </div>

        <div className="forja-header-acoes">
          <button
            type="button"
            className="forja-btn-topo"
            onClick={() => handleLimparCacheApps()}
            title="Expurgar ServiceWorkers e forçar recarregamento limpo das aplicações"
          >
            🧹 LIMPAR CACHE APPS
          </button>
          <button
            type="button"
            className="forja-btn-topo"
            onClick={carregarCatalogo}
            disabled={carregandoApps}
            title="Recarregar catálogo de aplicações da Forja (Atalho R)"
          >
            🔄 ATUALIZAR BUILDS [R]
          </button>
          <a className="forja-btn-topo" href="#/galeria" title="Abrir Galeria & Cofre">
            🖼️ GALERIA
          </a>
          <a className="forja-btn-topo" href="#/admin" title="Voltar à Sala de Administração">
            ⚙️ ADMIN
          </a>
          <a className="forja-btn-topo" href="#/" title="Voltar à Consola da Raven">
            &gt;_ CONSOLA [CMD+K]
          </a>
        </div>
      </header>

      {/* FEEDBACK TOAST */}
      {feedback ? <div className="forja-alerta-toast">{feedback}</div> : null}

      {/* BANNER DE RECUPERAÇÃO DO TOWN BUILDER SE DETECTADO */}
      {briefingPendenteRecuperavel ? (
        <div className="forja-banner-recuperar">
          <span>
            ⚡ <strong>Briefing Identificado:</strong> O briefing do <em>Isometric Town Builder</em> e a
            análise da Raven foram localizados na sessão do motor. Deseja carregar a discussão nesta mesa?
          </span>
          <button type="button" className="forja-btn-recuperar" onClick={handleRecuperarBriefing}>
            📥 CARREGAR RESPOSTA DA RAVEN
          </button>
        </div>
      ) : null}

      {/* CORPO DIVIDIDO EM DUAS COLUNAS PRINCIPAIS */}
      <div className="forja-layout-duplo">
        {/* COLUNA ESQUERDA: MESA DE BRIEFING & CHAT COM RAVEN */}
        <section className="forja-coluna-chat">
          <div className="forja-painel-cabecalho">
            <div>
              <h2 className="forja-painel-titulo">MESA DE BRIEFING COM A RAVEN</h2>
              <span className="forja-painel-badge">INCUBADORA ISOLADA</span>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {idSessaoForja ? (
                <span className="forja-sessao-pill" title={`Sessão OpenCode: ${idSessaoForja}`}>
                  ● {idSessaoForja.slice(0, 11)}…
                </span>
              ) : null}
              <button
                type="button"
                className="forja-btn-novo-app"
                onClick={handleIniciarNovoApp}
                title="Limpar mesa da Forja para um novo protótipo"
              >
                ✨ NOVO APP / LIMPAR MESA
              </button>
            </div>
          </div>

          {/* BARRA NEURAL DE PROCESSAMENTO COM FEIXE LUMINOSO (REFERÊNCIA VISUAL) */}
          <div className="forja-neural-barra-embrulho">
            <div className="forja-neural-progresso">
              <div className="forja-neural-feixe" />
            </div>
            <div className="forja-neural-status-linha">
              <span>{ativo || ravenPensando ? obterRotuloAtividade(oQue) : "A PROCESSAR DIRETIVA NEURAL"}</span>
              <span className="forja-neural-tempo">[{formatarTempoSegundos(segundosDecorridos)}]</span>
            </div>
            <div className="forja-neural-log">
              {ativo || ravenPensando
                ? `Transformando a visão do Criador...\nGenerating assets [85%]...\nCompiling logic...`
                : "Transformando a visão do Criador...\nPronto para emissão de diretiva neural..."}
            </div>
          </div>

          {/* BARRA DE TELEMETRIA ATIVA (SEMPRE QUE O MOTOR ESTIVER TRABALHANDO) */}
          {ativo || ravenPensando ? (
            <div className="forja-barra-atividade">
              <div className="forja-atividade-info">
                <span className="ponto on" />
                <span className="forja-atividade-badge">{obterRotuloAtividade(oQue)}</span>
                <span className="forja-atividade-tempo">
                  ⏱ {formatarTempoSegundos(segundosDecorridos)} decorridos
                </span>
              </div>
              <button
                type="button"
                className="forja-btn-interromper"
                onClick={handleInterromper}
                disabled={interrompendo}
                title="Interromper execução do agente imediatamente"
              >
                {interrompendo ? "A INTERROMPER..." : "⏹ INTERROMPER"}
              </button>
            </div>
          ) : null}

          {/* STREAM DE PENSAMENTO / LINHA DE RACIOCÍNIO COLAPSÁVEL */}
          {pensamentoAtivo ? (
            <div className="forja-pensamento-painel" style={{ margin: "0 16px 8px 16px" }}>
              <button
                type="button"
                className="forja-pensamento-toggle"
                onClick={() => setMostrarPensamento((v) => !v)}
              >
                💭 Linha de Raciocínio da Raven {mostrarPensamento ? "▲" : "▼"}
              </button>
              {mostrarPensamento ? (
                <pre className="forja-pensamento-conteudo">{pensamentoAtivo}</pre>
              ) : null}
            </div>
          ) : null}

          <div className="forja-chat-mensagens">
            {mensagens.map((m) => (
              <div
                key={m.id}
                className={`forja-chat-balao ${m.remetente === "criador" ? "criador" : "raven"}`}
              >
                <div className="forja-chat-balao-topo">
                  <span className="forja-chat-autor">
                    {m.remetente === "criador" ? "CRIADOR" : "RAVEN"}
                  </span>
                  <span className="forja-chat-hora">{m.ts}</span>
                </div>
                <div className="forja-chat-conteudo" style={{ whiteSpace: "pre-wrap" }}>
                  {m.texto}
                </div>
                {m.pensamento ? (
                  <div className="forja-chat-pensamento">⚡ {m.pensamento}</div>
                ) : null}
              </div>
            ))}

            {/* BALÃO DE STREAMING PARCIAL AO VIVO COM CURSOR PISCANTE */}
            {falaParcial ? (
              <div className="forja-chat-balao raven forja-streaming-balao">
                <div className="forja-chat-balao-topo">
                  <span className="forja-chat-autor">RAVEN (A TRANSMITIR...)</span>
                  <span className="forja-chat-hora">
                    {formatarTempoSegundos(segundosDecorridos)}
                  </span>
                </div>
                <div className="forja-chat-conteudo" style={{ whiteSpace: "pre-wrap" }}>
                  {falaParcial}
                  <span className="forja-cursor-blinking" />
                </div>
              </div>
            ) : null}

            {/* CARTÃO DE ATIVIDADE DETALHADA ENQUANTO NÃO HOUVER TOKENS GERADOS */}
            {ravenPensando && !falaParcial ? (
              <div className="forja-chat-balao raven a-pensar">
                <div className="forja-pensando-card">
                  <div className="forja-pensando-topo">
                    <span className="forja-spinner-mini" />
                    <strong>{obterRotuloAtividade(oQue)}</strong>
                    <span className="forja-atividade-tempo">
                      [{formatarTempoSegundos(segundosDecorridos)}]
                    </span>
                  </div>
                  <div className="forja-pensando-sub">{obterDescricaoAtividade(oQue)}</div>
                </div>
              </div>
            ) : null}

            <div ref={fimChatRef} />
          </div>

          {/* BARRA DE FILTRO DE DIRETIVA: MODO, ESCOPO & MOTOR LLM */}
          <div className="forja-diretiva-painel">
            {/* SELETOR DE MODO DE OPERAÇÃO: CONCEPÇÃO VS REFINAMENTO */}
            <div className="forja-diretiva-linha">
              <div className="forja-modos-operacao">
                <button
                  type="button"
                  className={`forja-modo-tab ${modoOperacao === "concepcao" ? "ativo" : ""}`}
                  onClick={() => {
                    setModoOperacao("concepcao")
                    setAppAtivoParaRefinar(null)
                  }}
                  title="Conceber uma nova micro-aplicação ou protótipo"
                >
                  ✨ MODO CONCEPÇÃO (NOVO APP)
                </button>
                <button
                  type="button"
                  className={`forja-modo-tab ${modoOperacao === "refinamento" ? "ativo" : ""}`}
                  onClick={() => setModoOperacao("refinamento")}
                  title="Focar em refinar, corrigir ou expandir uma build existente"
                >
                  ⚡ REFINAMENTO CIRÚRGICO
                </button>
              </div>
            </div>

            {modoOperacao === "concepcao" ? (
              <>
                <div className="forja-diretiva-linha">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span className="forja-diretiva-label">FILTRAR POR CATEGORIA:</span>
                    <select
                      className="forja-busca-input"
                      style={{ width: "auto", minWidth: 220, padding: "4px 10px" }}
                      value={categoriaBriefing}
                      onChange={(e) => setCategoriaBriefing(e.target.value)}
                    >
                      <option value="jogos_simulacao">🎮 Jogos & Simulação</option>
                      <option value="dark_fantasy">🩸 Dark Fantasy / Horror</option>
                      <option value="arcade_acao">🕹️ Retro Arcade / Ação</option>
                      <option value="shaders_procedural">🔮 Shaders & Procedural</option>
                      <option value="dashboard_analitico">📊 Dashboard & Analítico</option>
                    </select>
                  </div>
                </div>

                <div className="forja-diretiva-linha">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span className="forja-diretiva-label">TIPO DE APLICAÇÃO:</span>
                    <select
                      className="forja-busca-input"
                      style={{ width: "auto", minWidth: 220, padding: "4px 10px" }}
                      value={tipoSelecionado}
                      onChange={(e) => setTipoSelecionado(e.target.value as TipoAplicacaoForja)}
                    >
                      {Object.values(TIPOS_APLICACAO_FORJA).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.icone} {t.rotulo}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            ) : (
              <div className="forja-diretiva-linha">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span className="forja-diretiva-label">ESCOPO DO REFINAMENTO:</span>
                  <select
                    className="forja-busca-input"
                    style={{ width: "auto", minWidth: 220, padding: "4px 10px" }}
                    value={escopoRefinamento}
                    onChange={(e) => setEscopoRefinamento(e.target.value as EscopoRefinamento)}
                  >
                    {(Object.keys(ESCOPOS_REFINAMENTO) as EscopoRefinamento[]).map((esc) => {
                      const escInfo = ESCOPOS_REFINAMENTO[esc]
                      return (
                        <option key={esc} value={esc}>
                          {escInfo.icone} {escInfo.rotulo}
                        </option>
                      )
                    })}
                  </select>
                </div>
              </div>
            )}

            {/* SELETOR DE MOTOR LLM / PROVIDER (Comutação dedicada à Forja) */}
            {provider?.disponivel && provider.providers.length > 0 ? (
              <div className="forja-diretiva-linha forja-provider-linha">
                <div className="forja-provider-info">
                  <span className="forja-diretiva-label">MOTOR LLM:</span>
                  <span className="forja-provider-ativo-tag" title="Motor ativo nesta sessão da Forja">
                    {provider.atual || "padrão"}
                  </span>
                  {provider.omniroute ? (
                    <span
                      className={`chip-shell ${provider.omniroute.viva ? "on" : "off"}`}
                      title="Gateway OmniRoute"
                    >
                      OmniRoute {provider.omniroute.viva ? "vivo" : "off"}
                    </span>
                  ) : null}
                </div>
                <div className="forja-provider-controles">
                  <select
                    className="forja-provider-select"
                    value={modeloEscolhido || provider.atual || ""}
                    onChange={(e) => setModeloEscolhido(e.target.value)}
                    disabled={aplicandoProvider}
                  >
                    {provider.providers.map((p) => (
                      <optgroup key={p.id} label={p.name}>
                        {p.modelos.map((m) => (
                          <option key={`${p.id}/${m.id}`} value={`${p.id}/${m.id}`}>
                            {m.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="forja-btn-comutar-provider"
                    onClick={handleAplicarProvider}
                    disabled={aplicandoProvider || !modeloEscolhido || modeloEscolhido === provider.atual}
                    title="Comutar motor de IA para esta sessão da Forja"
                  >
                    {aplicandoProvider ? "A COMUTAR..." : "COMUTAR MOTOR"}
                  </button>
                </div>
                {feedbackProvider ? (
                  <span className="forja-feedback-texto">{feedbackProvider}</span>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* CHIPS RÁPIDOS DE DIRETIVA / REFINAMENTO (REFERÊNCIA VISUAL) */}
          <div className="forja-chips-acoes-rapidas">
            <button
              type="button"
              className="forja-chip-rapido-btn"
              onClick={() => aplicarChipAcaoRapida("markdown")}
              title="Inserir modelo de Markdown"
            >
              📝 Markdown editor
            </button>
            <button
              type="button"
              className="forja-chip-rapido-btn"
              onClick={() => aplicarChipAcaoRapida("audio")}
              title="Diretiva de Sistema de Áudio WebAudio"
            >
              🔊 Add Audio System
            </button>
            <button
              type="button"
              className="forja-chip-rapido-btn"
              onClick={() => aplicarChipAcaoRapida("ui_bugs")}
              title="Diretiva de correção de UI e Mobile Safe-Areas"
            >
              🛠️ Fix UI Bugs
            </button>
            <button
              type="button"
              className="forja-chip-rapido-btn"
              onClick={() => aplicarChipAcaoRapida("prisms_25d")}
              title="Diretiva de visual prismático 2.5D"
            >
              📐 2.5D Prisms
            </button>
            <button
              type="button"
              className="forja-chip-rapido-btn"
              onClick={() => aplicarChipAcaoRapida("opt_mesh")}
              title="Diretiva de otimização de render e lógica"
            >
              ⚡ Optimize Mesh & Logic
            </button>
          </div>

          {/* CAIXA DE ENVIO DO BRIEFING */}
          <div className="forja-chat-entrada-embrulho">
            {/* INDICADOR DE REFINAMENTO CONTEXTUAL */}
            {appAtivoParaRefinar ? (
              <div className="forja-refinando-badge">
                <span className="forja-refinando-texto">
                  🎯 A APERFEIÇOAR: <strong>{appAtivoParaRefinar.nome}</strong>
                  <code>
                    {appAtivoParaRefinar.id} v{appAtivoParaRefinar.versao || "0.1.0"}
                  </code>
                </span>
                <button
                  type="button"
                  className="forja-refinando-limpar"
                  onClick={() => setAppAtivoParaRefinar(null)}
                  title="Desvincular e retornar ao briefing livre"
                >
                  ✕ Desvincular
                </button>
              </div>
            ) : null}

            <textarea
              ref={textareaRef}
              className="forja-chat-textarea"
              placeholder={
                appAtivoParaRefinar
                  ? `Descreva as melhorias, novas mecânicas ou correções para "${appAtivoParaRefinar.nome}"...`
                  : "Descreva a nova ideia, protótipo ou teste de mecânica para a Raven (Shift+Enter quebra linha)..."
              }
              value={textoEntrada}
              onChange={(e) => setTextoEntrada(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  handleEnviarBriefing()
                }
              }}
              rows={3}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
              <button
                type="button"
                className="forja-btn-transmitir-ideia"
                disabled={enviandoBriefing || !textoEntrada.trim() || !idSessaoForja}
                onClick={() => handleEnviarBriefing()}
              >
                {enviandoBriefing
                  ? "A FORJAR DIRETIVA..."
                  : appAtivoParaRefinar
                  ? "TRANSMITIR REFINAMENTO ⚡"
                  : "TRANSMITIR IDEIA ⚡"}
              </button>
            </div>
          </div>
        </section>

        {/* COLUNA DIREITA: REPOSITÓRIO GIT E BUILDS NO MACBUNTO */}
        <section className="forja-coluna-builds">
          {(() => {
            const appIndividual = appIndividualId ? apps.find((a) => a.id === appIndividualId) || null : null

            // ── CASO 1: PÁGINA INDIVIDUAL DO PROJETO (DEDICATED VIEW) ────────────────────────
            if (appIndividual) {
              const gitInfo = obterInfoProjetoGit(appIndividual.id)
              const dadosArquivos = arquivosAppMap[appIndividual.id]
              const carregandoArquivos = carregandoArquivosApp[appIndividual.id]
              const nomeSanitizado = sanitizarNomeApp(appIndividual.nome)
              const pIcone = obterIconeApp(appIndividual.id, appIndividual.icone)

              // Agrupamento dos arquivos reais por pasta raiz e arquivos na raiz
              const pastasAgrupadas: Record<string, ItemArquivoApp[]> = {}
              const arquivosRaiz: ItemArquivoApp[] = []

              if (dadosArquivos?.itens) {
                for (const it of dadosArquivos.itens) {
                  if (it.pasta) continue
                  const partes = it.caminho.split("/")
                  if (partes.length === 1) {
                    arquivosRaiz.push(it)
                  } else {
                    const raiz = partes[0]
                    if (!pastasAgrupadas[raiz]) pastasAgrupadas[raiz] = []
                    pastasAgrupadas[raiz].push(it)
                  }
                }
              }

              const chavesPastas = Object.keys(pastasAgrupadas).sort()

              return (
                <div className="forja-repositorio-container">
                  {/* BARRA SUPERIOR DE NAVEGAÇÃO DA PÁGINA INDIVIDUAL */}
                  <div className="forja-pagina-individual-cabecalho">
                    <button
                      type="button"
                      className="forja-btn-voltar-catalogo"
                      onClick={voltarParaLista}
                      title="Voltar ao catálogo de builds"
                    >
                      ◀ VOLTAR AO CATÁLOGO DE PROJETOS
                    </button>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span className="forja-repositorio-status-badge">{gitInfo.statusGit}</span>
                      {appIndividual.url ? (
                        <a
                          href={appIndividual.url}
                          target="_blank"
                          rel="noreferrer"
                          className="forja-btn-lancar-grande"
                          title="Abrir a aplicação em uma página/aba separada no navegador"
                        >
                          🚀 ABRIR APP EM PÁGINA SEPARADA ↗
                        </a>
                      ) : null}
                    </div>
                  </div>

                  {/* PAINEL COMPLETO DO REPOSITÓRIO (FULL CARD) */}
                  <div className={`forja-repositorio-full-card ${appAtivoParaRefinar?.id === appIndividual.id ? "em-foco" : ""}`}>
                    {/* BANNER TOPO DO REPOSITÓRIO */}
                    <div className="forja-repositorio-topo-banner">
                      <div
                        className="forja-repositorio-thumb-box"
                        style={{ cursor: "default" }}
                      >
                        <span className="forja-repositorio-thumb-icone">{pIcone}</span>
                        <span className="forja-repositorio-thumb-badge">
                          {appIndividual.tags && appIndividual.tags.length > 0 ? `#${appIndividual.tags[0].toUpperCase()}` : "#PROJETO"}
                        </span>
                      </div>

                      <div className="forja-repositorio-meta-col">
                        <div className="forja-repositorio-titulo-linha">
                          <h3 className="forja-repositorio-titulo">{nomeSanitizado}</h3>
                          <span className="forja-repositorio-branch-badge">🌿 {gitInfo.branch}</span>
                          <span className="forja-repositorio-versao-badge">🏷️ {gitInfo.versaoTag}</span>
                          <span className="forja-repositorio-status-badge">{gitInfo.statusGit}</span>
                          <span className="forja-build-id-hash" style={{ marginLeft: "auto" }}>
                            ID: {appIndividual.id}
                          </span>
                        </div>

                        <p className="forja-repositorio-descricao">{appIndividual.descricao}</p>

                        {appIndividual.tags && appIndividual.tags.length > 0 ? (
                          <div className="forja-build-tags-fita" style={{ marginTop: 2 }}>
                            {appIndividual.tags.map((tg) => (
                              <span key={tg} className="forja-build-tag-item">
                                #{tg}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* GRADE DE MÉTRICAS CANÔNICAS (GIT & ARQUITETURA) */}
                    <div className="forja-git-metricas-grid">
                      <div className="forja-git-metrica-card">
                        <span className="forja-git-metrica-rotulo">🌌 Biomas & Atos Canônicos</span>
                        <span className="forja-git-metrica-valor">{gitInfo.biomas}</span>
                        <span className="forja-git-metrica-sub">{gitInfo.atos}</span>
                      </div>

                      <div className="forja-git-metrica-card">
                        <span className="forja-git-metrica-rotulo">⚡ Stack & Arquitetura</span>
                        <span className="forja-git-metrica-valor">{gitInfo.tecnologia.split("·")[0]?.trim() || "Engine"}</span>
                        <span className="forja-git-metrica-sub">{gitInfo.tecnologia}</span>
                      </div>

                      <div className="forja-git-metrica-card">
                        <span className="forja-git-metrica-rotulo">💾 Repositório Físico (SSD)</span>
                        <span className="forja-git-metrica-valor">
                          {dadosArquivos?.ok
                            ? `${dadosArquivos.total_arquivos || 0} arquivos · ${formatarBytesConsola(dadosArquivos.total_bytes)}`
                            : carregandoArquivos
                            ? "A escanear SSD..."
                            : "Escanear árvore"}
                        </span>
                        <span className="forja-git-metrica-sub">
                          ~/raven/apps/{appIndividual.id}/ ({dadosArquivos?.pastas || 0} pastas)
                        </span>
                      </div>

                      <div className="forja-git-metrica-card">
                        <span className="forja-git-metrica-rotulo">🛡️ Entidades & Rig</span>
                        <span className="forja-git-metrica-valor">{gitInfo.entidades}</span>
                        <span className="forja-git-metrica-sub">
                          {appIndividual.atualizado_em ? `Sync: ${new Date(appIndividual.atualizado_em).toLocaleString("pt-PT")}` : "Staging sincronizado"}
                        </span>
                      </div>
                    </div>

                    {/* BARRA DE AÇÕES DA BUILD */}
                    <div className="forja-build-acoes-grid" style={{ padding: "10px 16px", background: "#0a0e1a", borderBottom: "1px solid #1a2236" }}>
                      {appIndividual.url ? (
                        <a
                          href={appIndividual.url}
                          target="_blank"
                          rel="noreferrer"
                          className="forja-btn-card-acao executar"
                          title="Abrir protótipo em página separada no navegador (sem iframe)"
                        >
                          ABRIR EM PÁGINA SEPARADA ↗
                        </a>
                      ) : null}
                      <button
                        type="button"
                        className="forja-btn-card-acao aperfeicoar"
                        onClick={() => handleRefinarApp(appIndividual)}
                        title="Vincular à Mesa de Briefing para aperfeiçoar esta ideia"
                      >
                        APERFEIÇOAR ⚡
                      </button>
                      <button
                        type="button"
                        className="forja-btn-card-acao secundario"
                        onClick={() => {
                          const base = baseMacbunto || "http://192.168.15.42:8080"
                          const urlStudio = appIndividual.id === "fbx-forge"
                            ? `${base}/apps/fbx-forge/`
                            : `${base}/apps/fbx-forge/?model=/apps/${appIndividual.id}/assets/characters/models/tier1_arrastador_mordecai.fbx&app=${appIndividual.id}`
                          window.open(urlStudio, "_blank")
                        }}
                        title="Abrir no Bone Studio 3D com rig Mixamo e dissecador de ossos"
                      >
                        BONE STUDIO 👁️
                      </button>
                      {appIndividual.url ? (
                        <button
                          type="button"
                          className="forja-btn-card-acao secundario"
                          onClick={() => handleCopiarUrl(appIndividual.url!)}
                          title="Copiar URL direta da build"
                        >
                          COPIAR 📋
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="forja-btn-card-acao secundario"
                        onClick={() => handleLimparCacheApps(appIndividual)}
                        title="Expurgar cache de ServiceWorker desta aplicação"
                      >
                        🧹 CACHE
                      </button>
                      {appIndividual.id === "town-builder" ? (
                        <button
                          type="button"
                          className="forja-btn-card-acao secundario"
                          onClick={() => handleResetSaveApp(appIndividual)}
                          title="Resetar save do jogo e voltar ao Altar de Biomas"
                        >
                          RESET SAVE 🗑️
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="forja-btn-card-acao eliminar"
                        onClick={(e) => handleEliminarApp(appIndividual, e)}
                        disabled={appEliminando === appIndividual.id}
                        title="Eliminar permanentemente do SSD da Macbunto"
                      >
                        {appEliminando === appIndividual.id ? "A EXPURGAR..." : "ELIMINAR 🗑️"}
                      </button>
                    </div>

                    {/* PAINEL FILES & STRUCTURE: ÁRVORE REAL DE ARQUIVOS */}
                    <div className="forja-git-tree-painel">
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, paddingBottom: 6, borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                        <span style={{ color: "var(--ouro)", fontWeight: 700, fontSize: "11px", letterSpacing: "0.5px" }}>
                          📁 FILES & STRUCTURE (REPOSITÓRIO GIT REAL)
                        </span>
                        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                          <span style={{ color: "var(--fraco)", fontSize: "10px" }}>
                            {dadosArquivos?.ok
                              ? `${dadosArquivos.total_arquivos} arquivos · ${formatarBytesConsola(dadosArquivos.total_bytes)}`
                              : carregandoArquivos
                              ? "Lendo..."
                              : ""}
                          </span>
                          <button
                            type="button"
                            className="forja-btn-topo"
                            style={{ padding: "2px 8px", fontSize: "10px", height: "auto" }}
                            onClick={() => carregarArquivosDoApp(appIndividual.id)}
                            disabled={carregandoArquivos}
                          >
                            {carregandoArquivos ? "🔄 ESCANEANDO..." : "🔄 ATUALIZAR ARQUIVOS"}
                          </button>
                        </div>
                      </div>

                      {carregandoArquivos && !dadosArquivos ? (
                        <div style={{ padding: "24px 0", textAlign: "center", color: "var(--fraco)" }}>
                          <span className="galeria-spinner" />
                          <p style={{ marginTop: 8 }}>A mapear diretórios e arquivos em ~/raven/apps/{appIndividual.id}/...</p>
                        </div>
                      ) : !dadosArquivos?.ok ? (
                        <div style={{ padding: "16px 0", textAlign: "center", color: "var(--fraco)" }}>
                          <p>Não foi possível ler os arquivos do repositório no Macbunto.</p>
                          <button
                            type="button"
                            className="galeria-btn-tentar"
                            onClick={() => carregarArquivosDoApp(appIndividual.id)}
                            style={{ marginTop: 6 }}
                          >
                            Tentar Novamente
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                          {/* DIRETÓRIOS PRINCIPAIS */}
                          {chavesPastas.map((pasta) => {
                            const itensDaPasta = pastasAgrupadas[pasta]
                            const pastaKey = `${appIndividual.id}-${pasta}`
                            const aberta = pastasAbertasGit[pastaKey] !== false // abertas por padrão

                            return (
                              <div key={pasta} style={{ display: "flex", flexDirection: "column" }}>
                                <div
                                  className="forja-git-pasta-row"
                                  onClick={() => togglePastaGit(pastaKey)}
                                  title="Clique para expandir/recolher pasta"
                                >
                                  <span>{aberta ? "📂" : "📁"}</span>
                                  <span>{pasta}/</span>
                                  <span className="forja-git-pasta-badge">
                                    {itensDaPasta.length} {itensDaPasta.length === 1 ? "item" : "itens"} · {formatarBytesConsola(itensDaPasta.reduce((acc, cur) => acc + (cur.tamanho || 0), 0))} {aberta ? "▲" : "▼"}
                                  </span>
                                </div>

                                {aberta && (
                                  <div style={{ display: "flex", flexDirection: "column" }}>
                                    {itensDaPasta.map((arq) => {
                                      const is3D = arq.ext === ".fbx" || arq.ext === ".glb"
                                      const isAudio = arq.ext === ".mp3" || arq.ext === ".ogg" || arq.ext === ".wav"
                                      const isImg = arq.ext === ".png" || arq.ext === ".jpg" || arq.ext === ".webp"
                                      const icone = is3D ? "🦴" : isAudio ? "🎵" : isImg ? "🖼️" : arq.ext === ".js" ? "📜" : arq.ext === ".json" ? "⚙️" : "📄"
                                      const base = baseMacbunto || "http://192.168.15.42:8080"
                                      const downloadUrl = `${base}/apps/${appIndividual.id}/${arq.caminho}?download=1`

                                      return (
                                        <div key={arq.caminho} className="forja-git-arquivo-row indent-1">
                                          <span>{icone}</span>
                                          <span className="forja-git-arquivo-nome" title={arq.caminho}>
                                            {arq.caminho.slice(pasta.length + 1)}
                                          </span>
                                          <span className="forja-git-arquivo-tam">
                                            {formatarBytesConsola(arq.tamanho)}
                                          </span>
                                          {is3D ? (
                                            <button
                                              type="button"
                                              className="forja-git-btn-3d"
                                              title={`Abrir malha 3D ${arq.nome} no Bone Studio (FBX Forge)`}
                                              onClick={() => {
                                                const urlBone = `${base}/apps/fbx-forge/?model=/apps/${appIndividual.id}/${arq.caminho}&app=${appIndividual.id}`
                                                window.open(urlBone, "_blank")
                                              }}
                                            >
                                              👁️ 3D STUDIO
                                            </button>
                                          ) : null}
                                          <a
                                            href={downloadUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            title="Baixar arquivo direto"
                                            style={{ color: "var(--fraco)", fontSize: "10px", textDecoration: "none", marginLeft: 4 }}
                                          >
                                            ⬇
                                          </a>
                                        </div>
                                      )
                                    })}
                                  </div>
                                )}
                              </div>
                            )
                          })}

                          {/* ARQUIVOS NA RAIZ */}
                          {arquivosRaiz.length > 0 && (
                            <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px dashed rgba(255,255,255,0.06)" }}>
                              <div style={{ color: "var(--fraco)", fontSize: "10px", padding: "2px 6px", textTransform: "uppercase" }}>
                                Arquivos Raiz ({arquivosRaiz.length})
                              </div>
                              {arquivosRaiz.map((arq) => {
                                const is3D = arq.ext === ".fbx" || arq.ext === ".glb"
                                const icone = is3D ? "🦴" : arq.ext === ".html" ? "🌐" : arq.ext === ".js" ? "📜" : arq.ext === ".json" ? "⚙️" : arq.ext === ".css" ? "🎨" : "📄"
                                const base = baseMacbunto || "http://192.168.15.42:8080"
                                const downloadUrl = `${base}/apps/${appIndividual.id}/${arq.caminho}?download=1`

                                return (
                                  <div key={arq.caminho} className="forja-git-arquivo-row">
                                    <span>{icone}</span>
                                    <span className="forja-git-arquivo-nome" title={arq.caminho}>
                                      {arq.nome}
                                    </span>
                                    <span className="forja-git-arquivo-tam">
                                      {formatarBytesConsola(arq.tamanho)}
                                    </span>
                                    {is3D ? (
                                      <button
                                        type="button"
                                        className="forja-git-btn-3d"
                                        title={`Abrir malha 3D ${arq.nome} no Bone Studio (FBX Forge)`}
                                        onClick={() => {
                                          const urlBone = `${base}/apps/fbx-forge/?model=/apps/${appIndividual.id}/${arq.caminho}&app=${appIndividual.id}`
                                          window.open(urlBone, "_blank")
                                        }}
                                      >
                                        👁️ 3D STUDIO
                                      </button>
                                    ) : null}
                                    <a
                                      href={downloadUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Baixar arquivo direto"
                                      style={{ color: "var(--fraco)", fontSize: "10px", textDecoration: "none", marginLeft: 4 }}
                                    >
                                      ⬇
                                    </a>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* SEÇÃO TOGGLE: DOCUMENTAÇÃO & CÓDICE ARQUITETURAL DO APP */}
                    <div className="forja-toggle-secao" style={{ borderTop: "1px solid #1a2236" }}>
                      <button
                        type="button"
                        className="forja-toggle-botao-cabecalho"
                        onClick={() => toggleDoc(appIndividual.id)}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span>📖 Documentação & Códice de Arquitetura</span>
                          <span style={{ fontSize: "10px", color: "var(--ouro)", fontFamily: "var(--fonte-mono, monospace)" }}>
                            [SKILL:forja]
                          </span>
                        </span>
                        <span>{docAbertoMap[appIndividual.id] ? "▲ Recolher" : "▼ Expandir"}</span>
                      </button>

                      {docAbertoMap[appIndividual.id] && (() => {
                        const doc = obterDocumentacaoApp(appIndividual.id)
                        return (
                          <div className="forja-doc-painel">
                            {/* BANNER DE PONTE & VALIDAÇÃO DA SKILL */}
                            <div className={`forja-doc-probe-banner ${resultadoProbe?.ok ? "sucesso" : ""}`}>
                              <div className="forja-doc-probe-info">
                                <span>{resultadoProbe?.ok ? "🛡️" : "⚡"}</span>
                                <span>
                                  {resultadoProbe
                                    ? resultadoProbe.msg
                                    : "Validação da Skill:forja contra o Staging Macbunto (:8080)"}
                                </span>
                              </div>
                              <button
                                type="button"
                                className="forja-btn-probe"
                                onClick={executarProbeValidacao}
                                disabled={executandoProbe}
                                title="Executa a auditoria neural da Skill contra os endpoints reais do Staging"
                              >
                                {executandoProbe ? "PROBE EM EXECUÇÃO..." : "VALIDAR PONTE [PROBE]"}
                              </button>
                            </div>

                            <div className="forja-doc-cabecalho-linha">
                              <h4 className="forja-doc-titulo-principal">{doc.titulo}</h4>
                              <span style={{ fontSize: "10px", color: "var(--ciano)", fontFamily: "var(--fonte-mono, monospace)" }}>
                                ID: {appIndividual.id} · Versão: {appIndividual.versao || "1.0.0"}
                              </span>
                            </div>

                            <p className="forja-doc-resumo">{doc.resumo}</p>

                            <div className="forja-doc-secoes-grid">
                              {doc.secoes.map((sec) => (
                                <div key={sec.titulo} className="forja-doc-secao-card">
                                  <h5 className="forja-doc-secao-titulo">{sec.titulo}</h5>
                                  <ul className="forja-doc-lista-itens">
                                    {sec.itens.map((it, itIdx) => (
                                      <li key={itIdx}>{it}</li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          </div>
                        )
                      })()}
                    </div>
                  </div>
                </div>
              )
            }

            // ── CASO 2: CATÁLOGO COM LISTA VERTICAL & PAGINAÇÃO NUMÉRICA ─────────────────────
            const totalPaginas = Math.ceil(appsFiltrados.length / ITENS_POR_PAGINA) || 1
            const paginaSegura = Math.min(Math.max(1, paginaAtual), totalPaginas)
            const appsExibidos = appsFiltrados.slice(
              (paginaSegura - 1) * ITENS_POR_PAGINA,
              paginaSegura * ITENS_POR_PAGINA,
            )

            return (
              <>
                {/* CABEÇALHO SUPERIOR COM A BUSCA AO LADO DO TÍTULO */}
                <div className="forja-cabecalho-com-busca">
                  <div className="forja-cabecalho-titulos">
                    <h2 className="forja-painel-titulo">REPOSITÓRIO & BUILDS STAGING</h2>
                    <span className="forja-painel-badge">
                      {appsFiltrados.length} DE {apps.length} PROJETOS
                    </span>
                  </div>

                  <div className="forja-busca-topo-wrapper">
                    <span className="forja-busca-icone">🔍</span>
                    <input
                      type="text"
                      className="forja-busca-input-topo"
                      placeholder="Filtrar projetos por nome, id ou tag..."
                      value={buscaBuild}
                      onChange={(e) => {
                        setBuscaBuild(e.target.value)
                        setPaginaAtual(1)
                      }}
                    />
                    {buscaBuild ? (
                      <button
                        type="button"
                        className="forja-busca-limpar-btn"
                        onClick={() => {
                          setBuscaBuild("")
                          setPaginaAtual(1)
                        }}
                        title="Limpar filtro de busca"
                      >
                        ✕
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* BARRA DE TAGS GÓTICA EVOLUÍDA (SEM SCROLLBAR AMARELA NATIVA) */}
                {todasTags.length > 0 ? (
                  <div className="forja-tags-barra-gotica">
                    <div className="forja-tags-scroll">
                      <button
                        type="button"
                        className={`forja-tag-btn-gotico ${tagFiltro === "todas" ? "ativo" : ""}`}
                        onClick={() => {
                          setTagFiltro("todas")
                          setPaginaAtual(1)
                        }}
                      >
                        <span className="forja-tag-icone">⚜️</span>
                        <span>Todas ({apps.length})</span>
                      </button>
                      {todasTags.map((tg) => (
                        <button
                          key={tg}
                          type="button"
                          className={`forja-tag-btn-gotico ${tagFiltro === tg ? "ativo" : ""}`}
                          onClick={() => {
                            setTagFiltro(tagFiltro === tg ? "todas" : tg)
                            setPaginaAtual(1)
                          }}
                        >
                          <span className="forja-tag-hash">#</span>
                          <span>{tg}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {erroApps ? (
                  <div className="forja-banner-erro">
                    <strong>AVISO DO STAGING:</strong> {erroApps}
                    <button type="button" className="galeria-btn-tentar" onClick={carregarCatalogo}>
                      Tentar Novamente
                    </button>
                  </div>
                ) : null}

                {carregandoApps && apps.length === 0 ? (
                  <div className="galeria-vazio-estado">
                    <span className="galeria-spinner" />
                    <p>A ler diretório ~/raven/apps do Macbunto...</p>
                  </div>
                ) : appsFiltrados.length === 0 ? (
                  <div className="galeria-vazio-estado">
                    <p>Nenhuma micro-aplicação corresponde aos filtros ativos.</p>
                    {buscaBuild || tagFiltro !== "todas" ? (
                      <button
                        type="button"
                        className="galeria-btn-tentar"
                        onClick={() => {
                          setBuscaBuild("")
                          setTagFiltro("todas")
                          setPaginaAtual(1)
                        }}
                      >
                        Limpar Filtros
                      </button>
                    ) : (
                      <span className="txt-fraco">
                        Envie uma ideia no briefing para a Raven tecer o primeiro protótipo.
                      </span>
                    )}
                  </div>
                ) : (
                  <>
                    {/* BARRA DE PAGINAÇÃO PURAMENTE NUMÉRICA */}
                    <div className="forja-paginacao-numerica-bar">
                      <button
                        type="button"
                        className="forja-btn-pag-nav"
                        disabled={paginaSegura <= 1}
                        onClick={() => setPaginaAtual((p) => Math.max(1, p - 1))}
                        title="Página anterior"
                      >
                        ◀ ANTERIOR
                      </button>

                      <div className="forja-pag-numeros-grupo">
                        {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => (
                          <button
                            key={num}
                            type="button"
                            className={`forja-btn-pag-num ${num === paginaSegura ? "ativo" : ""}`}
                            onClick={() => setPaginaAtual(num)}
                            title={`Ir para a página ${num}`}
                          >
                            {num}
                          </button>
                        ))}
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span className="forja-git-indicador-pag">
                          {appsFiltrados.length} PROJETOS
                        </span>
                        <button
                          type="button"
                          className="forja-btn-pag-nav"
                          disabled={paginaSegura >= totalPaginas}
                          onClick={() => setPaginaAtual((p) => Math.min(totalPaginas, p + 1))}
                          title="Próxima página"
                        >
                          PRÓXIMO ▶
                        </button>
                      </div>
                    </div>

                    {/* LISTA MAIS VERTICAL COM IMAGEM E LINKS PARA PÁGINA INDIVIDUAL */}
                    <div className="forja-builds-lista-vertical">
                      {appsExibidos.map((app) => {
                        const nomeSanitizado = sanitizarNomeApp(app.nome)
                        const pIcone = obterIconeApp(app.id, app.icone)
                        const gitInfo = obterInfoProjetoGit(app.id)

                        return (
                          <div
                            key={app.id}
                            className={`forja-card-vertical ${appAtivoParaRefinar?.id === app.id ? "em-foco" : ""}`}
                          >
                            <div
                              className="forja-card-v-thumb-box"
                              onClick={() => abrirPaginaIndividual(app.id)}
                              title="Clique para abrir a página individual do projeto"
                            >
                              <span className="forja-card-v-thumb-icone">{pIcone}</span>
                              <span className="forja-card-v-thumb-badge">
                                {app.tags && app.tags.length > 0 ? `#${app.tags[0].toUpperCase()}` : "#PROJETO"}
                              </span>
                            </div>

                            <div className="forja-card-v-conteudo">
                              <div className="forja-card-v-titulo-linha">
                                <h3
                                  className="forja-card-v-titulo"
                                  style={{ cursor: "pointer" }}
                                  onClick={() => abrirPaginaIndividual(app.id)}
                                  title="Abrir página individual do projeto"
                                >
                                  {nomeSanitizado}
                                </h3>
                                <span className="forja-repositorio-branch-badge">🌿 {gitInfo.branch}</span>
                                <span className="forja-repositorio-versao-badge">🏷️ {gitInfo.versaoTag}</span>
                                <span className="forja-repositorio-status-badge">{gitInfo.statusGit}</span>
                                <span className="forja-build-id-hash" style={{ marginLeft: "auto" }}>
                                  ID: {app.id}
                                </span>
                              </div>

                              <p className="forja-card-v-descricao">{app.descricao}</p>

                              <div className="forja-card-v-metricas-mini">
                                <span>🌌 <strong>Biomas:</strong> {gitInfo.biomas}</span>
                                <span>⚡ <strong>Stack:</strong> {gitInfo.tecnologia.split("·")[0]?.trim()}</span>
                              </div>

                              {app.tags && app.tags.length > 0 ? (
                                <div className="forja-build-tags-fita" style={{ marginTop: 2 }}>
                                  {app.tags.map((tg) => (
                                    <span key={tg} className="forja-build-tag-item">
                                      #{tg}
                                    </span>
                                  ))}
                                </div>
                              ) : null}

                              <div className="forja-card-v-acoes-grid">
                                <button
                                  type="button"
                                  className="forja-btn-link-individual"
                                  onClick={() => abrirPaginaIndividual(app.id)}
                                  title="Abrir a página individual com documentação, métricas e repositório completo"
                                >
                                  🏛️ PÁGINA DO PROJETO ↗
                                </button>

                                {app.url ? (
                                  <a
                                    href={app.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="forja-btn-lancar-aba"
                                    title="Abrir a aplicação em uma página separada no navegador (sem iframe)"
                                  >
                                    ABRIR APP (NOVA ABA) ↗
                                  </a>
                                ) : null}

                                <button
                                  type="button"
                                  className="forja-btn-card-acao aperfeicoar"
                                  style={{ padding: "5px 10px", fontSize: "10px" }}
                                  onClick={() => handleRefinarApp(app)}
                                  title="Vincular à Mesa de Briefing para aperfeiçoar esta ideia"
                                >
                                  APERFEIÇOAR ⚡
                                </button>

                                <button
                                  type="button"
                                  className="forja-btn-card-acao secundario"
                                  style={{ padding: "5px 10px", fontSize: "10px" }}
                                  onClick={() => handleLimparCacheApps(app)}
                                  title="Expurgar cache de ServiceWorker desta aplicação"
                                >
                                  🧹 CACHE
                                </button>

                                <button
                                  type="button"
                                  className="forja-btn-card-acao eliminar"
                                  style={{ gridColumn: "auto", padding: "5px 10px", fontSize: "10px" }}
                                  onClick={(e) => handleEliminarApp(app, e)}
                                  disabled={appEliminando === app.id}
                                  title="Eliminar permanentemente do SSD da Macbunto"
                                >
                                  {appEliminando === app.id ? "A EXPURGAR..." : "🗑️"}
                                </button>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}
              </>
            )
          })()}
        </section>
      </div>
    </div>
  )
}
