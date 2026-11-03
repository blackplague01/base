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
  resolverBaseMacbunto,
  type AppBuild,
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

export default function CentralForja() {
  const [baseMacbunto, setBaseMacbunto] = useState<string | null>(null)
  const [apps, setApps] = useState<AppBuild[]>([])
  const [carregandoApps, setCarregandoApps] = useState(true)
  const [erroApps, setErroApps] = useState<string | null>(null)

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

  // Visualizador Dual (Mobile Viewport vs Full Widescreen)
  const [modoVisualizacao, setModoVisualizacao] = useState<"mobile" | "full">("mobile")

  // Painéis Toggle: Files & Structure e Live Preview In-line
  const [filesOpenMap, setFilesOpenMap] = useState<Record<string, boolean>>({})
  const [livePreviewInlineId, setLivePreviewInlineId] = useState<string | null>(null)
  const [categoriaBriefing, setCategoriaBriefing] = useState<string>("jogos_simulacao")

  const toggleFiles = (appId: string) => {
    setFilesOpenMap((prev) => ({ ...prev, [appId]: !prev[appId] }))
  }

  const toggleLivePreviewInline = (appId: string) => {
    setLivePreviewInlineId((prev) => (prev === appId ? null : appId))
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

  // Modal de Execução de Build Sandboxed
  const [appExecutando, setAppExecutando] = useState<AppBuild | null>(null)
  const [chaveIframe, setChaveIframe] = useState(1)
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
    if (appExecutando) setAppExecutando(null)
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
      if (appExecutando?.id === app.id) setAppExecutando(null)
      if (appAtivoParaRefinar?.id === app.id) setAppAtivoParaRefinar(null)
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

        {/* COLUNA DIREITA: CATÁLOGO DE BUILDS SANDBOXED NO MACBUNTO */}
        <section className="forja-coluna-builds">
          <div className="forja-painel-cabecalho">
            <div>
              <h2 className="forja-painel-titulo">BUILDS DISPONÍVEIS NO STAGING</h2>
              <span className="forja-painel-badge">
                {appsFiltrados.length} DE {apps.length} BUILDS
              </span>
            </div>
          </div>

          {/* BARRA DE FILTROS E BUSCA DO CATÁLOGO */}
          <div className="forja-catalogo-filtros">
            <input
              type="text"
              className="forja-busca-input"
              placeholder="🔍 Filtrar builds por nome, id ou tag..."
              value={buscaBuild}
              onChange={(e) => setBuscaBuild(e.target.value)}
            />
            {todasTags.length > 0 ? (
              <div className="forja-tags-scroll">
                <button
                  type="button"
                  className={`forja-tag-btn ${tagFiltro === "todas" ? "ativo" : ""}`}
                  onClick={() => setTagFiltro("todas")}
                >
                  Todas ({apps.length})
                </button>
                {todasTags.map((tg) => (
                  <button
                    key={tg}
                    type="button"
                    className={`forja-tag-btn ${tagFiltro === tg ? "ativo" : ""}`}
                    onClick={() => setTagFiltro(tagFiltro === tg ? "todas" : tg)}
                  >
                    #{tg}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {erroApps ? (
            <div className="forja-banner-erro">
              <strong>AVISO DO STAGING:</strong> {erroApps}
              <button type="button" className="galeria-btn-tentar" onClick={carregarCatalogo}>
                Tentar Novamente
              </button>
            </div>
          ) : null}

          <div className="forja-builds-lista">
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
              appsFiltrados.map((app) => (
                <article
                  key={app.id}
                  className={`forja-build-card-rich ${appAtivoParaRefinar?.id === app.id ? "em-foco" : ""}`}
                >
                  <div className="forja-build-corpo-topo">
                    {/* THUMBNAIL 3D ISOMÉTRICA */}
                    <div
                      className="forja-build-thumbnail-box"
                      onClick={() => setAppExecutando(app)}
                      title="Clique para testar no visualizador"
                    >
                      <div className="forja-thumb-placeholder">{app.icone || "🏰"}</div>
                      <span className="forja-thumb-badge-tag">
                        {app.tags && app.tags.length > 0 ? `#${app.tags[0].toUpperCase()}` : "#BUILDER"}
                      </span>
                    </div>

                    <div className="forja-build-detalhes-col">
                      <div className="forja-build-header-linha">
                        <h3 className="forja-build-titulo-nome">{app.nome}</h3>
                        <span className="forja-build-id-hash">ID: {app.id.slice(0, 18)}</span>
                      </div>

                      <p className="forja-build-descricao">{app.descricao}</p>

                      {app.tags && app.tags.length > 0 ? (
                        <div className="forja-build-tags-fita">
                          {app.tags.map((tg) => (
                            <span key={tg} className="forja-build-tag-item">
                              #{tg}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      {/* GRADE DE AÇÕES DOS BOTÕES (REFERÊNCIA DE COMANDO) */}
                      <div className="forja-build-acoes-grid">
                        <button
                          type="button"
                          className="forja-btn-card-acao executar"
                          onClick={() => setAppExecutando(app)}
                          title="Testar build no visualizador (Mobile ou Full)"
                        >
                          EXECUTAR ▶
                        </button>
                        <button
                          type="button"
                          className="forja-btn-card-acao aperfeicoar"
                          onClick={() => handleRefinarApp(app)}
                          title="Vincular à Mesa de Briefing para aperfeiçoar esta ideia"
                        >
                          APERFEIÇOAR ⚡
                        </button>
                        {app.url ? (
                          <a
                            href={app.url}
                            target="_blank"
                            rel="noreferrer"
                            className="forja-btn-card-acao secundario"
                            title="Abrir protótipo em nova janela independente"
                          >
                            LANÇAR ABA ↗
                          </a>
                        ) : null}
                        {app.url ? (
                          <button
                            type="button"
                            className="forja-btn-card-acao secundario"
                            onClick={() => handleCopiarUrl(app.url!)}
                            title="Copiar URL direta da build"
                          >
                            COPIAR 📋
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="forja-btn-card-acao eliminar"
                          onClick={(e) => handleEliminarApp(app, e)}
                          disabled={appEliminando === app.id}
                          title="Eliminar permanentemente do SSD da Macbunto"
                        >
                          {appEliminando === app.id ? "A EXPURGAR..." : "ELIMINAR 🗑️"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* PAINÉIS TOGGLE: FILES & STRUCTURE E LIVE PREVIEW IN-LINE */}
                  <div className="forja-toggle-secao">
                    <button
                      type="button"
                      className="forja-toggle-botao-cabecalho"
                      onClick={() => toggleFiles(app.id)}
                    >
                      <span>📁 Files & Structure</span>
                      <span>{filesOpenMap[app.id] ? "▲ Recolher" : "▼ Expandir"}</span>
                    </button>
                    {filesOpenMap[app.id] ? (
                      <div className="forja-arvore-arquivos">
                        <div className="forja-arvore-item">📁 Assets/</div>
                        <div className="forja-arvore-item indent-1">📁 Sprites/</div>
                        <div className="forja-arvore-item indent-2">📄 Building.png (Atlas Cache)</div>
                        <div className="forja-arvore-item indent-2">📄 Terrain_2.5D.png</div>
                        <div className="forja-arvore-item indent-1">📁 Audio/</div>
                        <div className="forja-arvore-item indent-2">🎵 ambience_void.webaudio.js</div>
                        <div className="forja-arvore-item">📁 Scripts/</div>
                        <div className="forja-arvore-item indent-1">📄 index.html (Vanilla JS ES6 Modular)</div>
                        <div className="forja-arvore-item indent-1">📄 WorldSystem.js (Isometria 2:1)</div>
                        <div className="forja-arvore-item indent-1">📄 AtlasCache.js (Offscreen 2.5D)</div>
                        <div className="forja-arvore-item">📁 Config/</div>
                        <div className="forja-arvore-item indent-1">⚙️ manifest.json (PWA)</div>
                        <div className="forja-arvore-item indent-1">⚙️ sw.js (Offline ServiceWorker)</div>
                      </div>
                    ) : null}
                  </div>

                  <div className="forja-toggle-secao">
                    <button
                      type="button"
                      className="forja-toggle-botao-cabecalho"
                      onClick={() => toggleLivePreviewInline(app.id)}
                    >
                      <span>📺 Live Preview In-Line</span>
                      <span>{livePreviewInlineId === app.id ? "▲ Ocultar" : "▼ Visualizar"}</span>
                    </button>
                    {livePreviewInlineId === app.id && app.url ? (
                      <div className="forja-live-preview-inline">
                        <iframe
                          src={app.url}
                          title={`Preview de ${app.nome}`}
                          sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
                        />
                      </div>
                    ) : null}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      {/* MODAL DE EXECUÇÃO DUAL: VIEW MOBILE vs SHOW FULL (REFERÊNCIA VISUAL) */}
      {appExecutando && appExecutando.url ? (
        <div className="forja-modal-dual-overlay" onClick={() => setAppExecutando(null)}>
          <div className="forja-modal-dual-container" onClick={(e) => e.stopPropagation()}>
            <div className="forja-modal-dual-topo">
              <div className="forja-modal-dual-info">
                <span className="forja-modal-dual-titulo">{appExecutando.nome}</span>
                <span className="forja-modal-dual-url">[{appExecutando.url}]</span>
              </div>

              {/* SELETOR DUAL: VIEW MOBILE vs SHOW FULL */}
              <div className="forja-view-mode-toggle">
                <button
                  type="button"
                  className={`forja-view-mode-btn ${modoVisualizacao === "mobile" ? "ativo" : ""}`}
                  onClick={() => setModoVisualizacao("mobile")}
                  title="Simular em viewport mobile com safe-areas (390×844)"
                >
                  📱 VIEW MOBILE
                </button>
                <button
                  type="button"
                  className={`forja-view-mode-btn ${modoVisualizacao === "full" ? "ativo" : ""}`}
                  onClick={() => setModoVisualizacao("full")}
                  title="Exibir em tela cheia Widescreen"
                >
                  🖥️ SHOW FULL
                </button>
              </div>

              <div className="forja-modal-dual-acoes">
                <button
                  type="button"
                  className="forja-modal-dual-btn"
                  title="Recarregar aplicação (limpa cache do iframe)"
                  onClick={() => setChaveIframe((k) => k + 1)}
                >
                  ↻ REINICIAR
                </button>
                <a
                  href={appExecutando.url}
                  target="_blank"
                  rel="noreferrer"
                  className="forja-modal-dual-btn"
                  title="Abrir em nova aba do navegador"
                >
                  ↗ LANÇAR ABA
                </a>
                <button
                  type="button"
                  className="forja-modal-dual-btn fechar"
                  onClick={() => setAppExecutando(null)}
                  title="Fechar visualizador"
                >
                  ✕ FECHAR
                </button>
              </div>
            </div>

            <div className="forja-modal-dual-palco">
              {modoVisualizacao === "mobile" ? (
                <div className="forja-mobile-device-frame">
                  <div className="forja-mobile-notch" />
                  <iframe
                    key={chaveIframe}
                    src={appExecutando.url}
                    title={appExecutando.nome}
                    sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
                  />
                </div>
              ) : (
                <div className="forja-full-device-frame">
                  <iframe
                    key={chaveIframe}
                    src={appExecutando.url}
                    title={appExecutando.nome}
                    sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
