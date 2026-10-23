// ───────────────────────────────────────────────────────────────────────────
//  A CONSOLA DA RAVEN — O Sistema Definitivo (Design Cyber-Gótico AAA)
//
//  - Interface multimodal unificada (3D Busto / 2D Arcano)
//  - HUD Tática sobre o avatar com mira, retículos e TARGET ACQUIRED
//  - Visualizador de ondas senoidais em tempo real no cabeçalho
//  - Tríade de Telemetria Biocognitiva (Osciloscópio, Radar e Grafo Neural)
//  - Sub-barra de Inteligência (Sentiment, confiança, falas) — tudo com FONTE
//  - Botões rápidos de ação cognitiva (Resumir, Análise Emotiva, etc.)
//  - Chat inteligente com suporte total a Markdown e tabelas GFM
//  - Voz Dora neural (Kokoro TTS) + Lip-Sync WebAudio FFT + 21 SFX contextuais
//  - Escuta hands-free em pt-BR com supressão de eco
//  - Visão computacional com rastreamento facial e ocular
//  - Gaveta de sliders FACS e botões de depuração rápida (Atalho D)
//  - Atalhos globais: Tecla D (Debug), Tecla V (Voz), Tecla M (Escuta)
//  - Gestão de processos (mordomo de servidores)
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { Cara } from "./cara/Face"
import { useHoraDaCasa } from "./cara/hora"
import { Cara2D } from "./cara/Cara2D"
import { AvatarHUD } from "./cara/AvatarHUD"
import { NOMES_ESTADO, PADRAO } from "./cara/estados"
import { usarLoja, hora } from "./estado/loja"
import {
  falar,
  ligarEventos,
  servidores,
  limparDuplicados,
  lerPulso,
  lerEstado,
  lerVoz,
  mordomo,
  lerProvider,
  definirProvider,
  marcarViva,
  lerPergunta,
  lerPerguntaSessao,
  responderPergunta,
  lerStats,
  lerSessoes,
  lerFio,
  lerStatsSessao,
  lerGoverno,
  governarEAguardar,
  type Processo,
  type EstadoProvider,
  type PedidoPendente,
  type SessaoResumo,
  type AcaoGoverno,
  type RespostaGoverno,
  type Voz,
} from "./canais/hub"
import { AudioRaven, PERFIS_VOZ, type PerfilVoz } from "./canais/audio"
import { avatarCtl, GESTOS_PROCEDURAIS } from "./cara/avatar/avatarCtl"
import { ModalBatismoCognitivo, type DadosBatismo } from "./cara/avatar/ModalBatismoCognitivo"
import { carregarCatalogoAnims, registrarExecucaoGesto } from "./cara/avatar/vrmaCatalogo"
import { VisaoRaven, CHAVE_VISAO_AUTO } from "./canais/visao"
import { EscutaRaven } from "./canais/escuta"
import { documentoVisivel } from "./lib/visibilidade"
import { useObservador } from "./lib/observador"
import { confirmar as confirmarDialogo, perguntar as perguntarDialogo } from "./lib/dialogo"
import { DebugDrawer } from "./paineis/DebugDrawer"
import { WidgetsBiocognitivos } from "./paineis/WidgetsBiocognitivos"
import { WaveformHeader } from "./paineis/WaveformHeader"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import remarkBreaks from "remark-breaks"

/**
 * O motor de uma aba. A verdade é o mapa por sessão; `visivel` é só a rede de
 * segurança para a primeira fala de uma aba que ainda não tem motor guardado.
 * Nunca se usa o motor de outra conversa: o fallback é o que o seletor mostra
 * AGORA e, ao ser usado, fica gravado naquela aba.
 */
function resolverModeloAba(
  id: string,
  modeloPorAba: Record<string, string>,
  modeloVisivel: string,
  definirModeloAba: (ses: string, modelo: string) => void,
): string {
  const salvo = modeloPorAba[id] ?? ""
  if (salvo) return salvo
  if (id && modeloVisivel) {
    definirModeloAba(id, modeloVisivel)
    return modeloVisivel
  }
  return ""
}

