// ───────────────────────────────────────────────────────────────────────────
//  A CONSOLA DA RAVEN — O Sistema Definitivo (Design Cyber-Gótico AAA)
//
//  Orquestrador enxuto pós-desmembramento do monolito (Frente 5):
//  - Interface multimodal unificada (3D Busto / 2D Arcano) isolada em `Avatar`
//  - Cabeçalho e seletores blindados em `paineis/CabecalhoConsola.tsx`
//  - Conversas e coluna de artefactos em `paineis/ConversasPainel.tsx`
//  - Chat vivo com streaming token-a-token e ações em `paineis/ChatPainel.tsx`
//  - Telemetria biocognitiva em `paineis/WidgetsBiocognitivos.tsx`
//  - Sistemas soberanos e Mordomo em `paineis/RodapeEstacao.tsx`
// ───────────────────────────────────────────────────────────────────────────

import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { Cara } from "./cara/Face"
import { useHoraDaCasa, resolverCssFundoCasa, useConfigFundoCasa } from "./cara/hora"
import { Cara2D } from "./cara/Cara2D"
import { AvatarHUD } from "./cara/AvatarHUD"
import { NOMES_ESTADO, PADRAO } from "./cara/estados"
import { PRESETS_EMOCIONAIS, rotuloDoPreset } from "./cara/avatar/estadosVrm"
import { usarLoja, hora } from "./estado/loja"
import {
  falar,
  ligarEventos,
  marcarViva,
  lerStats,
  lerSessoes,
  lerStatsSessao,
  lerGoverno,
} from "./canais/hub"
import { AudioRaven } from "./canais/audio"
import { avatarCtl } from "./cara/avatar/avatarCtl"
import { pulsoDePresenca } from "./cara/avatar/pulsoDePresenca"
import { ModalBatismoCognitivo, type DadosBatismo } from "./cara/avatar/ModalBatismoCognitivo"
import { carregarCatalogoAnims, registrarExecucaoGesto } from "./cara/avatar/vrmaCatalogo"
import { chaveDaResposta, gestoDaResposta } from "./cara/avatar/gestoDaResposta"
import { explicarRecusa } from "./cara/avatar/recusa"
import { VisaoRaven, CHAVE_VISAO_AUTO } from "./canais/visao"
import { EscutaRaven } from "./canais/escuta"
import { documentoVisivel } from "./lib/visibilidade"
import { useObservador } from "./lib/observador"
import { DebugDrawer } from "./paineis/DebugDrawer"
import { WidgetsBiocognitivos } from "./paineis/WidgetsBiocognitivos"
import { Cabecalho } from "./paineis/CabecalhoConsola"
import { ListaConversas, ColunaSessao } from "./paineis/ConversasPainel"
import { AbasConversas } from "./paineis/AbasConversas"
import {
  SubBarraChat,
  Chat,
  PillsAcoes,
  IndicadorVivo,
  CartaoPergunta,
  Input,
} from "./paineis/ChatPainel"
import { Sistemas, Servidores } from "./paineis/RodapeEstacao"
import {
  usarAbaAtiva,
  resolverModeloAba,
  atualizarFioSessao,
} from "./paineis/hooksSessao"