export default function App() {
  const definirEstado = usarLoja((s) => s.definirEstado)
  const definirFonteEstado = usarLoja((s) => s.definirFonteEstado)
  const definirPensamento = usarLoja((s) => s.definirPensamento)
  const definirProcessando = usarLoja((s) => s.definirProcessando)
  const definirAtivo = usarLoja((s) => s.definirAtivo)
  const processando = usarLoja((s) => s.processando)
  const marcarLigado = usarLoja((s) => s.marcarLigado)
  const acrescentar = usarLoja((s) => s.acrescentar)
  const definirVozAtiva = usarLoja((s) => s.definirVozAtiva)
  const definirEscutaAtiva = usarLoja((s) => s.definirEscutaAtiva)
  const definirVozInterrompida = usarLoja((s) => s.definirVozInterrompida)
  const debugAberto = usarLoja((s) => s.debugAberto)
  const definirDebugAberto = usarLoja((s) => s.definirDebugAberto)
  const definirDadosVisao = usarLoja((s) => s.definirDadosVisao)
  const alvo = usarLoja((s) => s.alvo)
  const soChat = usarLoja((s) => s.soChat)
  // O TRAVÃO DO CORPO: ==ON = o modelo (o corpo 3D/2D) aparece e vive; OFF = o
  // painel esquerdo é a LISTA de conversas== (o modelo é o «plus»).
  const corpoAtivo = usarLoja((s) => s.corpoAtivo)
  const definirCorpoAtivo = usarLoja((s) => s.definirCorpoAtivo)
  // AS FIXADAS (o «pin»): viajam com a viva para o plugin as poupar da expiração.
  const fixadas = usarLoja((s) => s.fixadas)
  // ==O MOTOR VIAJA NA FALA:== o modelo escolhido DA ABA vai na mensagem.
  const modeloPorAba = usarLoja((s) => s.modeloPorAba)
  const modeloVisivel = usarLoja((s) => s.modeloVisivel)
  const definirModeloAba = usarLoja((s) => s.definirModeloAba)
  // A CONVERSA da aba activa (o id `ses_…`): ==o endereço que viaja na mensagem.==
  const aba = usarAbaAtiva()
  const definirSessoes = usarLoja((s) => s.definirSessoes)
  const definirStats = usarLoja((s) => s.definirStats)
  const definirStatsAba = usarLoja((s) => s.definirStatsAba)
  const definirGoverno = usarLoja((s) => s.definirGoverno)

  // A FONTE DAS SESSÕES: ==um só observador==. As stats da conversa viva e o
  // registo (nome, datas, artefactos) entram na loja; quem precisar lê de lá —
  // nenhum painel abre o seu próprio poll. Sem canal, entra `null` (o frio).
  useEffect(() => {
    let vivo = true
    async function atualizar() {
      if (!documentoVisivel()) return
      const [s, r, g] = await Promise.all([lerStats(), lerSessoes(), lerGoverno()])
      if (!vivo) return
      definirStats(s)
      definirSessoes(r)
      definirGoverno(g)
      // As stats da ABA (por conversa): ==cada aba mostra os SEUS números, nunca
      // os da viva pendurados noutra.== Lê-se o estado atual sem se subscrever.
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

  // A VIVA DA CONSOLA (F5.d): ==quem vê é quem manda.== Ao trocar de aba, a consola
  // diz ao hub qual conversa está a mostrar; o plugin passa a espelhar ESSA aba nos
  // canais globais (barra · 💭 · cartão). Sem isto, ficavam presos na última
  // conversa onde se falou — e não se parecia duas TUIs.
  useEffect(() => {
    if (!aba.id) return
    // ==O PIN VIAJA COM A VIVA:== o plugin guarda as fixadas e poupa-as na
    // expiração (arquivar aos 10 dias, apagar aos 30). ==O que se prende, não se leva.==
    const publicar = () =>
      marcarViva(aba.id, Object.keys(usarLoja.getState().fixadas).filter(Boolean))
    void publicar()
    // ==O PULSO:== renova a assinatura — ==uma janela que pára perde a vez.==
    const t = setInterval(() => void publicar(), 4000)
    return () => clearInterval(t)
  }, [aba.id, fixadas])

  // O OBSERVADOR ENTRA NA MALHA (F: as mãos). ==A consola deixa de ser invisível.==
  // O App já tem o SEU fio SSE (aqui em baixo); só o anúncio vive no hook.
  useObservador()

  // O CATÁLOGO DE GESTOS AO ARRANCAR: sincroniza o menu e as tags
  useEffect(() => {
    void carregarCatalogoAnims()
  }, [])

  // 1. O fio com o Hub via SSE
  useEffect(() => {
    // ==A LIGAÇÃO É O ESTADO:== `onopen`/`onerror` do SSE dizem se o hub está
    // vivo — antes só um EVENTO o dizia, e o hub ocioso parecia offline.
    const fechar = ligarEventos((e) => {
      // O PENSAMENTO (F6): o raciocínio vivo (o 💭). Não mexe no estado — só o mostra.
      if (e.tipo === "pensamento") {
        definirPensamento(e.texto || "")
        return
      }
      // A ATIVIDADE: o agente está a trabalhar (ferramenta a correr) mesmo calado.
      // Sem isto, o silêncio parecia morte enquanto eu corria uma ferramenta longa.
      // ==E ela diz DE QUEM é o trabalho:== com duas conversas, a barra e o PARAR
      // têm de saber a quem obedecem.
      if (e.tipo === "atividade") {
        definirAtivo(Boolean(e.ativo), e.o_que || "", e.sessao || "", e.fila ?? 0)
        return
      }
      if (e.tipo === "fala_parcial" && e.texto) {
        AudioRaven.atualizarFluxo(e.id ?? "", e.fala || e.texto, Boolean(e.fim), e.frases)
        return
      }
      if (e.fonte) definirFonteEstado(e.fonte)
      if (e.tipo === "fala" && e.texto) {
        const est = e.estado || "Conversa"
        const frases = Array.isArray(e.frases) ? e.frases : []
        const acoesPorFrase = AudioRaven.vozAtiva && frases.length > 0
        // Com ações por frase, o estado é aplicado no início de cada áudio
        // (`onAcaoFrase`); o global só vale como fallback.
        if (!acoesPorFrase) definirEstado(est)
        definirPensamento("") // ao falar, o 💭 recolhe-se
        // A FALA É O FIM DO CICLO: solta as DUAS testemunhas — o nervo
        // (`processando`) e o trabalho (`ativo`) — no mesmo instante. Sem isto a
        // barra ficava a rodar até o plugin (por *polling*) publicar `ativo:false`.
        definirProcessando(false)
        definirAtivo(false, "")
        acrescentar({ quem: "raven", texto: e.texto, hora: e.ts || hora(), estado: est })
        const temSonsFrases =
          AudioRaven.vozAtiva &&
          frases.some((f) => Array.isArray(f.sons) && f.sons.length > 0)
        if (!temSonsFrases) {
          const sons = Array.isArray(e.sons) ? e.sons : []
          if (sons.length > 0) AudioRaven.tocarSons(sons)
          else AudioRaven.tocarSomContextual(est)
        }
        // A janela de fala vem do EVENTO só quando NÃO há voz: com voz ligada a
        // boca espera pelo áudio (senão articulava durante a síntese — e o Kokoro
        // a frio leva segundos, o que se via como uma boca a falar em silêncio).
        if (!AudioRaven.vozAtiva) {
          AudioRaven.abrirFala(
            e.duracao_ms ?? Math.max(3500, Math.min(e.texto.length * 80, 16000)),
          )
        }
        // ==TEXTO DE FALA ≠ TEXTO DE EXIBIÇÃO==: o hub manda os dois. O chat
        // mostra o `texto` (com Markdown); a voz diz o `fala` (limpo).
        AudioRaven.finalizarFluxo(e.part_id, e.fala || e.texto, frases)
      } else if (e.estado) {
        definirEstado(e.estado)
        AudioRaven.tocarSomContextual(e.estado)
      }
    },
    (aberto) => marcarLigado(aberto),
    )
    return fechar
  }, [definirEstado, definirFonteEstado, definirPensamento, definirProcessando, definirAtivo, marcarLigado, acrescentar])

  // Rede de segurança: se o agente nunca responder, a "barrinha" não fica presa.
  useEffect(() => {
    if (!processando) return
    const t = setTimeout(() => definirProcessando(false), 60000)
    return () => clearTimeout(t)
  }, [processando, definirProcessando])

  // 2. Conectar Visão aos dados do Store
  useEffect(() => {
    VisaoRaven.onDados = (dados) => {
      definirDadosVisao(dados)
    }
    // O ENVIO POR VOZ também acende a barra: sem isto, quem falava (em vez de
    // escrever) ficava no silêncio até o plugin publicar a 1.ª atividade.
    EscutaRaven.onEnvio = () => definirProcessando(true)
    // ==O UTILIZADOR FALOU POR CIMA==: a Raven foi calada. Acende o botão do
    // microfone um instante — o Criador vê que a interrupção aconteceu.
    EscutaRaven.onInterrompeu = () => {
      definirVozInterrompida(true)
      window.setTimeout(() => definirVozInterrompida(false), 1200)
    }

    // Auto-arranque da Visão no PC local (se habilitada em sessão anterior)
    try {
      const autoVisao = localStorage.getItem(CHAVE_VISAO_AUTO)
      if (autoVisao === "1" && !VisaoRaven.ativo) {
        VisaoRaven.iniciar().then((ativo) => usarLoja.getState().definirVisaoAtiva(ativo))
      }
    } catch {
      /* silêncio */
    }
  }, [definirDadosVisao, definirProcessando, definirVozInterrompida])

  // 2b. Ações por frase: expressão/sons no início do áudio de cada frase.
  useEffect(() => {
    AudioRaven.onAcaoFrase = (acao) => {
      if (acao.estado) definirEstado(acao.estado)
      if (acao.sons && acao.sons.length > 0) AudioRaven.tocarSons(acao.sons)
      // O `anim` da frase é um GESTO do corpo: o avatar toca o clip.
      if (acao.anim) avatarCtl.tocar(acao.anim)
      if (acao.postura) avatarCtl.postura(acao.postura)
    }
    avatarCtl.definirAoExecutarGesto((nome) => {
      void registrarExecucaoGesto(nome)
    })
    return () => {
      AudioRaven.onAcaoFrase = null
      avatarCtl.definirAoExecutarGesto(null)
    }
  }, [definirEstado])

  // 3. Atalhos Globais de Teclado: D (Debug), V (Voz), M (Microfone)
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
    // ==O texto vai CRU: o endereço vive na aba e na coluna, não colado à fala.==
    acrescentar({ quem: "voce", texto: prompt, hora: hora() })
    definirProcessando(true, aba.id)
    if (aba.id) void marcarViva(aba.id)
      const modelo = resolverModeloAba(aba.id, modeloPorAba, modeloVisivel, definirModeloAba)
      // ==A RAVEN ESTAVA A FALAR?== Então esta mensagem é uma interrupção:
      // o agente tem de saber que a resposta anterior ficou pela metade.
      const interrompida = AudioRaven.interromper()
      await falar(prompt, alvo, aba.id, modelo, interrompida, interrompida ? AudioRaven.textoInterrompido() : "")
  }

  const abaMobile = usarLoja((s) => s.abaAtivaMobile)
  const definirAbaMobile = usarLoja((s) => s.definirAbaAtivaMobile)

  // Divisor arrastável (Splitter) para controlar largura do Avatar e do Chat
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
      {/* Cantos ornamentados filigranados */}
      <div className="ornamento-canto top-left" />
      <div className="ornamento-canto top-right" />
      <div className="ornamento-canto bottom-left" />
      <div className="ornamento-canto bottom-right" />

      <Cabecalho />

      {/* Seletor tático de foco exclusivo para telas menores / mobile */}
      <div className="barra-abas-mobile">
        <button
          type="button"
          className={"btn-aba-mob " + (abaMobile === "avatar" ? "ativo" : "")}
          onClick={() => {
            // O GLB só carrega quando o rosto é pedido — não no arranque.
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
        {/* ==SÓ DIÁLOGO (o botão 💬):== o painel esquerdo — o MODELO **e** as
            conversas — desaparece; fica só a conversa. Fora desse modo, a lista
            é o chão e o modelo é o «plus». */}
        {!soChat ? (
          <>
            {corpoAtivo ? <Avatar /> : <ListaConversas />}

            {/* Divisória interativa arrastável (Splitter) */}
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
          {/* ==A barra de abas subiu para o painel esquerdo:== a lista É as
              conversas abertas — e o trabalho acende na linha certa. */}
          <SubBarraChat />
          {/* O PALCO: o fio e, ao lado, a coluna dos artefactos da sessão. */}
          <div className="palco">
            <Chat />
            <ColunaSessao />
          </div>          <PillsAcoes onAcao={enviarPromptAcao} />
          {/* ==O VIVO: o fio da vida, acima da escrita.== Sem ele, o silêncio
              parecia travamento — e não se sabia se a Raven pensava ou morria. */}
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

function Cabecalho() {
  const {
    ligado,
    falas,
    fioContagem,
    modoVisual,
    definirModoVisual,
    vozAtiva,
    definirVozAtiva,
    sonsAtivos,
    alternarSonsAtivos,
    escutaAtiva,
    definirEscutaAtiva,
    vozInterrompida,
    visaoAtiva,
    definirVisaoAtiva,
    dadosVisao,
    debugAberto,
    definirDebugAberto,
    soChat,
    definirSoChat,
    corpoAtivo,
    definirCorpoAtivo,
    controlesAvatar,
    definirControlesAvatar,
    gestosDisponiveis,
    telemetriaGestos,
  } = usarLoja()

  // O menu «⋯» guarda o que é secundário: debug, foco de diálogo, corpo e
  // renderizador. A barra fica com o que se usa a toda a hora.
  const [maisAberto, setMaisAberto] = useState(false)
  const maisRef = useRef<HTMLDivElement | null>(null)
  // ==A IDENTIDADE DA VOZ FICA AO LADO DO BOTÃO DA BOCA:== um clique troca o
  // perfil (Dora ↔ Doce). O `AudioRaven` é quem guarda e persiste a escolha.
  const [perfilVoz, setPerfilVoz] = useState<PerfilVoz>(() => AudioRaven.perfilVoz)
  const [inversaoVisaoX, setInversaoVisaoX] = useState<boolean>(() => VisaoRaven.inverterX)


  useEffect(() => {
    if (!maisAberto) return
    const aoClicarFora = (ev: MouseEvent) => {
      if (maisRef.current && !maisRef.current.contains(ev.target as Node)) {
        setMaisAberto(false)
      }
    }
    const aoTeclar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setMaisAberto(false)
    }
    window.addEventListener("mousedown", aoClicarFora)
    window.addEventListener("keydown", aoTeclar)
    return () => {
      window.removeEventListener("mousedown", aoClicarFora)
      window.removeEventListener("keydown", aoTeclar)
    }
  }, [maisAberto])

  useEffect(() => {
    AudioRaven.somContextualAtivo = sonsAtivos
  }, [sonsAtivos])

  const alternarVoz = () => {
    const nv = AudioRaven.alternarVoz()
    definirVozAtiva(nv)
  }

  const alternarEscuta = async () => {
    const ne = await EscutaRaven.alternar()
    definirEscutaAtiva(ne)
  }

  const alternarVisao = async () => {
    const nv = await VisaoRaven.alternar()
    definirVisaoAtiva(nv)
  }

  return (
    <header className="cabecalho painel">
      <div className="cabecalho-identidade">
        <span className="marca">RAVEN</span>
        <span className="item cabecalho-estado" title="estado da ligação ao hub">
          <span className={"ponto " + (ligado ? "on" : "off")} aria-hidden="true" />{" "}
          hub <b>{ligado ? "online" : "offline"}</b>
        </span>
        <span
          className="item cabecalho-falas"
          title="mensagens da conversa à vista (lidas da fonte)"
        >
          falas <b>{fioContagem ?? (falas.length || "—")}</b>
        </span>
      </div>

      {/* Cápsulas centrais de status com degradê — agora com o SELETOR de
          provider/modelo (o motor do modelo). Só o plugin toca a API. */}
      <div className="capsulas-centro">
        <SeletorProvider />
      </div>

      <div className="cabecalho-controles">
        <button
          type="button"
          className={
            "btn-hud " +
            (escutaAtiva ? "ativo escutando" : "") +
            (vozInterrompida ? " interrompeu" : "")
          }
          onClick={alternarEscuta}
          title="Alternar Escuta / Microfone (Tecla M)"
          aria-label={escutaAtiva ? "Desligar escuta" : "Ligar escuta"}
          aria-pressed={escutaAtiva}
        >
          <span aria-hidden="true">🎙️</span>
        </button>
        <button
          type="button"
          className={"btn-hud btn-visao-hud " + (visaoAtiva ? "ativo" : "")}
          onClick={alternarVisao}
          title={
            visaoAtiva
              ? `Visão Ativa${dadosVisao?.detectado ? ` · ${dadosVisao.nome || (dadosVisao.conhecido ? "Marcus" : "Presente")} (${dadosVisao.expressao || "neutro"})` : " · Sem rosto à vista"}`
              : "Alternar Visão Computacional"
          }
          aria-label={visaoAtiva ? "Desligar visão" : "Ligar visão"}
          aria-pressed={visaoAtiva}
        >
          <span aria-hidden="true">👁</span>
          {visaoAtiva && dadosVisao?.detectado ? (
            <span
              style={{
                fontSize: "10px",
                marginLeft: "5px",
                fontWeight: 600,
                color: dadosVisao.conhecido ? "var(--ouro, #c9a227)" : "var(--ciano, #5fd3d3)",
              }}
            >
              {dadosVisao.nome || (dadosVisao.conhecido ? "Marcus" : "Rosto")}
              {dadosVisao.expressao ? ` · ${dadosVisao.expressao}` : ""}
            </span>
          ) : null}
        </button>

        {visaoAtiva && (
          <button
            type="button"
            className="btn-hud btn-visao-espelho"
            onClick={() => {
              const novo = VisaoRaven.alternarInversaoX()
              setInversaoVisaoX(novo)
            }}
            title={
              inversaoVisaoX
                ? "Eixo Horizontal: Modo Espelho ativo (clique para alternar para Direto)"
                : "Eixo Horizontal: Modo Direto ativo (clique para alternar para Espelho)"
            }
            style={{ fontSize: "10px", padding: "0 6px", opacity: 0.88 }}
          >
            ⇄ {inversaoVisaoX ? "Espelho" : "Direto"}
          </button>
        )}

        {/* Visualizador de Onda Senoidal em Tempo Real */}
        <div className="header-waveform-slot" title="Fluxo de Frequência Vocal" aria-hidden="true">
          <WaveformHeader />
        </div>

        <button
          type="button"
          className={"btn-hud " + (vozAtiva ? "ativo" : "")}
          onClick={alternarVoz}
          title="Alternar Voz Dora (Tecla V)"
          aria-label={vozAtiva ? "Desligar voz" : "Ligar voz"}
          aria-pressed={vozAtiva}
        >
          <span aria-hidden="true">{vozAtiva ? "🔊" : "🔇"}</span>
        </button>

        {/* A VOZ DELA: o timbre escolhe-se aqui, ao lado da boca. */}
        <button
          type="button"
          className={
            "btn-hud btn-voz-perfil " +
            (perfilVoz.id !== PERFIS_VOZ[0].id ? "ativo" : "")
          }
          onClick={() => setPerfilVoz(AudioRaven.ciclarPerfilVoz())}
          title={`Voz: ${perfilVoz.nome} — clique para trocar`}
          aria-label={`Voz ${perfilVoz.nome}. Trocar voz`}
        >
          <span aria-hidden="true">🎙</span>
          <span className="voz-perfil-nome">{perfilVoz.nome}</span>
        </button>

        <div className="cabecalho-mais-wrap" ref={maisRef}>
          <button
            type="button"
            className={"btn-hud btn-mais " + (maisAberto ? "ativo" : "")}
            onClick={() => {
              const prox = !maisAberto
              setMaisAberto(prox)
              if (prox) void carregarCatalogoAnims()
            }}
            title="Mais controlos"
            aria-label="Mais controlos"
            aria-haspopup="menu"
            aria-expanded={maisAberto}
          >
            <span aria-hidden="true">⋯</span>
          </button>
          {maisAberto ? (
            <div className="cabecalho-mais-pop" role="menu">
              <button
                type="button"
                role="menuitem"
                className={debugAberto ? "ativo" : ""}
                onClick={() => {
                  definirDebugAberto(!debugAberto)
                  setMaisAberto(false)
                }}
              >
                <span>Depuração / FACS</span>
                <span className="atalho">D</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={soChat ? "ativo" : ""}
                onClick={() => {
                  definirSoChat(!soChat)
                  setMaisAberto(false)
                }}
              >
                <span>{soChat ? "Mostrar estação" : "Só diálogo"}</span>
                <span className="atalho">💬</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={corpoAtivo ? "ativo" : ""}
                onClick={() => {
                  definirCorpoAtivo(!corpoAtivo)
                  setMaisAberto(false)
                }}
              >
                <span>{corpoAtivo ? "Esconder corpo" : "Mostrar corpo"}</span>
                <span className="atalho">ON/OFF</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={controlesAvatar ? "ativo" : ""}
                onClick={() => {
                  definirControlesAvatar(!controlesAvatar)
                  setMaisAberto(false)
                }}
              >
                <span>{controlesAvatar ? "Esconder controlos" : "Mostrar controlos"}</span>
                <span className="atalho">avatar</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  definirModoVisual(modoVisual === "3d" ? "2d" : "3d")
                  setMaisAberto(false)
                }}
              >
                <span>Renderizador</span>
                <span className="atalho">{modoVisual.toUpperCase()}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={sonsAtivos ? "ativo" : ""}
                onClick={() => {
                  alternarSonsAtivos()
                  setMaisAberto(false)
                }}
                title="Sons contextuais do estado e [SOUND:x] (não afeta a voz)"
              >
                <span>Sons</span>
                <span className="atalho">{sonsAtivos ? "ON" : "OFF"}</span>
              </button>



              <div className="cabecalho-mais-secao" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }} aria-hidden="true">
                <span>Gestos</span>
                <a
                  href="/studio/index.html"
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: "var(--ouro)",
                    fontSize: "10.5px",
                    textDecoration: "none",
                    fontWeight: 600,
                    letterSpacing: "0.5px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "3px",
                  }}
                  title="Abrir o Raven Pose Studio para curadoria e edição"
                >
                  Studio ↗
                </a>
              </div>
              <div className="cabecalho-mais-gestos">
                {gestosDisponiveis.map((gesto) => {
                  const ehProcedural = (GESTOS_PROCEDURAIS as readonly string[]).includes(gesto)
                  const tel = telemetriaGestos[gesto]
                  const maestria = tel?.maestria ?? 1
                  const usos = tel?.usos ?? 0
                  const badge = maestria === 4 ? "👑" : maestria === 3 ? "🔥" : maestria === 2 ? "⚡" : "🌱"
                  return (
                    <button
                      key={gesto}
                      type="button"
                      role="menuitem"
                      title={`Tocar o gesto ${gesto} (Maestria: Nível ${maestria} · ${usos} usos)${ehProcedural ? " [procedural]" : ""}`}
                      onClick={() => {
                        const s = usarLoja.getState()
                        // Um gesto vive no tronco/braços: no Close não se vê.
                        if (s.cameraModo === "close") s.definirCameraModo("torso")
                        avatarCtl.tocar(gesto)
                        setMaisAberto(false)
                      }}
                    >
                      <span style={{ marginRight: "5px", fontSize: "11px" }}>{badge}</span>
                      {gesto}
                      {usos > 0 ? (
                        <span style={{ opacity: 0.6, fontSize: "10px", marginLeft: "4px" }}>
                          ({usos})
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>

    </header>
  )
}

// ───────────────────────────────────────────────────────────────────────────
//  O SELETOR DE PROVIDER — a escolha de provider/modelo na consola.
//
//  Duas cápsulas: o provider e o modelo. A lista e o modelo ATUAL vêm do plugin
//  do opencode (via hub); a escolha volta como PEDIDO e o plugin aplica-a na API
//  global. ==Um estado, N observadores: a consola só mostra e pede.==
// ───────────────────────────────────────────────────────────────────────────
function SeletorProvider() {
  const [estado, setEstado] = useState<EstadoProvider | null>(null)
  const [escolha, setEscolha] = useState<{ provider: string; modelo: string } | null>(null)
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean } | null>(null)
  const [aEnviar, setAEnviar] = useState(false)
  // A CONVERSA da aba activa: ==o motor escolhe-se POR aba (F5.c).==
  const abaAtiva = usarLoja((s) => s.abaAtiva)
  // A ABA ACTIVA (o `ses_…`): a chave do motor que VIAJA na fala.
  const aba = usarAbaAtiva()
  const definirModeloAba = usarLoja((s) => s.definirModeloAba)
  const modeloPorAba = usarLoja((s) => s.modeloPorAba)
  const definirModeloVisivel = usarLoja((s) => s.definirModeloVisivel)

  // Trocar de aba limpa a escolha optimista (==era da aba anterior, não desta==).
  useEffect(() => {
    setEscolha(null)
  }, [abaAtiva])

  useEffect(() => {
    let vivo = true
    async function atualizar() {
      if (!documentoVisivel()) return
      const e = await lerProvider()
      if (vivo && e) setEstado(e)
    }
    atualizar()
    const t = setInterval(atualizar, 4000)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 4000)
    return () => clearTimeout(t)
  }, [aviso])

  const providers = estado?.providers ?? []

  // O estado EFETIVO mostrado: primeiro o que a ABA já guardou, depois a escolha
  // otimista, depois o que o canal diz. ==Trocar de aba mostra o motor DELA.==
  const salvo = aba.id ? modeloPorAba[aba.id] ?? "" : ""
  const [provSalvo, modSalvo] = salvo.includes("/") ? salvo.split("/", 2) : ["", ""]
  const provValido = providers.some((p) => p.id === provSalvo) ? provSalvo : ""
  // ==VAZIO NAO E' ESCOLHA.== Com `??`, um `provValido` vazio (`""`) conta como
  // valor — a cadeia parava ali, `providerAtual` ficava `""`, a lista de modelos
  // vinha vazia e o seletor morria desativado ("—") numa aba ainda sem motor
  // guardado. `||` salta os vazios e deixa o canal decidir. (O mesmo para o modelo.)
  const providerAtual =
    escolha?.provider || provValido || estado?.provider || providers[0]?.id || ""
  const modelos = providers.find((p) => p.id === providerAtual)?.modelos ?? []
  const modValido = modelos.some((m) => m.id === modSalvo) ? modSalvo : ""
  const modeloAtual =
    escolha?.modelo || modValido || estado?.modelo || modelos[0]?.id || ""

  // ==O MOTOR VIAJA NA FALA:== a escolha fica guardada POR ABA. Se a aba ainda
  // não tem motor, regista o que está à vista; se já tem, ==nunca o pisa ao
  // trocar de aba.==
  useEffect(() => {
    if (!providerAtual || !modeloAtual) return
    definirModeloVisivel(`${providerAtual}/${modeloAtual}`)
  }, [providerAtual, modeloAtual, definirModeloVisivel])

  useEffect(() => {
    if (!aba.id || !providerAtual || !modeloAtual) return
    if (modeloPorAba[aba.id]) return
    definirModeloAba(aba.id, `${providerAtual}/${modeloAtual}`)
  }, [aba.id, providerAtual, modeloAtual, modeloPorAba, definirModeloAba])

  if (!providers.length) {
    return (
      <span
        className="capsula-campo"
        title="o seletor acende quando o plugin do opencode publicar os providers"
      >
        <span className="capsula-rotulo">modelo</span>
        <span className="capsula-vazio">à espera do motor</span>
      </span>
    )
  }

  const aplicar = async (provId: string, modId: string) => {
    if (!provId || !modId) return
    const alvo = `${provId}/${modId}`
    const anterior = aba.id ? modeloPorAba[aba.id] ?? "" : ""
    setEscolha({ provider: provId, modelo: modId })
    if (aba.id) definirModeloAba(aba.id, alvo)
    setAEnviar(true)
    try {
      const ok = await definirProvider(alvo, aba.id || abaAtiva)
      setAviso(ok ? { texto: "aplicado", erro: false } : { texto: "falhou", erro: true })
      if (!ok) {
        setEscolha(null)
        if (aba.id) definirModeloAba(aba.id, anterior)
      }
    } finally {
      setAEnviar(false)
    }
  }

  const trocarProvider = (provId: string) => {
    const novos = providers.find((p) => p.id === provId)?.modelos ?? []
    // Mantém o modelo se ele existir no novo provider; senão, o primeiro.
    const modId = novos.some((m) => m.id === modeloAtual) ? modeloAtual : novos[0]?.id ?? ""
    aplicar(provId, modId)
  }

  return (
    <>
      <label className="capsula-campo" title="o provider (o motor do modelo)">
        <span className="capsula-rotulo">provider</span>
        <select
          className="capsula-select"
          value={providerAtual}
          onChange={(ev) => trocarProvider(ev.target.value)}
          disabled={aEnviar}
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name || p.id}
            </option>
          ))}
        </select>
      </label>
      <span className="capsula-campo" title="o modelo (clica para procurar)">
        <span className="capsula-rotulo">modelo</span>
        <SeletorModelo
          modelos={modelos}
          atual={modeloAtual}
          disabled={aEnviar}
          onEscolher={(id) => aplicar(providerAtual, id)}
        />
      </span>
      {/* O OMNIROUTE: um gateway fora do catálogo. Se estiver off, o provider
          some da lista — a cápsula DIZ isso em vez de o esconder. */}
      {estado?.omniroute && !estado.omniroute.viva && (
        <span
          className="capsula-aviso erro"
          title="o gateway OmniRoute (localhost:20128) está desligado — os modelos dele não aparecem"
        >
          OmniRoute off
        </span>
      )}
      {aviso && (
        <span className={"capsula-aviso" + (aviso.erro ? " erro" : "")}>{aviso.texto}</span>
      )}
    </>
  )
}

// O COMBOBOX DO MODELO: com 127 modelos no `opencode`, um `<select>` não serve —
// aqui há BUSCA. O gatilho mostra o modelo atual; o popover tem o campo de
// procura e a lista filtrada (id + nome). ==Encontrar em vez de percorrer.==
function SeletorModelo({
  modelos,
  atual,
  disabled,
  onEscolher,
}: {
  modelos: { id: string; name: string }[]
  atual: string
  disabled: boolean
  onEscolher: (id: string) => void
}) {
  const [aberto, setAberto] = useState(false)
  const [busca, setBusca] = useState("")
  const caixaRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!aberto) return
    const aoClicarFora = (ev: MouseEvent) => {
      if (caixaRef.current && !caixaRef.current.contains(ev.target as Node)) setAberto(false)
    }
    const aoTeclar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setAberto(false)
    }
    window.addEventListener("mousedown", aoClicarFora)
    window.addEventListener("keydown", aoTeclar)
    return () => {
      window.removeEventListener("mousedown", aoClicarFora)
      window.removeEventListener("keydown", aoTeclar)
    }
  }, [aberto])

  const q = busca.trim().toLowerCase()
  const filtrados = q
    ? modelos.filter(
        (m) => m.id.toLowerCase().includes(q) || (m.name || "").toLowerCase().includes(q),
      )
    : modelos
  const rotulo = atual ? modelos.find((m) => m.id === atual)?.name || atual : "—"

  return (
    <div className="combo" ref={caixaRef}>
      <button
        type="button"
        className="capsula-select combo-gatilho"
        onClick={() => setAberto((v) => !v)}
        disabled={disabled || modelos.length === 0}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-label="Escolher modelo"
      >
        <span className="combo-rotulo">{rotulo}</span>
        <span className="combo-seta">▾</span>
      </button>
      {aberto && (
        <div className="combo-pop">
          <input
            className="combo-busca"
            autoFocus
            value={busca}
            onChange={(ev) => setBusca(ev.target.value)}
            placeholder="procurar modelo…"
            aria-label="Procurar modelo"
          />
          <div className="combo-lista">
            {filtrados.length === 0 ? (
              <div className="combo-vazio">nenhum</div>
            ) : (
              filtrados.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={"combo-item" + (m.id === atual ? " ativo" : "")}
                  onClick={() => {
                    onEscolher(m.id)
                    setAberto(false)
                    setBusca("")
                  }}
                >
                  <span className="combo-nome">{m.name || m.id}</span>
                  <span className="combo-id">{m.id}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Avatar() {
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
  // A CASA: a hora do Criador veste o palco. As cores viajam por variáveis
  // CSS — o fundo é composto, não pedido a nenhum servidor.
  const casa = useHoraDaCasa()
  const visaoAtiva = usarLoja((s) => s.visaoAtiva)
  // O TRAVÃO DO CORPO: ==em pausa, a Raven não reage — o corpo congela== no
  // estado neutro (nem movimento nem sentimento). A fala continua livre.
  const corpoAtivo = usarLoja((s) => s.corpoAtivo)
  const cameraModo = usarLoja((s) => s.cameraModo)
  const alternarCameraModo = usarLoja((s) => s.alternarCameraModo)
  const roupaAtiva = usarLoja((s) => s.roupaAtiva)
  const modeloAvatar = usarLoja((s) => s.modeloAvatar)
  const alternarModeloAvatar = usarLoja((s) => s.alternarModeloAvatar)
  const alternarRoupaAtiva = usarLoja((s) => s.alternarRoupaAtiva)
  const controlesAvatar = usarLoja((s) => s.controlesAvatar)

  const [previa, setPrevia] = useState<string | null>(null)

  // Um estado vindo de fora (gaveta de ensaio, fala) limpa a prévia: senão a
  // prévia antiga continuava a ganhar e o ensaio parecia morto.
  useEffect(() => {
    setPrevia(null)
  }, [estado])
  const [verSeletor, setVerSeletor] = useState(false)
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null)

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
      className={"avatar" + (corpoAtivo ? "" : " em-pausa") + (arrastandoSobre ? " arrastando-pose" : "")}
      style={casa.css as unknown as CSSProperties}
      onDragOver={lidarDragOver}
      onDragEnter={lidarDragEnter}
      onDragLeave={lidarDragLeave}
      onDrop={lidarDrop}
    >
      <span className="selo-estado">{corpoAtivo ? mostrado : "corpo em pausa"}</span>

      {/* Rosto 3D ou Rosto 2D de acordo com a preferência */}
      {modoVisual === "3d" ? (
        <Cara estado={mostrado} />
      ) : (
        <Cara2D estado={mostrado} />
      )}

      {/* Dropzone Overlay visual quando o usuário arrasta uma imagem sobre o corpo */}
      {arrastandoSobre && (
        <div className="avatar-drop-overlay" aria-hidden="true">
          <div className="avatar-drop-caixa">
            <span className="avatar-drop-icone">📷</span>
            <span className="avatar-drop-titulo">Solte a imagem para a Raven imitar a pose</span>
            <span className="avatar-drop-sub">Visão Neural MediaPipe (100% Offline)</span>
          </div>
        </div>
      )}

      {/* Aviso contextual de pose sobre a viewport */}
      {avisoPose ? (
        <div className="aviso-avatar" role="status">
          {avisoPose}
        </div>
      ) : null}

      {/* Modal de Batismo Cognitivo (Opção B) */}
      {modalBatismo?.aberto && (
        <ModalBatismoCognitivo
          ossos={modalBatismo.ossos}
          onConfirmar={confirmarBatismo}
          onDescartar={descartarBatismo}
          salvando={salvandoBatismo}
        />
      )}

      {/* Sobreposição Tática Cyber-Gótica (TARGET ACQUIRED, Retículos e Colimações) */}
      <AvatarHUD />

      {/* Mini Preview da Câmera quando a Visão Computacional estiver engajada */}
      {visaoAtiva && (
        <div className="webcam-preview-box">
          <canvas ref={previewCanvasRef} width={120} height={90} />
          <span className="webcam-label">VISÃO ATIVA</span>
        </div>
      )}

      {/* Controles Táticos do Avatar: Câmera, Roupa e Ensaio de Estados.
          Podem esconder-se pelo menu «⋯» → «Controlos do avatar». */}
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
          {NOMES_ESTADO.map((e) => (
            <button
              key={e}
              className={e === mostrado ? "ativo" : ""}
              onClick={() => {
                setPrevia(e)
                AudioRaven.tocarSomContextual(e)
              }}
            >
              {e}
            </button>
          ))}
          <button className="limpar" onClick={() => setPrevia(null)}>
            seguir o estado real
          </button>
        </div>
      )}
    </section>
  )
}

// O PENSAMENTO VIVO (F6): o raciocínio do agente (o 💭) a respirar enquanto pensa.
// Some quando a Raven fala — pensar e dizer são dois tempos.
// O VIVO (acima da escrita): ==o silêncio não pode parecer morte.== Diz em que pé
// está a conversa à vista — a pensar (com o raciocínio a CRESCER), a correr uma
// ferramenta, ou à espera de ti — e um RELÓGIO sobe: ==se parar de subir, é que
// travou.== Sem isto, um minuto calado parecia um minuto morto.
function IndicadorVivo() {
  const ativo = usarLoja((s) => s.ativo)
  const oQue = usarLoja((s) => s.oQueAtivo)
  const trabalhoDe = usarLoja((s) => s.trabalhoDe)
  const emFila = usarLoja((s) => s.emFila)
  const processando = usarLoja((s) => s.processando)
  const pensamento = usarLoja((s) => s.pensamento)
  const aba = usarAbaAtiva()

  // Sem dono (`trabalhoDe` vazio) conta como nosso; senão, é de outra conversa.
  const meu = processando || (ativo && (!trabalhoDe || trabalhoDe === aba.id))
  const alheio = ativo && !meu
  const aTrabalhar = meu || alheio

  const [, setTique] = useState(0)
  const inicio = useRef(0)
  useEffect(() => {
    if (!aTrabalhar) {
      inicio.current = 0
      return
    }
    if (!inicio.current) inicio.current = Date.now()
    const t = setInterval(() => setTique((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [aTrabalhar])

  if (!aTrabalhar) return null
  const seg = inicio.current ? Math.floor((Date.now() - inicio.current) / 1000) : 0
  const espera = meu && (oQue === "pergunta" || oQue === "permissao")
  const pensaAqui = meu && !espera && Boolean(pensamento)
  const base = alheio
    ? `a trabalhar noutra conversa${oQue ? " · " + oQue : ""}`
    : espera
      ? oQue === "permissao"
        ? "à espera da tua permissão"
        : "à espera da tua resposta — responde no cartão"
      : pensaAqui
        ? "a pensar"
        : oQue === "esperar"
          ? "à espera do modelo"
          : oQue === "a parar"
            ? "a parar…"
            : oQue
              ? `a trabalhar · ${oQue}`
              : "a processar…"
  // AS FALAS À ESPERA (2026-10-23): dizer quantas são — ==entregue não é lido.==
  const rotulo = emFila > 0 ? `${base} · ${emFila} em fila` : base
  return (
    <div
      className={"vivo" + (espera ? " espera" : "")}
      title={pensaAqui ? pensamento : rotulo}
    >
      <div className="vivo-barra" aria-hidden="true">
        <span />
      </div>
      <span className="vivo-texto">{rotulo}</span>
      <span className="vivo-seg">{seg}s</span>
      {pensaAqui ? (
        <span className="vivo-pensamento">💭 {pensamento.replace(/\s+/g, " ")}</span>
      ) : null}
    </div>
  )
}

// O CARTÃO DA PERGUNTA / PERMISSÃO: quando o opencode ESPERA por ti (uma permissão
// — allow/always/reject — ou uma pergunta com opções), a consola mostra o pedido e
// responde. ==É isto que faz a consola SER o opencode, não um espelho parcial.==
// E ENVIAR NÃO É ENTREGAR: o cartão diz em que pé está a entrega; ==se falhar, as
// opções voltam em vez de fingirmos que acabou.==
function CartaoPergunta() {
  const [pedido, setPedido] = useState<PedidoPendente | null>(null)
  const [aEnviar, setAEnviar] = useState(false)
  // A escolha de cada pergunta, pelo ÍNDICE dela: ==não há resposta “da primeira”==
  // quando o opencode faz três perguntas.
  const [escolhas, setEscolhas] = useState<Record<number, string>>({})
  const [enviado, setEnviado] = useState<{ id: string; ts: number } | null>(null)
  const [semEntrega, setSemEntrega] = useState(false)
  const idRef = useRef<string>("")
  const definirProcessando = usarLoja((s) => s.definirProcessando)
  const definirAtivo = usarLoja((s) => s.definirAtivo)
  const definirAbaAtiva = usarLoja((s) => s.definirAbaAtiva)
  const aba = usarAbaAtiva()

  // O pedido vive no plugin (canal); aqui só se lê e responde. Intervalo curto:
  // ==uma espera não pode passar despercebida.==
  useEffect(() => {
    let vivo = true
    async function atualizar() {
      if (!documentoVisivel()) return
      // ==O CARTAO DA ABA À VISTA:== lê-se o canal da CONVERSA que se olha (não só
      // o espelho da viva). Sem isto, abrir a aba de uma pergunta feita noutra
      // conversa mostrava o vazio — e o opencode ficava parado, sem ninguém ver.
      const daAba = aba.id ? await lerPerguntaSessao(aba.id) : null
      const p = daAba?.disponivel && daAba.id ? daAba : await lerPergunta()
      if (!vivo) return
      const id = p?.disponivel && p.id ? String(p.id) : ""
      if (id !== idRef.current) {
        // Pedido novo — ou fechado: as marcas do anterior morrem com ele.
        idRef.current = id
        setEscolhas({})
        setEnviado(null)
      }
      setPedido(p)
    }
    atualizar()
    const t = setInterval(atualizar, 1500)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [aba.id])

  // A ESPERA PELA ENTREGA: passado o prazo sem o canal fechar, a verdade aparece.
  useEffect(() => {
    if (!enviado) {
      setSemEntrega(false)
      return
    }
    const t = setTimeout(() => setSemEntrega(true), 6000)
    return () => clearTimeout(t)
  }, [enviado])

  if (!pedido?.disponivel || !pedido.id) return null

  // ==Um pedido pertence a uma CONVERSA.== Se a espera é de OUTRA aba, não se
  // responde por engano: diz-se de quem é e dá-se o atalho para lá ir.
  const sessaoDoPedido = String(pedido.sessao ?? "")
  if (sessaoDoPedido && aba.id && sessaoDoPedido !== aba.id) {
    return (
      <div className="cartao-pergunta cartao-pergunta-outra">
        <div className="cartao-pergunta-titulo">
          há uma espera noutra conversa
        </div>
        <div className="cartao-pergunta-corpo">
          {pedido.tipo === "pergunta" ? "uma pergunta" : "uma permissão"} em{" "}
          <span className="col-sessao-mono">{sessaoDoPedido.slice(0, 11)}</span> — a
          Raven está parada à espera.
        </div>
        <div className="cartao-pergunta-acoes">
          <button
            type="button"
            className="btn-pergunta"
            onClick={() => definirAbaAtiva(sessaoDoPedido)}
          >
            Ir para essa conversa
          </button>
        </div>
      </div>
    )
  }

  async function enviar(corpo: { resposta?: string; answers?: string[][] }) {
    if (!pedido?.id) return
    setAEnviar(true)
    const ok = await responderPergunta({
      id: pedido.id,
      tipo: pedido.tipo ?? "permissao",
      ...corpo,
    })
    if (ok) {
      // A resposta saiu daqui: solta a barra já e vigia a ENTREGA.
      setEnviado({ id: String(pedido.id), ts: Date.now() })
      definirProcessando(false)
      definirAtivo(false)
    }
    setAEnviar(false)
  }

  // UMA PERGUNTA, UMA ESCOLHA: clicar marca o bloco; quando a última fica marcada,
  // as respostas vão por ORDEM — ==o índice do array é a pergunta.==
  function escolher(i: number, label: string) {
    if (semEntrega) setSemEntrega(false)
    const novas = { ...escolhas, [i]: label }
    setEscolhas(novas)
    const perguntas = pedido?.perguntas ?? []
    if (perguntas.length > 0 && perguntas.every((_, k) => novas[k] !== undefined)) {
      void enviar({ answers: perguntas.map((_, k) => [novas[k] ?? ""]) })
    }
  }

  // JÁ SAIU DAQUI: só a linha do estado — ==o cartão volta se a entrega falhar.==
  if (enviado && enviado.id === String(pedido.id) && !semEntrega) {
    return (
      <div className="cartao-pergunta cartao-pergunta-entregando" role="status">
        <div className="cartao-pergunta-topo">
          <span className="cartao-pergunta-tipo">
            {pedido.tipo === "pergunta" ? "❓ pergunta" : "🛡 permissão"}
          </span>
          {pedido.titulo ? (
            <span className="cartao-pergunta-titulo">{pedido.titulo}</span>
          ) : null}
        </div>
        <div className="cartao-pergunta-estado">resposta enviada · a entregar ao opencode…</div>
      </div>
    )
  }

  return (
    <div className="cartao-pergunta" role="alertdialog" aria-label="o opencode espera por ti">
      <div className="cartao-pergunta-topo">
        <span className="cartao-pergunta-tipo">
          {pedido.tipo === "pergunta" ? "❓ pergunta" : "🛡 permissão"}
        </span>
        {pedido.titulo ? (
          <span className="cartao-pergunta-titulo">{pedido.titulo}</span>
        ) : null}
      </div>

      {pedido.alvo ? (
        <div className="cartao-pergunta-alvo">
          <code>{pedido.alvo}</code>
        </div>
      ) : null}

      {/* A ENTREGA FALHOU: diz-se. ==O pedido continua aberto — e não se esconde.== */}
      {semEntrega ? (
        <div className="cartao-pergunta-aviso">
          a resposta não foi entregue — o opencode continua à espera. Tenta de novo.
        </div>
      ) : null}

      {/* PERMISSÃO: permite uma vez, sempre, ou recusa. */}
      {pedido.tipo !== "pergunta" && (pedido.opcoes?.length ?? 0) > 0 ? (
        <div className="cartao-pergunta-acoes">
          {pedido.opcoes!.map((o) => (
            <button
              key={o.valor}
              type="button"
              className={
                "btn-pergunta " +
                (o.valor === "reject" ? "recusar" : o.valor === "always" ? "sempre" : "")
              }
              disabled={aEnviar}
              title={o.descricao}
              onClick={() => enviar({ resposta: o.valor })}
            >
              {o.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* PERGUNTA: cada pergunta abre as suas opções. */}
      {pedido.tipo === "pergunta" && (pedido.perguntas?.length ?? 0) > 0 ? (
        <div className="cartao-pergunta-corpo">
          {pedido.perguntas!.map((q, i) => (
            <div key={i} className="cartao-pergunta-bloco">
              {q.header ? <div className="cartao-pergunta-header">{q.header}</div> : null}
              {q.question ? <div className="cartao-pergunta-texto">{q.question}</div> : null}
              <div className="cartao-pergunta-acoes">
                {(q.options ?? []).map((opt, j) => (
                  <button
                    key={j}
                    type="button"
                    className={
                      "btn-pergunta" + (escolhas[i] === opt.label ? " escolhida" : "")
                    }
                    disabled={aEnviar}
                    title={opt.description}
                    onClick={() => escolher(i, opt.label ?? "")}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

// A LISTA DE CONVERSAS (o painel esquerdo, à Antigravity): ==a lista é o CHÃO; o
// modelo (o avatar) é o «plus».== Cada conversa diz o título, a IDADE, e se está
// fixada/arquivada; o «⋯» abre as ações do GOVERNO (F3) — fixar · arquivar ·
// desarquivar · apagar. ==Nada se apaga em silêncio: apagar pede a tua mão.==
function ListaConversas() {
  const reg = usarLoja((s) => s.sessoes)
  const stats = usarLoja((s) => s.stats)
  const fixadas = usarLoja((s) => s.fixadas)
  const definirFixada = usarLoja((s) => s.definirFixada)
  const escolhida = usarLoja((s) => s.abaAtiva)
  const definirAbaAtiva = usarLoja((s) => s.definirAbaAtiva)
  const definirSessoes = usarLoja((s) => s.definirSessoes)
  // AS PASTAS (a árvore): ==a TUA arrumação — cada conversa numa gaveta-tema==
  // (X, Y…). O opencode não sabe de pastas; a consola é que agrupa.
  const pastas = usarLoja((s) => s.pastas)
  const definirPasta = usarLoja((s) => s.definirPasta)
  const pastasFechadas = usarLoja((s) => s.pastasFechadas)
  const alternarPasta = usarLoja((s) => s.alternarPasta)
  // ==O PROCESSAMENTO POR CONVERSA:== a barra do envio/pensamento deixa de ser
  // uma só da estação e passa a acender NA LINHA da conversa que trabalha.
  const processandoPor = usarLoja((s) => s.processandoPor)
  const ativo = usarLoja((s) => s.ativo)
  const oQueAtivo = usarLoja((s) => s.oQueAtivo)
  const trabalhoDe = usarLoja((s) => s.trabalhoDe)
  // ==O PENSAMENTO DA VIVA:== o raciocínio vivo desce para a LINHA da conversa
  // que o pensa — ==vê-se o processo, não se fica no escuro.==
  const pensamento = usarLoja((s) => s.pensamento)
  // ==O RELÓGIO DA VIDA:== durante o silêncio (a pensar, a correr), o contador
  // sobe a cada segundo — ==se parar, é que travou.== Sem isto, um minuto calado
  // parecia um minuto morto.
  const [, setTique] = useState(0)
  const inicios = useRef<Record<string, number>>({})
  useEffect(() => {
    if (!ativo) return
    const t = setInterval(() => setTique((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [ativo])
  const [verArquivadas, setVerArquivadas] = useState(false)
  const [menu, setMenu] = useState("")
  const [aFazer, setAFazer] = useState("")
  const [aCriar, setACriar] = useState(false)

  async function novaConversa() {
    setACriar(true)
    const r = await governarEAguardar("nova", "", {})
    setACriar(false)
    const novo = r.ok ? String((r.dados as { id?: string } | undefined)?.id ?? "") : ""
    if (!novo) return
    definirAbaAtiva(novo)
    const rr = await lerSessoes()
    if (rr) definirSessoes(rr)
  }

  const vivaId = stats?.sessao ?? reg?.viva ?? ""
  const activa = escolhida || vivaId
  const todas = [...(reg?.sessoes ?? [])]
    .filter((x) => x.id)
    .sort((a, b) => {
      const fa = fixadas[a.id] ? 1 : 0
      const fb = fixadas[b.id] ? 1 : 0
      if (fa !== fb) return fb - fa
      return (b.tocada ?? 0) - (a.tocada ?? 0)
    })
  const visiveis = todas.filter((s) => verArquivadas || !s.arquivada)

  async function agir(acao: "arquivar" | "desarquivar" | "apagar", id: string) {
    setMenu("")
    setAFazer(id)
    await governarEAguardar(acao, id, {})
    setAFazer("")
  }

  // Mover uma conversa de gaveta. As pastas existentes aparecem como opções —
  // ==escolher é reutilizar; escrever é criar.== O nome novo é comparado sem
  // caixa/acentos para não nascer uma gaveta gémea.
  async function moverParaPasta(id: string) {
    setMenu("")
    const existentes = [...new Set(Object.values(pastas).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    )
    const nome = await perguntarDialogo({
      titulo: "Mover para pasta",
      mensagem: "Escolhe uma pasta existente ou escreve um nome novo.",
      valor: pastas[id] ?? "",
      placeholder: "nome da pasta",
      confirmar: "Mover",
      opcoes: [
        { valor: "", rotulo: "sem pasta" },
        ...existentes.map((p) => ({ valor: p, rotulo: p })),
      ],
    })
    if (nome === null) return
    const limpo = nome.trim()
    if (!limpo) {
      definirPasta(id, "")
      return
    }
    const existente = existentes.find(
      (p) => p.localeCompare(limpo, "pt", { sensitivity: "base" }) === 0,
    )
    definirPasta(id, existente ?? limpo)
  }

  // ==ARQUIVAR A GAVETA TODA:== um gesto esconde todas as conversas da pasta.
  async function arquivarPasta(nome: string) {
    const ids = Object.keys(pastas).filter((k) => pastas[k] === nome)
    for (const id of ids) await governarEAguardar("arquivar", id, {})
  }

  // A ÁRVORE: agrupa as visíveis por pasta. ==As pastas que já existem também
  // aparecem quando estão vazias== — senão o Criador não as vê e cria uma gémea.
  const pastasExistentes = [...new Set(Object.values(pastas).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  )
  const grupos: Array<{ nome: string; itens: SessaoResumo[] }> = []
  {
    const mapa = new Map<string, SessaoResumo[]>()
    for (const nome of pastasExistentes) mapa.set(nome, [])
    for (const s of visiveis) {
      const nome = pastas[s.id] ?? ""
      const arr = mapa.get(nome) ?? []
      arr.push(s)
      mapa.set(nome, arr)
    }
    // «sem pasta» só entra se tiver conversas visíveis.
    if (!mapa.get("")?.length) mapa.delete("")
    const nomes = [...mapa.keys()].sort((a, b) => {
      const va = (mapa.get(a)?.length ?? 0) > 0 ? 0 : 1
      const vb = (mapa.get(b)?.length ?? 0) > 0 ? 0 : 1
      if (va !== vb) return va - vb
      if (a === "") return 1
      if (b === "") return -1
      return a.localeCompare(b)
    })
    for (const n of nomes) grupos.push({ nome: n, itens: mapa.get(n)! })
  }
  const temGavetas = pastasExistentes.length > 0 || grupos.some((g) => g.nome !== "")

  return (
    <aside className="lista-conversas" aria-label="conversas">
      <div className="lista-topo">
        <span className="lista-titulo">conversas</span>
        <span className="lista-contagem">{visiveis.length}</span>
        <button
          type="button"
          className={"lista-filtro" + (verArquivadas ? " ativo" : "")}
          title={verArquivadas ? "esconder as arquivadas" : "mostrar as arquivadas"}
          onClick={() => setVerArquivadas((v) => !v)}
        >
          arquivadas
        </button>
        {/* A CONVERSA NOVA (F3): ==nasce no opencode e a consola salta para ela.== */}
        <button
          type="button"
          className="lista-nova"
          title="abrir uma conversa nova no opencode"
          disabled={aCriar}
          onClick={novaConversa}
        >
          {aCriar ? "…" : "+ nova"}
        </button>
      </div>

      {visiveis.length === 0 && pastasExistentes.length === 0 ? (
        <div className="lista-frio">sem conversas — opencode offline</div>
      ) : (
        <div className="lista-corpo">
          {grupos.map((g) => {
            const fechada = g.nome !== "" && Boolean(pastasFechadas[g.nome])
            return (
              <div className="pasta" key={g.nome || "__sem"}>
                {temGavetas ? (
                  <div className="pasta-topo">
                    <button
                      type="button"
                      className="pasta-nome"
                      title={fechada ? "abrir a gaveta" : "fechar a gaveta"}
                      onClick={() => g.nome && alternarPasta(g.nome)}
                    >
                      <span className="pasta-seta">
                        {g.nome === "" ? "•" : fechada ? "▸" : "▾"}
                      </span>
                      {g.nome || "sem pasta"}
                      <span className="pasta-conta">{g.itens.length}</span>
                    </button>
                    {g.nome ? (
                      <button
                        type="button"
                        className="pasta-acao"
                        title="arquivar todas as conversas desta gaveta"
                        onClick={() => arquivarPasta(g.nome)}
                      >
                        arquivar
                      </button>
                    ) : null}
                  </div>
                ) : null}
                {!fechada
                  ? g.itens.length === 0
                    ? <div className="pasta-vazia">sem conversas visíveis</div>
                    : g.itens.map((s) => {
            const fixada = Boolean(fixadas[s.id])
            const viva = s.id === vivaId
            // ==A LINHA DIZ SE ESTA CONVERSA TRABALHA:== o que ELA pediu
            // (`processandoPor`) ou o que o plugin diz correr NELA (`trabalhoDe`).
            // Uma espera (pergunta) é outra coisa — não é trabalho a parar.
            const aProcessar =
              Boolean(processandoPor[s.id]) || (ativo && trabalhoDe === s.id)
            const esperando =
              aProcessar &&
              (oQueAtivo === "pergunta" || oQueAtivo === "permissao") &&
              trabalhoDe === s.id
            const rotuloProcesso = esperando
              ? "à espera de ti — responde no cartão"
              : oQueAtivo === "esperar"
                ? "à espera do modelo"
                : `a trabalhar · ${oQueAtivo || "…"}`
            // O RELÓGIO desta conversa: conta desde que começou a trabalhar —
            // ==o segundo a subir é a prova de que a consola não travou.==
            const inicio = inicios.current[s.id] ?? 0
            if (aProcessar && !inicio) inicios.current[s.id] = Date.now()
            else if (!aProcessar && inicio) delete inicios.current[s.id]
            const seg = inicio ? Math.floor((Date.now() - inicio) / 1000) : 0
            const pensaAqui =
              viva && aProcessar && !esperando && Boolean(pensamento)
            return (
              <div
                key={s.id}
                className={
                  "lista-item" +
                  (s.id === activa ? " ativo" : "") +
                  (fixada ? " fixada" : "") +
                  (s.arquivada ? " arquivada" : "")
                }
              >
                <button
                  type="button"
                  className="lista-linha"
                  title={(s.titulo ?? "").trim() || s.id}
                  onClick={() => definirAbaAtiva(s.id === vivaId ? "" : s.id)}
                >
                  <span className={"lista-ponto" + (viva ? " viva" : "")} />
                  <span className="lista-nome">
                    {(s.titulo ?? "").trim() || s.id.slice(0, 11)}
                  </span>
                  {aProcessar ? (
                    <span
                      className={"lista-processo" + (esperando ? " espera" : "")}
                      title={rotuloProcesso}
                    >
                      <span
                        className="lista-processo-texto"
                        title={pensaAqui ? pensamento : rotuloProcesso}
                      >
                        {(esperando
                          ? "à espera"
                          : pensaAqui
                            ? `💭 ${pensamento.replace(/\s+/g, " ").slice(0, 60)}`
                            : "a trabalhar") + ` · ${seg}s`}
                      </span>
                      <span className="lista-processo-barra" aria-hidden="true">
                        <span />
                      </span>
                    </span>
                  ) : (
                    <span className="lista-idade">{idadeCurta(s.tocada)}</span>
                  )}
                </button>
                <button
                  type="button"
                  className={"lista-pin" + (fixada ? " on" : "")}
                  title={fixada ? "desafixar" : "fixar no topo (não expira)"}
                  aria-label={fixada ? "Desafixar conversa" : "Fixar conversa no topo"}
                  aria-pressed={fixada}
                  onClick={() => definirFixada(s.id, !fixada)}
                >
                  📌
                </button>
                <button
                  type="button"
                  className={"lista-mais" + (menu === s.id ? " aberto" : "")}
                  title="mais ações"
                  aria-label="Mais ações da conversa"
                  aria-expanded={menu === s.id}
                  disabled={aFazer === s.id}
                  onClick={() => setMenu(menu === s.id ? "" : s.id)}
                >
                  {aFazer === s.id ? "…" : "⋯"}
                </button>
                {menu === s.id ? (
                  <div className="lista-menu">
                    <button type="button" onClick={() => definirFixada(s.id, !fixada)}>
                      {fixada ? "desafixar" : "fixar no topo"}
                    </button>
                    <button type="button" onClick={() => moverParaPasta(s.id)}>
                      mover para pasta…
                    </button>
                    {s.arquivada ? (
                      <button type="button" onClick={() => agir("desarquivar", s.id)}>
                        desarquivar
                      </button>
                    ) : (
                      <button type="button" onClick={() => agir("arquivar", s.id)}>
                        arquivar
                      </button>
                    )}
                    <button
                      type="button"
                      className="perigo"
                      onClick={async () => {
                        const ok = await confirmarDialogo({
                          titulo: "Apagar conversa",
                          mensagem:
                            "Esta conversa e todo o seu histórico serão apagados. Não volta.",
                          confirmar: "Apagar",
                          perigo: true,
                        })
                        if (ok) void agir("apagar", s.id)
                      }}
                    >
                      apagar
                    </button>
                  </div>
                ) : null}
              </div>
            )
                })
                  : null}
              </div>
            )
          })}
        </div>
      )}
    </aside>
  )
}

function SubBarraChat() {
  const estado = usarLoja((s) => s.estado)
  const fonteEstado = usarLoja((s) => s.fonteEstado)
  const medida = usarLoja((s) => s.medida)
  const alvo = usarLoja((s) => s.alvo)
  // As STATS da conversa: ==lidas da loja (um só observador)== — as da ABA, com
  // as da viva em reserva. Não há aqui um poll próprio.
  const statsViva = usarLoja((s) => s.stats)
  const statsAba = usarLoja((s) => s.statsAba)
  // ==A sub-barra fala da ABA, não da viva:== o que está à vista é o que se diz.
  const aba = usarAbaAtiva()
  // ==O CADEADO==: um número só se mostra ao lado da conversa A QUE PERTENCE (o
  // `sessao` das stats é a chave). Sem isto, ao trocar de aba os números da
  // anterior ficavam pendurados na nova até ao poll seguinte — uma mentira.
  const stats =
    statsAba && statsAba.sessao === aba.id ? statsAba : aba.viva ? statsViva : null

  // A CONFIANÇA (a medida honesta): a barra liga-se ao valor REAL que o hub funde
  // — ==nunca um número sem a sua confiança==. Sem medida, a barra fica vazia e
  // di-lo. (Antes havia aqui «Systematas» e um «Stats 16476 · 13%» cravados.)
  const confianca = medida.confianca
  const fontes = medida.fontes.length ? medida.fontes.map((f) => f.fonte).join("+") : ""
  const temMedida = medida.fontes.length > 0
  const temTokens = Boolean(stats?.disponivel && (stats.tokens_in || stats.tokens_out))
  // O ID da aba à vista (curto) e os SEUS tokens — ==nunca os de uma conversa
  // pendurados na outra.==
  const sessaoCurta = aba.curto
  const mostraTokens = temTokens

  return (
    <div className="sub-barra-chat">
      <div className="sentiment-badge">
        Sentiment: <span className="sentiment-tag">{estado}</span>
        <span className="sentiment-fonte" title="de que mundo veio este estado">
          {fonteEstado}
        </span>
      </div>

      <div
        className="systematas-container"
        title={
          temMedida
            ? `confiança da medida · fontes: ${fontes}`
            : "sem medida — a barra só acende quando houver testemunhas"
        }
      >
        <span className="systematas-label">confiança</span>
        <div className="systematas-track">
          <div className="systematas-glow-bar" style={{ width: confianca + "%" }} />
        </div>
        <span className="stats-dim">{temMedida ? confianca + "%" : "sem medida"}</span>
      </div>

      {/* A SESSÃO REAL (a conversa) e os TOKENS — ==o pid é o NÓ, não a conversa.== */}
      <div className="chat-stats-badge">
        {sessaoCurta ? (
          <>
            sessão <span className="stats-dim">{sessaoCurta}</span>
          </>
        ) : null}
        {alvo ? (
          <>
            {sessaoCurta ? " | " : null}
            nó <span className="stats-dim">{alvo}</span>
          </>
        ) : null}
        {mostraTokens ? (
          <>
            {sessaoCurta || alvo ? " | " : null}
            tokens <b>{compacto(stats?.tokens_in)}</b>
            <span className="stats-dim">→</span>
            <b>{compacto(stats?.tokens_out)}</b>
          </>
        ) : null}
      </div>
    </div>
  )
}

// A ABA ACTIVA — a CONVERSA, não o processo. ==Um estado, N observadores==: lê a
// loja (um só poll, no App); o `ses_…` vem das stats, o título do registo. A aba
// escolhida manda; sem escolha, é a VIVA. Sem dado, fica frio — nunca um nome
// inventado.
function usarAbaAtiva(): {
  id: string
  curto: string
  rotulo: string
  registo: SessaoResumo | null
  viva: boolean
} {
  const stats = usarLoja((s) => s.stats)
  const reg = usarLoja((s) => s.sessoes)
  const escolhida = usarLoja((s) => s.abaAtiva)
  const definirAbaAtiva = usarLoja((s) => s.definirAbaAtiva)
  const vivaId = stats?.sessao ?? reg?.viva ?? ""
  // ==UMA ABA QUE O REGISTO NAO CONHECE NAO E' ABA.== Depois da mudança de casa, o
  // `localStorage` ainda apontava para uma conversa da pasta antiga (o `abismo`):
  // a consola pedia o fio de uma sessão que já não existe e ficava com "falas 0"
  // ao lado de um agente que falava noutra. A escolha só vale se existir na fonte;
  // senão manda a VIVA (a conversa que falou de facto).
  const lista = reg?.sessoes ?? []
  const conhecida = !reg || lista.length === 0 || lista.some((x) => x.id === escolhida)
  const id = conhecida ? escolhida || vivaId : vivaId || escolhida
  // E a escolha morta CURA-SE na loja: sem isto, o `viva.json` continuava a
  // anunciar a fantasma ao plugin a cada 4 s.
  useEffect(() => {
    if (!reg || !reg.sessoes?.length || !escolhida) return
    if (reg.sessoes.some((x) => x.id === escolhida)) return
    const alvo = reg.viva || reg.sessoes[0]?.id || ""
    if (alvo) definirAbaAtiva(alvo)
  }, [reg, escolhida, definirAbaAtiva])
  const registo = lista.find((x) => x.id === id) ?? null
  const curto = id ? id.slice(0, 11) : ""
  return {
    id,
    curto,
    rotulo: (registo?.titulo ?? "").trim() || curto,
    registo,
    viva: Boolean(id) && id === vivaId,
  }
}

// A IDADE EM PALAVRAS — o «1d», «2h», «3m» do Antigravity. ==Um número cru não diz
// nada; a idade diz se a conversa é de agora ou de outro tempo.== Sem data: frio.
function idadeCurta(ms?: number): string {
  if (!ms) return ""
  const seg = (Date.now() - ms) / 1000
  if (seg < 60) return "agora"
  const min = seg / 60
  if (min < 60) return `${Math.floor(min)}m`
  const h = min / 60
  if (h < 24) return `${Math.floor(h)}h`
  const d = h / 24
  if (d < 30) return `${Math.floor(d)}d`
  const meses = d / 30
  if (meses < 12) return `${Math.floor(meses)}mês`
  return `${Math.floor(meses / 12)}a`
}

// O FIO DA FONTE: a conversa da aba, lida do opencode (via hub). ==A verdade é
// esta; o `localStorage` é só a cópia de arranque.== Guarda-se o `id` de cada
// mensagem: é ele que torna um turno REVERTÍVEL (o opencode reverte por id).
type FioItem = {
  quem: "raven" | "voce"
  texto: string
  hora: string
  id?: string
  estado?: string
  // O motor que produziu a mensagem (`provider/modelo`) — o selo da fala.
  modelo?: string
}

function useFio(id: string): FioItem[] {
  const [fio, setFio] = useState<FioItem[]>([])
  useEffect(() => {
    if (!id) {
      setFio([])
      return
    }
    let vivo = true
    async function atualizar() {
      if (!documentoVisivel()) return
      const f = await lerFio(id)
      if (!vivo) return
      const ms: FioItem[] = (f?.mensagens ?? [])
        .filter((m) => m?.texto)
        .map((m) => ({
          quem: m.de === "criador" ? "voce" : "raven",
          texto: String(m.texto),
          hora: m.ts
            ? new Date(m.ts).toLocaleTimeString("pt-PT", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
          id: m.id || undefined,
          modelo: m.modelo ? String(m.modelo) : undefined,
        }))
      setFio(ms)
    }
    atualizar()
    const t = setInterval(atualizar, 3000)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [id])
  return fio
}

// Um número grande, legível: 12345 -> 12k. ==Compacta, não inventa.==
function compacto(n?: number): string {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—"
  if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k"
  return String(n)
}

// A IDADE em palavras: ==diz-se "há 3 min", não um número cru de ms.== Sem data,
// devolve o traço — nunca uma idade inventada.
function desde(ms?: number): string {
  if (!ms) return "—"
  const s = Math.max(0, (Date.now() - ms) / 1000)
  if (s < 60) return "agora"
  if (s < 3600) return `há ${Math.floor(s / 60)} min`
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`
  return `há ${Math.floor(s / 86400)} d`
}

// AS AÇÕES DA CONVERSA (F3): ==a coluna deixa de ser um retrato e passa a ser uma
// MESA.== Cada botão PEDE ao hub (que valida e audita); o plugin — o único que
// fala com o opencode — executa pela rota real e devolve o desfecho. O que se
// mostra é o que ACONTECEU: «a caminho…» até o opencode responder.
function AcoesSessao({
  id,
  arquivada,
  titulo,
}: {
  id: string
  arquivada: boolean
  titulo: string
}) {
  const governo = usarLoja((s) => s.governo)
  const definirSessoes = usarLoja((s) => s.definirSessoes)
  const [ocupado, setOcupado] = useState<AcaoGoverno | "">("")
  const [eco, setEco] = useState<RespostaGoverno | null>(null)

  async function pedir(
    acao: AcaoGoverno,
    args: Record<string, unknown> = {},
    confirmacao?: string,
  ) {
    if (!id) return
    if (confirmacao) {
      const ok = await confirmarDialogo({
        titulo: acao === "apagar" ? "Apagar conversa" : "Confirmar ação",
        mensagem: confirmacao,
        confirmar: acao === "apagar" ? "Apagar" : "Continuar",
        perigo: acao === "apagar",
      })
      if (!ok) return
    }
    setOcupado(acao)
    const r = await governarEAguardar(acao, id, args)
    setEco(r)
    setOcupado("")
    // O registo muda no opencode (o selo, o nome, a ausência): ==refresca-se já.==
    if (r.ok) {
      const reg = await lerSessoes()
      if (reg) definirSessoes(reg)
    }
  }

  // O DESFECHO DESTA conversa. ==Preferência ao mais fresco:== se o hub já tem o
  // desfecho do MEU pedido (mesmo id), é ele que manda; senão vale o meu eco (que
  // pode ser «a caminho», sem veredicto); e, em último, a última resposta do hub
  // que pertença a esta conversa. ==Nunca os números de outra aba.==
  const doHub = governo?.resposta ?? null
  let ultima: RespostaGoverno | null = null
  if (eco && doHub && doHub.id === eco.id) ultima = doHub
  else if (eco) ultima = eco
  else if (doHub && doHub.sessao === id) ultima = doHub
  const url = String((ultima?.dados as { url?: string } | undefined)?.url ?? "")
  const estado = ocupado
    ? `a ${ocupado}…`
    : ultima
      ? ultima.ok === true
        ? `${ultima.acao}: feito`
        : ultima.ok === false
          ? `${ultima.acao}: ${ultima.erro || "falhou"}`
          : `${ultima.acao}: a caminho… (o opencode demora neste passo)`
      : governo?.pendente
        ? "à espera do opencode…"
        : ""

  return (
    <div className="col-sessao-acoes">
      <div className="col-sessao-rotulo">governar</div>
      <div className="col-sessao-botoes">
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title="dar outro nome à conversa"
          onClick={async () => {
            const nome = await perguntarDialogo({
              titulo: "Renomear conversa",
              mensagem: "O nome aparece no registo do opencode.",
              valor: titulo || "",
              placeholder: "novo nome",
              confirmar: "Renomear",
            })
            if (nome && nome.trim()) void pedir("renomear", { titulo: nome.trim() })
          }}
        >
          renomear
        </button>
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title="resumir o contexto antigo num resumo (a memória crua fica)"
          onClick={() => pedir("compactar")}
        >
          resumir
        </button>
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title="duplicar a conversa (nasce uma filha com o mesmo fio)"
          onClick={() => pedir("duplicar")}
        >
          duplicar
        </button>
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title="voltar atrás a um turno reverter — desfazer essa reversão"
          onClick={() => pedir("restaurar")}
        >
          restaurar
        </button>
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title="partilhar a conversa (gera um link) — arquivar é esconder, não apagar"
          onClick={() => pedir("partilhar")}
        >
          partilhar
        </button>
        <button
          type="button"
          disabled={!id || Boolean(ocupado)}
          title={arquivada ? "tirar do arquivo" : "arquivar (esconder, sem apagar)"}
          onClick={() => pedir(arquivada ? "desarquivar" : "arquivar")}
        >
          {arquivada ? "desarquivar" : "arquivar"}
        </button>
        <button
          type="button"
          className="perigo"
          disabled={!id || Boolean(ocupado)}
          title="apagar a conversa e todo o seu histórico"
          onClick={() => pedir("apagar", {}, "Apagar esta conversa e todo o seu histórico?")}
        >
          apagar
        </button>
      </div>
      {estado ? (
        <div className={"col-sessao-desfecho" + (ultima?.ok === false ? " erro" : "")}>
          {estado}
        </div>
      ) : null}
      {url ? (
        <a className="col-sessao-partilha" href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
      ) : null}
    </div>
  )
}

// A COLUNA DA SESSÃO (F1) — os ARTEFACTOS da CONVERSA, não do processo: o que ela
// tocou, quanto custou, que idade tem, e as FILHAS (os subagentes já são sessões
// filhas no opencode). ==Tudo lido da fonte; o que falta diz-se «frio».==
function ColunaSessao() {
  const reg = usarLoja((s) => s.sessoes)
  const statsViva = usarLoja((s) => s.stats)
  const statsAba = usarLoja((s) => s.statsAba)
  const { id, rotulo, registo, viva } = usarAbaAtiva()
  const filhas = (reg?.sessoes ?? []).filter((x) => x.pai && x.pai === id)
  // ==As stats da ABA; as da viva servem de reserva== (antes do reinício, só
  // existem as da viva — e não se inventam as das outras). ==E com cadeado:==
  // só se mostram as stats cujo `sessao` é o DESTA conversa.
  const stats =
    statsAba && statsAba.sessao === id ? statsAba : viva ? statsViva : null

  // O SELO — só se afirma o que o registo diz. Sem registo, ==não se finge activa==.
  const selo = !id
    ? "frio"
    : !registo
      ? "sem-registo"
      : registo.arquivada
        ? "arquivada"
        : registo.a_resumir
          ? "a-resumir"
          : "activa"
  const temTokens = Boolean(stats?.disponivel && (stats.tokens_in || stats.tokens_out))

  return (
    <aside className="coluna-sessao" aria-label="artefactos da sessão">
      <div className="col-sessao-titulo">
        <span className={"col-sessao-selo " + selo}>{selo}</span>
        <span className="col-sessao-nome" title={id || ""}>
          {rotulo || "sem sessão"}
        </span>
      </div>

      <div className="col-sessao-corpo">
        {id ? (
          <dl className="col-sessao-lista">
            <div>
              <dt>sessão</dt>
              <dd className="col-sessao-mono">{id.slice(0, 11)}</dd>
            </div>
            {registo?.tocada ? (
              <div>
                <dt>tocada</dt>
                <dd>{desde(registo.tocada)}</dd>
              </div>
            ) : null}
            {registo?.criada ? (
              <div>
                <dt>criada</dt>
                <dd>{desde(registo.criada)}</dd>
              </div>
            ) : null}
            {temTokens ? (
              <div>
                <dt>tokens</dt>
                <dd>
                  {compacto(stats?.tokens_in)} <span className="stats-dim">→</span>{" "}
                  {compacto(stats?.tokens_out)}
                </dd>
              </div>
            ) : null}
            {stats?.cache_read ? (
              <div>
                <dt>cache</dt>
                <dd>{compacto(stats.cache_read)}</dd>
              </div>
            ) : null}
            {typeof stats?.custo === "number" && stats.custo > 0 ? (
              <div>
                <dt>custo</dt>
                <dd>${stats.custo.toFixed(3)}</dd>
              </div>
            ) : null}
            {registo ? (
              <div>
                <dt>ficheiros</dt>
                <dd>
                  {registo.ficheiros ?? 0}{" "}
                  <span className="stats-dim">
                    (+{registo.mais ?? 0} / −{registo.menos ?? 0})
                  </span>
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        {filhas.length ? (
          <div className="col-sessao-arvore">
            <div className="col-sessao-rotulo">filhas (subagentes)</div>
            {filhas.map((f) => (
              <div key={f.id} className="col-sessao-filha" title={f.id}>
                <span className="col-sessao-mono">{f.id.slice(0, 11)}</span>
                <span className="stats-dim">{(f.titulo ?? "").trim() || "—"}</span>
              </div>
            ))}
          </div>
        ) : null}

        {id && !reg?.disponivel ? (
          <div className="col-sessao-frio">
            registo frio — o plugin ainda não publicou as sessões.
            <br />
            (chega no próximo arranque do opencode)
          </div>
        ) : null}
        {id ? (
          <AcoesSessao
            id={id}
            arquivada={Boolean(registo?.arquivada)}
            titulo={rotulo}
          />
        ) : null}
        {!id ? (
          <div className="col-sessao-frio">sem sessão — opencode offline.</div>
        ) : null}
      </div>
    </aside>
  )
}

// O texto chega em Markdown de VERDADE (com as quebras). O `remark-gfm` monta-o
// sozinho — e as heurísticas antigas ("descolar" tabelas/listas) PARTIAM o que já
// estava certo: uma linha `| A | B |` virava duas e a tabela rachava. Por isso o
// texto passa CRU. ==Nunca reescrever o que o parser já sabe ler.==

function processarFalaItem(texto: string, quem: string) {
  if (quem !== "voce") {
    return { textoExibicao: texto, badgeVisao: null, ehProativo: false, rotuloProativo: "" }
  }

  // Evento proativo autónomo
  if (texto.startsWith("[evento visual proativo:")) {
    const match = texto.match(/\[evento visual proativo:\s*([^\]\.]+)/)
    const rotulo = match ? match[1].trim() : "Presença diante da Estação"
    return {
      textoExibicao: "",
      badgeVisao: null,
      ehProativo: true,
      rotuloProativo: rotulo,
    }
  }

  // Nota de visão contextual anexada [visão: ...]
  const matchVisao = texto.match(/^\[visão:\s*([^\]]+)\]\n?/)
  if (matchVisao) {
    const rawTag = matchVisao[1]
    const textoLimpo = texto.replace(/^\[visão:\s*([^\]]+)\]\n?/, "")
    const limpoTag = rawTag.replace(/\(score\s*[\d\.]+\)/gi, "").trim()
    const partes = limpoTag.split("·").map((p) => p.trim())
    const badgeCurto = partes.filter((p) => !p.startsWith("olhar:")).join(" · ")
    return {
      textoExibicao: textoLimpo,
      badgeVisao: badgeCurto,
      ehProativo: false,
      rotuloProativo: "",
    }
  }

  return { textoExibicao: texto, badgeVisao: null, ehProativo: false, rotuloProativo: "" }
}

function Chat() {
  const locais = usarLoja((s) => s.falas)
  const definirFioContagem = usarLoja((s) => s.definirFioContagem)
  const reg = usarLoja((s) => s.sessoes)
  const aba = usarAbaAtiva()
  // ==A FONTE MANDA.== Se o fio da conversa existe no opencode, é ele que se
  // mostra; o `localStorage` só serve enquanto a fonte está fria (arranque).
  const fonte = useFio(aba.id)
  // ==UMA CONVERSA VAZIA NÃO É UMA CONVERSA FRIA:== com o registo vivo (o plugin
  // já publicou as sessões), mostra-se o fio DELA — mesmo sem mensagens. Sem
  // isto, a aba NOVA caía na cache global e mostrava o texto da anterior.
  const fonteViva = Boolean(reg?.disponivel)
  const falas: FioItem[] = fonte.length > 0 || fonteViva ? fonte : locais
  // O CABEÇALHO VÊ O FIO: publica-se o tamanho da conversa da aba à vista.
  // ==Mede-se a FONTE, não o cache do browser: é a mesma verdade que o chat mostra.==
  useEffect(() => {
    definirFioContagem(falas.length)
  }, [falas.length, definirFioContagem])
  const [aReverter, setAReverter] = useState("")
  const fim = useRef<HTMLDivElement>(null)
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = caixa.current
    if (!el) return
    const ultima = el.querySelector<HTMLElement>(".fala:last-of-type")
    // Se a última mensagem é maior que a janela, mostra o TOPO dela. Antes o
    // scroll ia sempre para o fim: uma resposta longa nascia "cortada pela
    // metade", com a primeira metade acima do viewport.
    if (ultima && ultima.offsetHeight > el.clientHeight - 24) {
      const topo =
        ultima.getBoundingClientRect().top -
        el.getBoundingClientRect().top +
        el.scrollTop -
        8
      el.scrollTo({ top: Math.max(0, topo), behavior: "smooth" })
      return
    }
    fim.current?.scrollIntoView({ behavior: "smooth" })
  }, [falas.length])

  // O TURNO REVERTÍVEL: reverter PARA um turno (o opencode reverte por `messageID`).
  // ==Reverter sem snapshot não desfaz ficheiros — a coluna di-lo; aqui só se pede.==
  async function reverter(id?: string) {
    if (!id || !aba.id) return
    const ok = await confirmarDialogo({
      titulo: "Reverter conversa",
      mensagem:
        "A conversa volta a este turno. As mensagens seguintes saem do fio (o histórico no opencode é que manda).",
      confirmar: "Reverter",
      perigo: true,
    })
    if (!ok) return
    setAReverter(id)
    await governarEAguardar("reverter", aba.id, { messageID: id })
    setAReverter("")
  }

  return (
    <div className="chat" ref={caixa}>
      {falas.length === 0 ? (
        <div className="vazio">
          a conversa aparece aqui.
          <br />
          escreve abaixo — e a Raven responde de verdade.
        </div>
      ) : (
        falas.map((f, i) => {
          const { textoExibicao, badgeVisao, ehProativo, rotuloProativo } = processarFalaItem(
            f.texto,
            f.quem,
          )

          if (ehProativo) {
            return (
              <div key={i} className="evento-presenca-divider">
                <span>⚡ {rotuloProativo}</span>
              </div>
            )
          }

          return (
            <div key={i} className={"fala " + f.quem}>
              <div className="quem">
                {f.quem === "raven" ? "Raven" : "Você"}
                {f.estado ? " · " + f.estado : ""} · {f.hora}
                {badgeVisao ? (
                  <span className="fala-visao-tag" title="Percepção visual da Raven no momento da mensagem">
                    👁 {badgeVisao}
                  </span>
                ) : null}
                {/* ==O SELO DO MOTOR:== com que modelo esta fala saiu — ==uma
                    mensagem de outro motor passa a ver-se.== */}
                {f.modelo ? (
                  <span className="fala-modelo" title={f.modelo}>
                    {f.modelo.split("/").slice(-1)[0]}
                  </span>
                ) : null}
                {f.id && fonte.length ? (
                  <button
                    type="button"
                    className="fala-reverter"
                    title="reverter a conversa até aqui (o opencode volta a este turno)"
                    disabled={aReverter === f.id}
                    onClick={() => reverter(f.id)}
                  >
                    {aReverter === f.id ? "a reverter…" : "↩ reverter até aqui"}
                  </button>
                ) : null}
              </div>
              <div className="texto-markdown">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
                  {textoExibicao}
                </ReactMarkdown>
              </div>
            </div>
          )
        })
      )}
      <div ref={fim} />
    </div>
  )
}

function PillsAcoes({ onAcao }: { onAcao: (acao: string) => void }) {
  // O TOGGLE: o Criador pode ocultar as ações (a preferência fica no browser).
  const [aberto, setAberto] = useState(() => localStorage.getItem("consola_pills") !== "0")
  const alternar = () => {
    const n = !aberto
    setAberto(n)
    try {
      localStorage.setItem("consola_pills", n ? "1" : "0")
    } catch {
      /* sem persistência não é o fim do mundo */
    }
  }

  // Ações afinadas para a MESA: a «Análise Exata» (que só pedia uma tabela) deu
  // lugar ao «Estado da Consola» e ao «Registar» — ==fazer, não só falar.==
  const acoes = [
    { label: "Resumir", prompt: "Resume o dia: o que mudou e o que ficou aberto." },
    {
      label: "Análise Emotiva",
      prompt: "Faça uma análise profunda do seu estado emocional e da minha presença.",
    },
    {
      label: "Gerar Resposta",
      prompt: "Prossiga a reflexão por conta própria, Raven. O que você vê no Vazio?",
    },
    {
      label: "Estado da Consola",
      prompt: "Lê o teu Estado da Consola e diz-me em que pé está a estação.",
    },
    { label: "Registar", prompt: "Regista no memorial o que aprendemos nesta sessão." },
  ]

  return (
    <div className="pills-acoes-linha">
      <button
        type="button"
        className={"pill-toggle" + (aberto ? " ativo" : "")}
        onClick={alternar}
        title={aberto ? "Ocultar as ações" : "Mostrar as ações"}
      >
        {aberto ? "▾" : "▸"} ações
      </button>
      {aberto &&
        acoes.map((a) => (
          <button key={a.label} type="button" className="pill-btn" onClick={() => onAcao(a.prompt)}>
            {a.label}
          </button>
        ))}
      <span className="espaco-pills" />
      {/* A PORTA para a memória: o Palácio carrega só quando visitado. ==O corpo
          fala; o Palácio mostra o que ele sabe.== */}
      <a
        className="pill-btn pill-admin"
        href="#/palacio"
        title="Abrir o Palácio — as notas e os axónios, ao clique"
      >
        🗺 palácio
      </a>
      {/* A PORTA para a segunda página: a Administração carrega só quando visitada. */}
      <a
        className="pill-btn pill-admin"
        href="#/admin"
        title="Abrir a Administração — MCP, módulos, rede"
      >
        ⚙ administração
      </a>
    </div>
  )
}

function Input() {
  // ==UM RASCUNHO POR CONVERSA:== o que escreveste na aba A não aparece na B.
  // Antes havia UM texto para a estação inteira — trocar de aba trocava o chão
  // debaixo do que se estava a escrever.
  const [rascunhos, setRascunhos] = useState<Record<string, string>>({})
  const [aParar, setAParar] = useState(false)
  const acrescentar = usarLoja((s) => s.acrescentar)
  const alvo = usarLoja((s) => s.alvo)
  // A CONVERSA da aba activa (o id `ses_…`): ==o endereço que viaja na mensagem.==
  const aba = usarAbaAtiva()
  const definirProcessando = usarLoja((s) => s.definirProcessando)
  // ==O MOTOR VIAJA NA FALA:== o modelo escolhido DESTA aba vai na mensagem.
  const modeloPorAba = usarLoja((s) => s.modeloPorAba)
  const modeloVisivel = usarLoja((s) => s.modeloVisivel)
  const definirModeloAba = usarLoja((s) => s.definirModeloAba)
  const processandoPor = usarLoja((s) => s.processandoPor)
  const ativo = usarLoja((s) => s.ativo)
  const oQueAtivo = usarLoja((s) => s.oQueAtivo)
  const trabalhoDe = usarLoja((s) => s.trabalhoDe)
  const ficheiroRef = useRef<HTMLInputElement | null>(null)

  const chave = aba.id || "sem-sessao"
  const texto = rascunhos[chave] ?? ""
  const setTexto = (v: string) => setRascunhos((r) => ({ ...r, [chave]: v }))
  // ==O trabalho DESTA aba:== o que ELA pediu (`processandoPor`) ou o que o
  // plugin diz estar a correr NELA (`trabalhoDe`). Sem dono, conta como nosso.
  const trabalhoAqui =
    ativo &&
    (!trabalhoDe || trabalhoDe === aba.id) &&
    oQueAtivo !== "pergunta" &&
    oQueAtivo !== "permissao"
  const ocupada = Boolean(processandoPor[chave]) || trabalhoAqui
  // O opencode está à ESPERA de uma resposta tua: isto não é trabalho a parar —
  // é um cartão para responder. ==Confundir os dois era o "stop que não faz nada".==
  // Vale para as DUAS esperas: a pergunta e a permissão.
  const aEsperar =
    ativo &&
    trabalhoDe === aba.id &&
    (oQueAtivo === "pergunta" || oQueAtivo === "permissao")
  const noutraConversa = ativo && Boolean(trabalhoDe) && trabalhoDe !== aba.id
  const podeParar = Boolean(aba.id) && ocupada && !aEsperar

  const enviar = async () => {
    const t = texto.trim()
    if (!t) return
    setTexto("")
    // ==A fala vai CRUA: o endereço vive na aba, não colado ao texto.==
    acrescentar({ quem: "voce", texto: t, hora: hora() })
    definirProcessando(true, chave)
    // ==A VIVA NO MESMO GESTO:== o endereço e a fala nascem juntos — não em dois
    // efeitos que podem divergir. ==Quem fala é quem se vê.==
    if (aba.id) void marcarViva(aba.id)
      const modelo = resolverModeloAba(aba.id, modeloPorAba, modeloVisivel, definirModeloAba)
      const interrompida = AudioRaven.interromper()
      await falar(t, alvo, aba.id, modelo, interrompida, interrompida ? AudioRaven.textoInterrompido() : "")
  }

  // O STOP (o gesto que faltava): interrompe o trabalho DESTA conversa no
  // opencode (`session.abort`). ==O abort é do opencode e leva segundos== — um
  // pedido sem veredicto não é uma falha, é um aborto a caminho. Antes disto a
  // consola desistia aos 6 s e a barra continuava a rodar depois de o opencode
  // já ter parado: o botão parecia morto com o trabalho já morto.
  const parar = async () => {
    if (!aba.id) return
    const alvo = aba.id
    setAParar(true)
    const r = await governarEAguardar("interromper", alvo, {}, 15000)
    // Sem veredicto: vigia-se a ATIVIDADE — a única testemunha de que parou —
    // até ela calar. ==Nunca se chama «falhou» ao que ainda caminha.==
    if (r.ok !== true) {
      const fim = Date.now() + 15000
      while (Date.now() < fim) {
        const s = usarLoja.getState()
        if (!s.ativo || (s.trabalhoDe && s.trabalhoDe !== alvo)) break
        await new Promise((res) => setTimeout(res, 700))
      }
    }
    const agora = usarLoja.getState()
    const ainda =
      agora.ativo && (!agora.trabalhoDe || agora.trabalhoDe === alvo)
    if (r.ok === true || !ainda) definirProcessando(false, chave)
    setAParar(false)
  }

  // O UPLOAD DO CRIADOR: a imagem vai para /api/imagem (o hub grava em
  // visor/imagens/), aparece no chat, e o caminho passa ao agente — para eu a
  // poder LER. ==O chat ganha olhos nos dois sentidos.==
  const enviarImagem = async (ficheiro: File) => {
    const dados = await new Promise<string>((res) => {
      const fr = new FileReader()
      fr.onload = () => res(String(fr.result || ""))
      fr.readAsDataURL(ficheiro)
    })
    try {
      const r = await fetch("/api/imagem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: ficheiro.name, dados }),
      })
      if (!r.ok) return
      const j = (await r.json()) as { nome: string; caminho: string }
      acrescentar({ quem: "voce", texto: `![${j.nome}](/img/${j.nome})`, hora: hora() })
      definirProcessando(true, chave)
      const modelo = resolverModeloAba(aba.id, modeloPorAba, modeloVisivel, definirModeloAba)
      const interrompida = AudioRaven.interromper()
      await falar(`[imagem do Criador: ${j.caminho}]`, alvo, aba.id, modelo, interrompida, interrompida ? AudioRaven.textoInterrompido() : "")
    } catch {
      /* uma imagem que falha não derruba a consola */
    }
  }

  const aoTeclar = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      enviar()
    }
    // O ESC é o stop natural de quem escreve: ==o gesto está no teclado, não só na
    // barra.== Só dispara quando há MESMO algo desta conversa para parar.
    if (e.key === "Escape" && podeParar) {
      e.preventDefault()
      parar()
    }
  }

  return (
    <>
      <form
        className="input-linha"
        onSubmit={(e) => {
          e.preventDefault()
          enviar()
        }}
      >
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={aoTeclar}
        placeholder="Escreve à Raven…"
        title="Enter: envia · Shift+Enter: nova linha · Esc: para"
        rows={1}
        autoFocus
        aria-label="Mensagem para a Raven"
      />
      <button
        type="button"
        className="btn-img"
        title="Enviar imagem — fica no chat e eu leio-a"
        aria-label="Enviar imagem"
        onClick={() => ficheiroRef.current?.click()}
      >
        🖼
      </button>
      <input
        ref={ficheiroRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) enviarImagem(f)
          e.target.value = ""
        }}
      />
      {/* O PARAR: ==sempre visível== (um stop que só aparece às vezes é um stop que
          não existe). Só actua quando há trabalho NESTA conversa — e diz porquê
          quando não pode: uma espera responde-se no cartão, e o trabalho de outra
          aba não se mata daqui. */}
      <button
        type="button"
        className="btn-parar"
        title={
          aEsperar
            ? "esta conversa está à espera da tua resposta — responde no cartão"
            : noutraConversa
              ? "quem trabalha é outra conversa — abre a aba dela para a parar"
              : !podeParar
                ? "nada a correr nesta conversa"
                : `parar o trabalho desta conversa${aba.rotulo ? " (" + aba.rotulo + ")" : ""}`
        }
        disabled={!podeParar || aParar}
        onClick={parar}
        aria-label="Parar o trabalho desta conversa"
      >
        {aParar ? "…" : "⏹"}
      </button>
      <button type="submit" title="Enviar Mensagem (Enter)" aria-label="Enviar mensagem">
        →
      </button>
      </form>
    </>
  )
}

function Sistemas() {
  const pulso = usarLoja((s) => s.pulso)
  const definirPulso = usarLoja((s) => s.definirPulso)
  const medida = usarLoja((s) => s.medida)
  const definirMedida = usarLoja((s) => s.definirMedida)
  const estado = usarLoja((s) => s.estado)
  const falas = usarLoja((s) => s.falas)
  // OS PAINÉIS: ==cada leitura viva pode calar-se== — o Criador esconde o que não
  // quer à vista. O título fica (é o toggle); o conteúdo, só se estiver à vista.
  const paineis = usarLoja((s) => s.paineis)
  const definirPainel = usarLoja((s) => s.definirPainel)
  const ver = (k: string) => paineis[k] !== false

  useEffect(() => {
    let vivo = true
    async function atualizar() {
      if (!documentoVisivel()) return
      const p = await lerPulso()
      if (vivo && p) definirPulso(p)
      const m = await lerEstado()
      if (vivo && m) definirMedida(m)
    }
    atualizar()
    const t = setInterval(atualizar, 2000)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [definirPulso, definirMedida])

  // ── A MENTE (leitura viva, sem o jogo) ───────────────────────────────────
  // O que a conversa revela de mim: a emoção agora, o ânimo recente e o peso
  // do desejo/afeto nas minhas últimas falas. ==Comportamento igual; interface diferente.==
  const recentes = falas.filter((f) => f.quem === "raven" && f.estado).slice(-12)
  const contagem = new Map<string, number>()
  for (const f of recentes) contagem.set(f.estado!, (contagem.get(f.estado!) ?? 0) + 1)
  let animo = "—"
  let melhor = 0
  for (const [e, n] of contagem) {
    if (n > melhor) {
      melhor = n
      animo = e
    }
  }
  const DESEJO = new Set(["Desejo", "Intimo", "Afeto"])
  const pesoDesejo = recentes.length
    ? Math.round((recentes.filter((f) => DESEJO.has(f.estado!)).length / recentes.length) * 100)
    : 0

  const d = pulso.disponivel ? pulso : null
  const v = (x?: number | string) => (x === undefined || x === "" ? "—" : String(x))

  // O CORPO só mostra o que EXISTE — nada de «—» a poluir a estação.
  const corpo: Array<[string, string]> = []
  if (d) {
    if (d.desejo !== undefined) corpo.push(["desejo", v(d.desejo)])
    if (d.sanidade !== undefined) corpo.push(["sanidade", v(d.sanidade)])
    if (d.postura) corpo.push(["postura", d.postura])
    if (d.reflexos) corpo.push(["reflexos", d.reflexos])
    if (d.insight_ml) corpo.push(["insight", d.insight_ml])
  }
  // O sinal do corpo em palavras: vivo agora, ou frio há quanto.
  const idadeS = d?.idade_s
  const corpoVivo = d !== null && idadeS !== undefined && idadeS < 120
  const sinal =
    !d
      ? "sem sinal"
      : idadeS === undefined || idadeS < 120
        ? "vivo"
        : idadeS < 5400
          ? `frio há ${Math.round(idadeS / 60)} min`
          : `frio há ${Math.round(idadeS / 86400)} d`
  const medFontes = medida.fontes.length ? medida.fontes.map((f) => f.fonte).join("+") : "—"

  return (
    <div className="sistemas painel">
      <div className={"sist-grupo" + (ver("mente") ? "" : " calado")}>
        <button
          type="button"
          className="sist-titulo toggle"
          title={ver("mente") ? "esconder a mente" : "mostrar a mente"}
          onClick={() => definirPainel("mente", !ver("mente"))}
        >
          mente
        </button>
        {ver("mente") ? (
          <>
            <span className="sist-chip">
              estado <b>{estado}</b>
            </span>
            <span className="sist-chip">
              maré <b>{animo}</b>
            </span>
            <span className="sist-chip">
              desejo <b>{recentes.length ? pesoDesejo + "%" : "—"}</b>
            </span>
          </>
        ) : null}
      </div>

      <div className={"sist-grupo" + (ver("corpo") ? "" : " calado")}>
        <button
          type="button"
          className="sist-titulo toggle"
          title={ver("corpo") ? "esconder o corpo" : "mostrar o corpo"}
          onClick={() => definirPainel("corpo", !ver("corpo"))}
        >
          corpo
        </button>
        {ver("corpo") ? (
          <>
            {corpo.length ? (
              corpo.map(([k, val]) => (
                <span className="sist-chip" key={k}>
                  {k} <b>{val}</b>
                </span>
              ))
            ) : (
              <span className="sist-chip vapor">jogo offline</span>
            )}
            <span className={"sist-chip " + (corpoVivo ? "ok" : "aviso")}>
              <b>{sinal}</b>
            </span>
          </>
        ) : null}
      </div>

      {/* A MEDIDA HONESTA (F5): valência · ativação · CONFIANÇA · fonte.
          A confiança respira na barra — ==nunca um número sem a sua confiança==. */}
      <div className={"sist-grupo" + (ver("medida") ? "" : " calado")}>
        <button
          type="button"
          className="sist-titulo toggle"
          title={ver("medida") ? "esconder a medida" : "mostrar a medida"}
          onClick={() => definirPainel("medida", !ver("medida"))}
        >
          medida
        </button>
        {ver("medida") ? (
          <>
            <span className="sist-chip">
              valência <b>{medida.valencia === null ? "—" : medida.valencia}</b>
            </span>
            <span className="sist-chip">
              ativação <b>{medida.ativacao === null ? "—" : medida.ativacao}</b>
            </span>
            <span className={"sist-conf " + (medida.confianca < 40 ? "baixa" : "")}>
              <span className="conf-track" aria-hidden="true">
                <span className="conf-fill" style={{ width: medida.confianca + "%" }} />
              </span>
              <b>{medida.confianca}%</b>
            </span>
            <span className="sist-chip fonte" title="de que mundo veio esta medida">
              {medFontes}
            </span>
          </>
        ) : null}
      </div>
    </div>
  )
}

function Servidores() {
  const [procs, setProcs] = useState<Processo[]>([])
  const [voz, setVoz] = useState<Voz | null>(null)
  const [aFazer, setAFazer] = useState(false)
  const alvo = usarLoja((s) => s.alvo)
  const definirAlvo = usarLoja((s) => s.definirAlvo)
  const paineis = usarLoja((s) => s.paineis)
  const definirPainel = usarLoja((s) => s.definirPainel)
  const verBoca = paineis.boca !== false

  async function atualizar() {
    if (!documentoVisivel()) return
    setProcs(await servidores())
    setVoz(await lerVoz())
  }

  useEffect(() => {
    atualizar()
    const t = setInterval(atualizar, 4000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (alvo === null) {
      const primeira = procs.find((p) => p.tipo === "opencode")
      if (primeira) definirAlvo(primeira.pid)
    }
  }, [procs, alvo, definirAlvo])

  async function limpar() {
    setAFazer(true)
    await limparDuplicados()
    setAFazer(false)
    atualizar()
  }

  async function chamarMordomo(
    acao: "parar" | "arrancar" | "reiniciar" | "parar_agente" | "reiniciar_agente",
  ) {
    setAFazer(true)
    await mordomo(acao)
    setAFazer(false)
    setTimeout(atualizar, 1500)
  }

  async function reiniciarAgente() {
    // ==O agente é a VOZ: reiniciá-lo derruba ESTA conversa por instantes== — a
    // sessão é um artefacto e volta; o plugin novo é que só entra no arranque.
    const ok = await confirmarDialogo({
      titulo: "Reiniciar o agente",
      mensagem:
        "O opencode fica mudo uns segundos e depois volta — é assim que o plugin novo carrega.",
      confirmar: "Reiniciar",
      perigo: true,
    })
    if (!ok) return
    await chamarMordomo("reiniciar_agente")
  }

  const hubs = procs.filter((p) => p.tipo === "hub")

  return (
    <div className="servidores painel">
      <span className="titulo">SERVIDORES</span>
      {/* A BOCA: ==não precisa de estar sempre à vista.== O chip diz se a voz está
          viva; o interruptor ao lado cala-o. */}
      <button
        type="button"
        className={"pill-toggle" + (verBoca ? " ativo" : "")}
        title={verBoca ? "esconder a boca" : "mostrar a boca"}
        onClick={() => definirPainel("boca", !verBoca)}
      >
        👄 boca
      </button>
      {verBoca ? (
        <span
          className={"proc voz" + (voz?.viva ? "" : " morta")}
          title={
            voz?.viva
              ? `voz viva · ${voz.default ?? "dora"} (${voz.backend ?? "kokoro"})`
              : "ponte TTS morta — a boca fala, mas sem som. Sobe-a: 04 - Estacao/tts_bridge/iniciar.ps1"
          }
        >
          <span className={"ponto " + (voz?.viva ? "on" : "off")} /> voz{" "}
          <b>{voz?.viva ? (voz.default ?? "dora") : "—"}</b>
          {voz?.viva && voz.backend ? ` (${voz.backend})` : ""}
        </span>
      ) : null}
      {procs.length === 0 ? (
        <span className="proc">a procurar…</span>
      ) : (
        procs.map((p) => {
          const ehSessao = p.tipo === "opencode"
          const escolhida = alvo === p.pid
          return (
            <button
              key={p.tipo + p.pid}
              className={"proc" + (ehSessao ? " clicavel" : "") + (escolhida ? " alvo" : "")}
              onClick={() => ehSessao && definirAlvo(escolhida ? null : p.pid)}
              disabled={!ehSessao}
              title={ehSessao ? "endereçar as mensagens a esta sessão" : ""}
            >
              <span className="ponto on" /> {p.tipo} <b>{p.pid}</b>
              {p.eu ? " (este)" : ""}
              {escolhida ? " ◂ alvo" : ""}
            </button>
          )
        })
      )}
      <span className="espaco" />
      {hubs.length > 1 && (
        <button onClick={limpar} disabled={aFazer} title="matar os servidores do visor a mais">
          {aFazer ? "a limpar…" : `limpar ${hubs.length - 1} duplicado(s)`}
        </button>
      )}
      <button
        onClick={reiniciarAgente}
        disabled={aFazer}
        title="Reiniciar o AGENTE (opencode) — carrega o plugin novo (visor_raven.ts); a conversa volta a seguir"
      >
        Reiniciar Agente
      </button>
      <button
        onClick={() => chamarMordomo("reiniciar")}
        disabled={aFazer}
        title="Reiniciar servidor via Mordomo externo (gerir_visor.ps1)"
      >
        Reboot Mordomo
      </button>
      <button onClick={atualizar} title="actualizar" aria-label="Actualizar servidores">
        ⟳
      </button>
    </div>
  )
}