export default function App() {
  const definirEstado = usarLoja((s) => s.definirEstado)
  const definirFonteEstado = usarLoja((s) => s.definirFonteEstado)
  const definirPensamento = usarLoja((s) => s.definirPensamento)
  const definirProcessando = usarLoja((s) => s.definirProcessando)
  const definirAtivo = usarLoja((s) => s.definirAtivo)
  const processando = usarLoja((s) => s.processando)
  const marcarLigado = usarLoja((s) => s.marcarLigado)
  const acrescentar = usarLoja((s) => s.acrescentar)
  const definirFalaParcial = usarLoja((s) => s.definirFalaParcial)
  const definirVozAtiva = usarLoja((s) => s.definirVozAtiva)
  const definirEscutaAtiva = usarLoja((s) => s.definirEscutaAtiva)
  const definirVozInterrompida = usarLoja((s) => s.definirVozInterrompida)
  const debugAberto = usarLoja((s) => s.debugAberto)
  const definirDebugAberto = usarLoja((s) => s.definirDebugAberto)
  const definirDadosVisao = usarLoja((s) => s.definirDadosVisao)
  const alvo = usarLoja((s) => s.alvo)
  const soChat = usarLoja((s) => s.soChat)
  const corpoAtivo = usarLoja((s) => s.corpoAtivo)
  const painelSessaoVisivel = usarLoja((s) => s.painelSessaoVisivel)
  const definirCorpoAtivo = usarLoja((s) => s.definirCorpoAtivo)
  const fixadas = usarLoja((s) => s.fixadas)
  const modeloPorAba = usarLoja((s) => s.modeloPorAba)
  const modeloVisivel = usarLoja((s) => s.modeloVisivel)
  const definirModeloAba = usarLoja((s) => s.definirModeloAba)
  const aba = usarAbaAtiva()
  const definirSessoes = usarLoja((s) => s.definirSessoes)
  const definirStats = usarLoja((s) => s.definirStats)
  const definirStatsAba = usarLoja((s) => s.definirStatsAba)
  const definirGoverno = usarLoja((s) => s.definirGoverno)

  // A FONTE DAS SESSÕES: um só observador global (4s).
  useEffect(() => {
    let vivo = true
    async function atualizar() {
      if (!documentoVisivel()) return
      const [s, r, g] = await Promise.all([lerStats(), lerSessoes(), lerGoverno()])
      if (!vivo) return
      definirStats(s)
      definirSessoes(r)
      definirGoverno(g)
      const est = usarLoja.getState()
      const id = est.abaAtiva || s?.sessao || r?.viva || ""
      const sa = id ? await lerStatsSessao(id) : null
      if (!vivo) return
      definirStatsAba(sa && sa.disponivel ? sa : null)
    }
    atualizar()
    const t = setInterval(atualizar, 4000)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [definirStats, definirSessoes, definirStatsAba, definirGoverno])

  // Atualização imediata das stats ao trocar de aba (Frente 1 — fim do gap de 4s)
  useEffect(() => {
    if (!aba.id) return
    let vivo = true
    const emCache = usarLoja.getState().statsPorAba[aba.id]
    if (emCache) definirStatsAba(emCache)
    lerStatsSessao(aba.id).then((sa) => {
      if (!vivo) return
      if (sa && sa.disponivel) definirStatsAba(sa)
    })
    return () => {
      vivo = false
    }
  }, [aba.id, definirStatsAba])

  // A VIVA DA CONSOLA (F5.d): ao trocar de aba, avisa o Hub.
  useEffect(() => {
    if (!aba.id) return
    const publicar = () =>
      marcarViva(aba.id, Object.keys(usarLoja.getState().fixadas).filter(Boolean))
    void publicar()
    const t = setInterval(() => void publicar(), 4000)
    return () => clearInterval(t)
  }, [aba.id, fixadas])

  useObservador()

  useEffect(() => {
    void carregarCatalogoAnims()
  }, [])

  const gestosFeitos = useRef<Set<string>>(new Set())
  const falasVistas = useRef<Set<string>>(new Set())

  // 1. O fio com o Hub via SSE
  useEffect(() => {
    const fechar = ligarEventos(
      (e) => {
        if (e.tipo === "pensamento") {
          definirPensamento(e.texto || "")
          return
        }
        if (e.tipo === "atividade") {
          definirAtivo(Boolean(e.ativo), e.o_que || "", e.sessao || "", e.fila ?? 0)
          return
        }
        if (e.tipo === "fala_parcial" && e.texto) {
          AudioRaven.atualizarFluxo(e.id ?? "", e.fala || e.texto, Boolean(e.fim), e.frases)
          if (e.fim) {
            definirFalaParcial(null)
          } else {
            definirFalaParcial({
              id: e.id ?? "",
              texto: e.texto,
              sessao: e.sessao ?? "",
              hora: e.ts || hora(),
              estado: e.estado,
            })
          }
          return
        }
        if (e.fonte) definirFonteEstado(e.fonte)
        if (e.tipo === "fala" && e.texto) {
          definirFalaParcial(null)
          // Chave única da resposta (part_id ou texto normalizado): o hub publica
          // a fala final tanto no fecho do parcial (`tui_<part_id>`) quanto no
          // `canal_raven_tui.json` (com o mesmo `part_id`), além de reenviar
          // `HUB.ultimo` ao reconectar o SSE. Deduplicar aqui impede que a mesma
          // resposta seja acrescentada, falada ou sonorizada duas vezes.
          const chaveResposta =
            (e.part_id ? `part:${e.part_id}` : "") ||
            chaveDaResposta(e) ||
            `${e.ts ?? ""}|${e.texto.trim()}`
          if (falasVistas.current.has(chaveResposta)) {
            return
          }
          falasVistas.current.add(chaveResposta)

          if (!gestosFeitos.current.has(chaveResposta)) {
            const { anim, postura } = gestoDaResposta(e)
            if (anim || postura) {
              gestosFeitos.current.add(chaveResposta)
              if (anim) {
                // R1 (2026-10-28): a recusa explica-se em vez de morrer calada.
                // ==Informa, não substitui== — se o id não existe, o corpo fica
                // parado e a razão vai para a loja (painel `#/raven`).
                const corpo = usarLoja.getState()
                const recusa = explicarRecusa(anim, {
                  manifestoCarregado: corpo.manifestoCarregado,
                  disponiveis: corpo.gestosDisponiveis,
                  procedurais: ["olhar"],
                  falhados: corpo.clipsFalhados,
                })
                if (recusa) {
                  corpo.registarRecusaCorpo({ ...recusa, quando: Date.now() })
                  console.warn(`[corpo] gesto recusado: ${recusa.id} — ${recusa.texto}`)
                } else {
                  avatarCtl.tocar(anim)
                }
              }
              if (postura) avatarCtl.postura(postura)
            }
          }
          const est = e.estado || "Conversa"
          const frases = Array.isArray(e.frases) ? e.frases : []
          const acoesPorFrase = AudioRaven.vozAtiva && frases.length > 0
          if (!acoesPorFrase) definirEstado(est)
          definirPensamento("")
          definirProcessando(false)
          definirAtivo(false, "")
          const sessaoAlvo =
            e.sessao ||
            usarLoja.getState().abaAtiva ||
            usarLoja.getState().stats?.sessao ||
            usarLoja.getState().sessoes?.viva ||
            ""
          acrescentar(
            { quem: "raven", texto: e.texto, hora: e.ts || hora(), estado: est },
            sessaoAlvo,
          )
          if (sessaoAlvo) void atualizarFioSessao(sessaoAlvo)
          const temSonsFrases =
            AudioRaven.vozAtiva &&
            frases.some((f) => Array.isArray(f.sons) && f.sons.length > 0)
          if (!temSonsFrases) {
            const sons = Array.isArray(e.sons) ? e.sons : []
            if (sons.length > 0) AudioRaven.tocarSons(sons)
            else AudioRaven.tocarSomContextual(est)
          }
          if (!AudioRaven.vozAtiva) {
            AudioRaven.abrirFala(
              e.duracao_ms ?? Math.max(3500, Math.min(e.texto.length * 80, 16000)),
            )
          }
          AudioRaven.finalizarFluxo(e.part_id, e.fala || e.texto, frases)
        } else if (e.estado) {
          definirEstado(e.estado)
          AudioRaven.tocarSomContextual(e.estado)
        }
      },
      (aberto) => marcarLigado(aberto),
    )
    return fechar
  }, [
    definirEstado,
    definirFonteEstado,
    definirPensamento,
    definirProcessando,
    definirAtivo,
    marcarLigado,
    acrescentar,
    definirFalaParcial,
  ])

  useEffect(() => {
    if (!processando) return
    const t = setTimeout(() => definirProcessando(false), 60000)
    return () => clearTimeout(t)
  }, [processando, definirProcessando])

  // 1.b PULSO DE PRESENÇA (02/11) — o corpo enquanto eu trabalho.
  //
  // Durante um `bash` longo não há fala nem tags, e a cara fica congelada num
  // estado de conversa: o Criador fica cego. Este efeito traduz os sinais que a
  // consola já recebe (`atividade`, `pensamento`, silêncio) num clip que já
  // existe em `assets/anims/` — e ==não toca na telemetria==: o sistema move o
  // corpo, não escreve a caderneta da maestria. A decisão pura vive em
  // `pulsoDePresenca.ts`; aqui só se lê o relógio e se chama o avatar.
  useEffect(() => {
    let ultimoFalar = Date.now()
    let ultimoPulso = 0
    let ultimoPulsoNome: string | null = null
    let vistos = 0

    const t = setInterval(() => {
      const s = usarLoja.getState()
      const agora = Date.now()
      // Qualquer sinal de fala (minha ou do Criador) reinicia o silêncio.
      if (s.falaParcial || s.processando || s.falas.length !== vistos) {
        vistos = s.falas.length
        ultimoFalar = agora
      }
      const gesto = pulsoDePresenca({
        ativo: Boolean(s.ativo),
        oQue: s.oQueAtivo ?? "",
        temPensamento: Boolean(s.pensamento),
        msSemFala: agora - ultimoFalar,
        msDesdeUltimoPulso: ultimoPulso === 0 ? Number.MAX_SAFE_INTEGER : agora - ultimoPulso,
        ultimoPulso: ultimoPulsoNome,
        falando: Boolean(s.falaParcial) || AudioRaven.vozAtiva,
      })
      if (!gesto) return
      ultimoPulso = agora
      ultimoPulsoNome = gesto
      avatarCtl.tocar(gesto) // sem `registrarExecucaoGesto`: não é maestria
    }, 5000)

    return () => clearInterval(t)
  }, [])

  // 2. Conectar Visão e Escuta aos dados do Store
  useEffect(() => {
    VisaoRaven.onDados = (dados) => {
      definirDadosVisao(dados)
    }
    EscutaRaven.onEnvio = () => definirProcessando(true)
    EscutaRaven.onInterrompeu = () => {
      definirVozInterrompida(true)
      window.setTimeout(() => definirVozInterrompida(false), 1200)
    }

    try {
      const autoVisao = localStorage.getItem(CHAVE_VISAO_AUTO)
      if (autoVisao === "1" && !VisaoRaven.ativo) {
        VisaoRaven.iniciar().then((ativo) => usarLoja.getState().definirVisaoAtiva(ativo))
      }
    } catch {
      /* silêncio */
    }
  }, [definirDadosVisao, definirProcessando, definirVozInterrompida])

  // 2b. Ações por frase
  useEffect(() => {
    AudioRaven.onAcaoFrase = (acao) => {
      if (acao.estado) definirEstado(acao.estado)
      if (acao.sons && acao.sons.length > 0) AudioRaven.tocarSons(acao.sons)
    }
    avatarCtl.definirAoExecutarGesto((nome) => {
      void registrarExecucaoGesto(nome)
    })
    return () => {
      AudioRaven.onAcaoFrase = null
      avatarCtl.definirAoExecutarGesto(null)
    }
  }, [definirEstado])

  // 3. Atalhos Globais de Teclado: D (Debug), V (Voz), M (Microfone), C (Câmera), R (Roupa)
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement)?.tagName
      if (tag === "INPUT" || tag === "TEXTAREA") return

      if (ev.key === "d" || ev.key === "D") {
        ev.preventDefault()
        definirDebugAberto(!debugAberto)
      } else if (ev.key === "v" || ev.key === "V") {
        ev.preventDefault()
        const novoVoz = AudioRaven.alternarVoz()
        definirVozAtiva(novoVoz)
      } else if (ev.key === "m" || ev.key === "M") {
        ev.preventDefault()
        EscutaRaven.alternar().then((ativo) => definirEscutaAtiva(ativo))
      } else if (ev.key === "c" || ev.key === "C") {
        ev.preventDefault()
        usarLoja.getState().alternarCameraModo()
      } else if (ev.key === "r" || ev.key === "R") {
        ev.preventDefault()
        usarLoja.getState().alternarRoupaAtiva()
      }
    }

    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [debugAberto, definirDebugAberto, definirVozAtiva, definirEscutaAtiva])

  const enviarPromptAcao = async (prompt: string) => {
    acrescentar({ quem: "voce", texto: prompt, hora: hora() }, aba.id)
    definirProcessando(true, aba.id)
    if (aba.id) void marcarViva(aba.id)
    const modelo = resolverModeloAba(aba.id, modeloPorAba, modeloVisivel, definirModeloAba)
    const interrompida = AudioRaven.interromper()
    await falar(
      prompt,
      alvo,
      aba.id,
      modelo,
      interrompida,
      interrompida ? AudioRaven.textoInterrompido() : "",
    )
  }

  const abaMobile = usarLoja((s) => s.abaAtivaMobile)
  const definirAbaMobile = usarLoja((s) => s.definirAbaAtivaMobile)

  // Divisor arrastável (Splitter)
  const [larguraAvatarPct, setLarguraAvatarPct] = useState<number>(() => {
    const salvo = localStorage.getItem("consola_avatar_split_pct")
    return salvo ? Math.max(18, Math.min(72, parseFloat(salvo))) : 44
  })
  const [arrastando, setArrastando] = useState(false)
  const corpoRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!arrastando) return

    const aoMover = (e: MouseEvent) => {
      if (!corpoRef.current) return
      const rect = corpoRef.current.getBoundingClientRect()
      const x = e.clientX - rect.left
      const pct = Math.max(18, Math.min(72, (x / rect.width) * 100))
      setLarguraAvatarPct(pct)
    }

    const aoSoltar = () => {
      setArrastando(false)
      localStorage.setItem("consola_avatar_split_pct", String(larguraAvatarPct))
    }

    window.addEventListener("mousemove", aoMover)
    window.addEventListener("mouseup", aoSoltar)
    return () => {
      window.removeEventListener("mousemove", aoMover)
      window.removeEventListener("mouseup", aoSoltar)
    }
  }, [arrastando, larguraAvatarPct])

  useEffect(() => {
    if (!arrastando) return

    const aoMoverTouch = (e: TouchEvent) => {
      if (!corpoRef.current || !e.touches[0]) return
      const rect = corpoRef.current.getBoundingClientRect()
      const x = e.touches[0].clientX - rect.left
      const pct = Math.max(18, Math.min(72, (x / rect.width) * 100))
      setLarguraAvatarPct(pct)
    }

    const aoSoltarTouch = () => {
      setArrastando(false)
      localStorage.setItem("consola_avatar_split_pct", String(larguraAvatarPct))
    }

    window.addEventListener("touchmove", aoMoverTouch)
    window.addEventListener("touchend", aoSoltarTouch)
    return () => {
      window.removeEventListener("touchmove", aoMoverTouch)
      window.removeEventListener("touchend", aoSoltarTouch)
    }
  }, [arrastando, larguraAvatarPct])

  return (
    <div className={"consola moldura-gotica" + (soChat ? " so-chat" : "")}>
      <div className="ornamento-canto top-left" />
      <div className="ornamento-canto top-right" />
      <div className="ornamento-canto bottom-left" />
      <div className="ornamento-canto bottom-right" />

      <Cabecalho />

      <div className="barra-abas-mobile">
        <button
          type="button"
          className={"btn-aba-mob " + (abaMobile === "avatar" ? "ativo" : "")}
          onClick={() => {
            if (!corpoAtivo) definirCorpoAtivo(true)
            definirAbaMobile("avatar")
          }}
        >
          👁 ROSTO
        </button>
        <button
          type="button"
          className={"btn-aba-mob " + (abaMobile === "chat" ? "ativo" : "")}
          onClick={() => definirAbaMobile("chat")}
        >
          💬 DIÁLOGO
        </button>
        <button
          type="button"
          className={"btn-aba-mob " + (abaMobile === "auto" ? "ativo" : "")}
          onClick={() => {
            if (!corpoAtivo) definirCorpoAtivo(true)
            definirAbaMobile("auto")
          }}
        >
          ◫ DUAL
        </button>
      </div>

      <div
        ref={corpoRef}
        className={"corpo mob-" + abaMobile + (arrastando ? " em-arrasto" : "")}
        style={{
          gridTemplateColumns: soChat
            ? "minmax(300px, 1fr)"
            : `minmax(240px, ${larguraAvatarPct}%) 6px minmax(300px, 1fr)`,
        }}
      >
        {!soChat ? (
          <>
            {corpoAtivo ? <Avatar /> : <ListaConversas />}

            <div
              className={"divisor-arraste " + (arrastando ? "ativo" : "")}
              onMouseDown={() => setArrastando(true)}
              onTouchStart={() => setArrastando(true)}
              onDoubleClick={() => setLarguraAvatarPct(44)}
              title="Arraste para redimensionar Avatar e Chat (Duplo clique para restaurar proporção original)"
            >
              <div className="alca-divisor" />
            </div>
          </>
        ) : null}

        <div className="coluna-chat">
          {/* As seis que importam, sempre à mão — mesmo com o corpo de pé. */}
          <AbasConversas />
          <SubBarraChat />
          <div className="palco">
            <Chat />
            {painelSessaoVisivel ? <ColunaSessao /> : null}
          </div>
          <PillsAcoes onAcao={enviarPromptAcao} />
          <IndicadorVivo />
          <CartaoPergunta />
          <Input />
          <WidgetsBiocognitivos />
        </div>
      </div>
      <DebugDrawer />
      <Sistemas />
      <Servidores />
    </div>
  )
}

const Avatar = memo(function Avatar() {
  const estado = usarLoja((s) => s.estado)
  const [arrastandoSobre, setArrastandoSobre] = useState(false)
  const [modalBatismo, setModalBatismo] = useState<{
    aberto: boolean
    ossos: number
  } | null>(null)
  const [salvandoBatismo, setSalvandoBatismo] = useState(false)
  const [avisoPose, setAvisoPose] = useState<string | null>(null)
  const avisoTimer = useRef<number | null>(null)

  const mostrarAvisoPose = (texto: string | null, ms = 4500) => {
    setAvisoPose(texto)
    if (avisoTimer.current) window.clearTimeout(avisoTimer.current)
    if (texto && ms > 0) avisoTimer.current = window.setTimeout(() => setAvisoPose(null), ms)
  }

  const lidarDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "copy"
    }
  }

  const lidarDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setArrastandoSobre(true)
  }

  const lidarDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    setArrastandoSobre(false)
  }

  const lidarDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setArrastandoSobre(false)

    const ficheiro = e.dataTransfer.files?.[0]
    if (!ficheiro) return

    if (!ficheiro.type.startsWith("image/")) {
      mostrarAvisoPose("Solte um ficheiro de imagem válido (PNG, JPG, WebP)", 4000)
      return
    }

    const s = usarLoja.getState()
    if (s.cameraModo === "close") s.definirCameraModo("torso")

    mostrarAvisoPose("A ler a pose da imagem… (a primeira vez leva ~20 s)", 0)
    let ossos: number | null = null
    try {
      ossos = await avatarCtl.aprenderDeImagem(ficheiro)
    } catch {
      mostrarAvisoPose("Não consegui ler a imagem", 4000)
      return
    }

    if (ossos == null) {
      mostrarAvisoPose("Não encontrei uma pessoa reconhecível na imagem", 4000)
      return
    }

    mostrarAvisoPose(`${ossos} ossos mapeados — pose em ensaio na Raven`, 3500)
    setModalBatismo({
      aberto: true,
      ossos,
    })
  }

  const confirmarBatismo = async (dados: DadosBatismo) => {
    setSalvandoBatismo(true)
    try {
      const ok = await avatarCtl.guardarGesto(dados.nome, dados.intencao, dados.gatilhos)
      if (ok) {
        await carregarCatalogoAnims()
        setModalBatismo(null)
        mostrarAvisoPose(`Gesto "${dados.nome}" cristalizado no Palácio!`, 5000)
      } else {
        mostrarAvisoPose("Falha ao gravar o gesto no servidor", 4000)
      }
    } catch {
      mostrarAvisoPose("Erro ao conectar com o hub", 4000)
    } finally {
      setSalvandoBatismo(false)
    }
  }

  const descartarBatismo = () => {
    avatarCtl.cancelarPose()
    setModalBatismo(null)
    mostrarAvisoPose("Pose descartada — retornou ao repouso", 3000)
  }

  const modoVisual = usarLoja((s) => s.modoVisual)
  const casa = useHoraDaCasa()
  const [configFundo] = useConfigFundoCasa()
  const visaoAtiva = usarLoja((s) => s.visaoAtiva)
  const corpoAtivo = usarLoja((s) => s.corpoAtivo)
  const cameraModo = usarLoja((s) => s.cameraModo)
  const alternarCameraModo = usarLoja((s) => s.alternarCameraModo)
  const roupaAtiva = usarLoja((s) => s.roupaAtiva)
  const modeloAvatar = usarLoja((s) => s.modeloAvatar)
  const alternarModeloAvatar = usarLoja((s) => s.alternarModeloAvatar)
  const alternarRoupaAtiva = usarLoja((s) => s.alternarRoupaAtiva)
  const controlesAvatar = usarLoja((s) => s.controlesAvatar)

  const estiloFundo = useMemo(
    () => resolverCssFundoCasa(casa, cameraModo, configFundo) as CSSProperties,
    [casa, cameraModo, configFundo],
  )

  const [previa, setPrevia] = useState<string | null>(null)

  useEffect(() => {
    setPrevia(null)
  }, [estado])

  const [verSeletor, setVerSeletor] = useState(false)
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // ==A GAVETA "ENSAIO" LÊ O MODELO, NÃO UMA LISTA FIXA.== As 24 canónicas
  // ficam sempre; o que o VRM trouxer a mais (expressões criadas no estúdio)
  // aparece no fim. Se o modelo ainda não carregou, fica a lista canónica.
  const [expressoesVrm, setExpressoesVrm] = useState<string[]>([])
  useEffect(() => {
    let vivo = true
    const esperado = modeloAvatar === "teste" ? "raven_teste.vrm" : "raven_oficial.vrm"
    const ler = () => {
      const t = (window as {
        __RAVEN_VRM__?: { modelo?: string; nomesExpressoes?: string[] }
      }).__RAVEN_VRM__
      // Só aceita a telemetria do modelo atual: ao trocar de corpo, a antiga
      // ainda está no `window` e não pode ditar a gaveta.
      if (!vivo || !t?.nomesExpressoes?.length || !t.modelo?.includes(esperado)) {
        return false
      }
      setExpressoesVrm(t.nomesExpressoes)
      return true
    }
    if (ler()) return () => { vivo = false }
    const id = setInterval(() => {
      if (ler()) clearInterval(id)
    }, 1000)
    return () => {
      vivo = false
      clearInterval(id)
    }
  }, [modeloAvatar])

  // As edições guardadas no estúdio (mesmo antes de injetadas) também entram na
  // gaveta: a consola aplica-as em runtime, não espera pelo ficheiro.
  const [nomesEdicoes, setNomesEdicoes] = useState<string[]>([])
  useEffect(() => {
    const ler = () => {
      try {
        const dados = JSON.parse(
          localStorage.getItem("raven_expressoes_custom") || "{}",
        ) as Record<string, unknown>
        setNomesEdicoes(Object.keys(dados))
      } catch {
        setNomesEdicoes([])
      }
    }
    ler()
    const id = setInterval(ler, 1500)
    return () => clearInterval(id)
  }, [])

  const nomesDaGaveta = [
    ...PRESETS_EMOCIONAIS,
    ...NOMES_ESTADO,
    ...expressoesVrm,
    ...nomesEdicoes,
  ].filter((e, i, lista) => lista.indexOf(e) === i)

  // ==O CORPO SEGUE O BANCO.== Quando o estúdio grava, o hub reescreve o VRM;
  // este relógio vê o mtime mudar e obriga o loader a reler o corpo — sem
  // ninguém ter de recarregar a página.
  const [versaoVrm, setVersaoVrm] = useState(0)
  useEffect(() => {
    let ultimo = 0
    let ultimaRecarga = 0
    const ler = async () => {
      try {
        const r = await fetch("/api/expressoes")
        if (!r.ok) return
        const d = (await r.json()) as { vrm_mtime?: number }
        const m = Number(d.vrm_mtime || 0)
        // Debounce: gravações seguidas do estúdio não podem tocar em reload
        // a cada 5 s (a cara some no fallback e o layout pisca).
        if (ultimo && m && m !== ultimo && Date.now() - ultimaRecarga > 30000) {
          ultimaRecarga = Date.now()
          setVersaoVrm(ultimaRecarga)
        }
        ultimo = m || ultimo
      } catch {
        /* hub offline: o corpo fica o que está */
      }
    }
    void ler()
    const id = setInterval(() => void ler(), 5000)
    return () => clearInterval(id)
  }, [])

  const mostrado = corpoAtivo ? (previa ?? estado) : PADRAO

  useEffect(() => {
    if (previewCanvasRef.current) {
      VisaoRaven.setPreviewElement(previewCanvasRef.current)
    }
  }, [visaoAtiva])

  const rotuloCamera = {
    close: "Close",
    torso: "Torso",
    inteiro: "Inteiro",
  }[cameraModo]

  return (
    <section
      className={
        "avatar" + (corpoAtivo ? "" : " em-pausa") + (arrastandoSobre ? " arrastando-pose" : "")
      }
      style={estiloFundo}
      onDragOver={lidarDragOver}
      onDragEnter={lidarDragEnter}
      onDragLeave={lidarDragLeave}
      onDrop={lidarDrop}
    >
      <span className="selo-estado">
        {corpoAtivo ? rotuloDoPreset(mostrado).rotulo : "corpo em pausa"}
      </span>

      {modoVisual === "3d" ? (
        <Cara estado={mostrado} versao={versaoVrm} />
      ) : (
        <Cara2D estado={mostrado} />
      )}

      {arrastandoSobre && (
        <div className="avatar-drop-overlay" aria-hidden="true">
          <div className="avatar-drop-caixa">
            <span className="avatar-drop-icone">📷</span>
            <span className="avatar-drop-titulo">Solte a imagem para a Raven imitar a pose</span>
            <span className="avatar-drop-sub">Visão Neural MediaPipe (100% Offline)</span>
          </div>
        </div>
      )}

      {avisoPose ? (
        <div className="aviso-avatar" role="status">
          {avisoPose}
        </div>
      ) : null}

      {modalBatismo?.aberto && (
        <ModalBatismoCognitivo
          ossos={modalBatismo.ossos}
          onConfirmar={confirmarBatismo}
          onDescartar={descartarBatismo}
          salvando={salvandoBatismo}
        />
      )}

      <AvatarHUD />

      {visaoAtiva && (
        <div className="webcam-preview-box">
          <canvas ref={previewCanvasRef} width={120} height={90} />
          <span className="webcam-label">VISÃO ATIVA</span>
        </div>
      )}

      {controlesAvatar ? (
        <div className="avatar-controles-topo">
          {modoVisual === "3d" && (
            <>
              <button
                type="button"
                className="btn-avatar-ctrl"
                onClick={alternarCameraModo}
                title="Alternar Modo de Câmera: Close / Torso / Inteiro (Tecla C)"
                aria-label={`Modo de câmara: ${rotuloCamera}`}
              >
                📹 {rotuloCamera}
              </button>
              <button
                type="button"
                className={"btn-avatar-ctrl" + (roupaAtiva ? "" : " off")}
                onClick={alternarRoupaAtiva}
                title="Alternar Vestimenta: Traje ON / Pele Livre OFF (Tecla R)"
                aria-label={roupaAtiva ? "Tirar o traje" : "Vestir o traje"}
                aria-pressed={roupaAtiva}
              >
                {roupaAtiva ? "🟡 Traje" : "⚪ Livre"}
              </button>
            </>
          )}
          <button
            type="button"
            className="alca-estados"
            onClick={() => setVerSeletor((v) => !v)}
            title="Abrir gaveta de ensaio de estados emocionais"
            aria-label={verSeletor ? "Fechar ensaio de estados" : "Abrir ensaio de estados"}
            aria-expanded={verSeletor}
          >
            {verSeletor ? "×" : "ensaio"}
          </button>
          <button
            type="button"
            className={"alca-estados" + (modeloAvatar === "teste" ? " teste" : "")}
            onClick={alternarModeloAvatar}
            title="Trocar de corpo: Raven oficial (VRM 1.0) / modelo de ensaio"
            aria-label={`Modelo: ${modeloAvatar === "teste" ? "ensaio" : "oficial"}`}
            aria-pressed={modeloAvatar === "teste"}
          >
            {modeloAvatar === "teste" ? "teste" : "oficial"}
          </button>
        </div>
      ) : null}

      {verSeletor && (
        <div className="seletor-estados">
          {nomesDaGaveta.map((e) => (
            <button
              key={e}
              className={e === mostrado ? "ativo" : ""}
              onClick={() => {
                setPrevia(e)
                AudioRaven.tocarSomContextual(e)
              }}
            >
              {rotuloDoPreset(e).rotulo}
            </button>
          ))}
          <button className="limpar" onClick={() => setPrevia(null)}>
            seguir o estado real
          </button>
        </div>
      )}
    </section>
  )
})
