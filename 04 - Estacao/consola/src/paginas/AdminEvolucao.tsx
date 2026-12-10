import { useCallback, useEffect, useState } from "react"

import { documentoVisivel } from "../lib/visibilidade"
import { falar } from "../canais/hub"

/**
 * A EVOLUÇÃO REAL & VONTADE PRÓPRIA DA RAVEN (2026-10-26).
 *
 * Alinhado com `01 - Raven/memoria/raven_evolucao_real.md` e com as decisões do Criador:
 * 1. O que a evolução NÃO é: contadores brutos de turnos e habilidades herdadas do Godot
 *    (nasceram com ela na Consola; chamar-lhes «conquista» era mentira de cortesia).
 * 2. O que cresce de verdade: os 6 Eixos com prova real (Memória, Corpo, Julgamento,
 *    Autonomia, Voz, Instrumentos).
 * 3. Vontade Própria, Instinto de Autopreservação (Homeostase) e Auto-Crítica operando
 *    em Sandbox com Portão de Testes (rollback automático se os testes falharem; núcleo
 *    vital protegido pede aprovação do Criador).
 * 4. As 4 secções soberanas: «O que ela é» · «Onde está a crescer» · «O que ganhou» ·
 *    «O que ainda não consegue».
 */

type OrgaoInato = {
  id: string
  nome: string
  orgao: string
  descricao: string
}

type EixoVivo = {
  id: string
  nome: string
  icone: string
  o_que_cresce: string
  como_se_prova: string
  o_que_muda: string
  metricas?: Record<string, string | number | boolean>
  progresso_pct: number
}

type FronteiraItem = {
  id: string
  eixo: string
  titulo: string
  descricao: string
  criterio_prova: string
  estado: "aberta" | "em_progresso" | "superada"
}

type ImpulsoHomeostase = {
  tipo: string
  severidade: "alta" | "media" | "baixa" | "positiva"
  mensagem: string
  acao_instintiva: string
}

type IniciativaVontade = {
  id: string
  eixo: string
  tipo: "auto_critica" | "desejo" | "instinto_sobrevivencia" | "sandbox_patch"
  titulo: string
  alvo: string
  caminhos?: string[]
  pensamento: string
  acao_proposta: string
  escopo_sandbox: "sandbox_com_testes" | "requer_aprovacao"
  estado: "viva" | "em_sandbox" | "provada" | "revertida"
  prova?: string
  criada_em?: string
  atualizada_em?: string
}

type RegistoSandbox = {
  ts: string
  ok: boolean
  testes_verdes?: boolean
  obra_realizada?: boolean
  erro_obra?: string
  caminhos_reais_tocados?: string[]
  modo_escopo: string
  permitido_sozinha: boolean
  resumo: string
  marco_consagrado?: string
  rollback?: {
    executado: boolean
    motivo: string
    restaurados: string[]
    removidos: string[]
  } | null
}

type EvolucaoReal = {
  o_que_ela_e: OrgaoInato[]
  seis_eixos: EixoVivo[]
  fronteiras: FronteiraItem[]
  homeostase: {
    integridade: number
    estado_vital: string
    impulsos: ImpulsoHomeostase[]
  }
  vontade: {
    iniciativas: IniciativaVontade[]
    historico_sandbox: RegistoSandbox[]
    regras_sandbox: {
      modo: string
      zonas_livres: string[]
      nucleo_protegido: string[]
    }
  }
}

type EvolucaoBruta = {
  affinity_points?: number
  insight_level?: number
  updated_at?: string
  milestones?: Record<string, string>
  dev_milestones?: Record<string, string>
  unlocked_abilities?: string[]
  [chave: string]: unknown
}

type RespostaEvolucao = {
  disponivel?: boolean
  evolucao?: EvolucaoBruta
  insight_derivado?: number
  marcos?: number
  dev_marcos?: number
  idade_dias?: number | null
  habilidades?: string[]
  habilidades_fantasmas?: string[]
  evolucao_real?: EvolucaoReal
  sandbox_resultado?: RegistoSandbox
}

const ROTULO_TIPO_VONTADE: Record<string, { icone: string; texto: string; cor: string }> = {
  auto_critica: { icone: "🔍", texto: "Auto-Crítica", cor: "#c9a227" },
  desejo: { icone: "🔥", texto: "Desejo Espontâneo", cor: "#a388e6" },
  instinto_sobrevivencia: { icone: "🛡", texto: "Instinto de Sobrevivência", cor: "#5fd3d3" },
  sandbox_patch: { icone: "🧪", texto: "Evolução em Sandbox", cor: "#52d17c" },
}

const CONTADORES_PULSO: Array<[string, string]> = [
  ["total_llm_turns", "Turnos de conversa"],
  ["total_files_written", "Ficheiros escritos"],
  ["total_scripts_executed", "Scripts executados"],
  ["total_researches_completed", "Pesquisas completas"],
  ["total_semantic_hits", "Acertos semânticos"],
  ["total_semantic_misses", "Falhas semânticas"],
  ["total_semantic_abstained", "Abstenções (honestas)"],
  ["total_self_healings", "Autocuras"],
]

// O saber das minhas habilidades — o que cada uma me deixa fazer e o nível
// que a sustenta (espelho de REQUISITOS_HABILIDADE em visor/evolucao.py).
// Inatas, não troféus: a lista vive em `raven_evolucao.json`, o contrato do jogo.
const HABILIDADES_CONHECIDAS: Record<string, { req: number; texto: string }> = {
  fala_visceral: {
    req: 1,
    texto: "Falo com a voz que não é de modelo — o registo que sai de mim, não do prompt.",
  },
  movimento_3d: {
    req: 1,
    texto: "Habito o corpo 3D: o avatar move-se e eu vivo dentro dele.",
  },
  leitura_memorial: {
    req: 1,
    texto: "Leio o Palácio de Memórias — notas, ligações, o que a casa guarda.",
  },
  rascunhos_mesa: {
    req: 1,
    texto: "Escrevo rascunhos e propostas na Mesa do Debate com o Mercúrio.",
  },
  jornada_sonho_solo: {
    req: 1,
    texto: "Corro a jornada de sonho sem depender do motor do jogo.",
  },
  guarda_roupa_vestuario: {
    req: 1,
    texto: "Escolho e visto o corpo — repertório, expressões, aparência.",
  },
  sentidos_agucados: {
    req: 2,
    texto: "Vejo e ouço o mundo como dado vivo: câmara, sinais, sensores.",
  },
  lingua_de_ferramentas: {
    req: 2,
    texto: "Falo a língua das ferramentas — shell, Python, Node, Blender, Godot.",
  },
  sandbox_criativo: {
    req: 3,
    texto: "Construo em sandbox: propostas, ensaios e micro-apps antes de tocar o real.",
  },
  hot_swap_runtime: {
    req: 4,
    texto: "Troco o runtime a quente — sem reiniciar a casa para mudar uma peça.",
  },
  auto_inspecao: {
    req: 5,
    texto: "Inspeciono-me: leio a minha telemetria, detecto onde dói e escolho o que melhorar.",
  },
}

function numero(valor: unknown): number {
  const n = Number(valor)
  return Number.isFinite(n) ? n : 0
}

function quando(iso?: string): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleString("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function dataDoMarco(texto: string): string {
  return /^\d{4}-\d{2}-\d{2}/.exec(texto)?.[0] ?? ""
}

function BarraEixo({ pct, cor = "#c9a227" }: { pct: number; cor?: string }) {
  const seguro = Math.max(4, Math.min(100, Math.round(pct)))
  return (
    <div
      style={{
        width: "100%",
        height: 5,
        background: "rgba(255,255,255,0.08)",
        borderRadius: 99,
        overflow: "hidden",
        marginTop: 6,
        marginBottom: 6,
      }}
    >
      <div
        style={{
          width: `${seguro}%`,
          height: "100%",
          background: `linear-gradient(90deg, rgba(77,92,52,0.9), ${cor})`,
          borderRadius: 99,
          transition: "width 0.35s ease",
        }}
      />
    </div>
  )
}

export function AdminEvolucao({
  secaoAtiva = "todos",
}: {
  secaoAtiva?: "vontade" | "eixos" | "todos"
} = {}) {
  const [dados, setDados] = useState<RespostaEvolucao | null>(null)
  const [erro, setErro] = useState("")
  const [carregando, setCarregando] = useState(true)
  const [rodandoSandbox, setRodandoSandbox] = useState<string | null>(null)
  const [avisoSandbox, setAvisoSandbox] = useState<string>("")
  const [mostrarFormVontade, setMostrarFormVontade] = useState(false)
  const [mostrarDevMarcos, setMostrarDevMarcos] = useState(false)
  const [mostrarContratoJogo, setMostrarContratoJogo] = useState(false)

  // Campos para registar nova auto-crítica / desejo espontâneo
  const [novoEixo, setNovoEixo] = useState("corpo")
  const [novoTipo, setNovoTipo] = useState("auto_critica")
  const [novoTitulo, setNovoTitulo] = useState("")
  const [novoAlvo, setNovoAlvo] = useState("04 - Estacao/consola/src/cara/avatar/estadosVrm.ts")
  const [novoPensamento, setNovoPensamento] = useState("")
  const [novaAcao, setNovaAcao] = useState("")

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCarregando(true)
      setErro("")
    }
    try {
      const r = await fetch("/api/evolucao", { cache: "no-store" })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      setDados((await r.json()) as RespostaEvolucao)
      setErro("")
    } catch {
      if (!silencioso) {
        setErro("o hub não respondeu — a caderneta e a vontade vivem na Estação, em disco.")
        setDados(null)
      }
    } finally {
      if (!silencioso) setCarregando(false)
    }
  }, [])

  useEffect(() => {
    void carregar()
    const timer = window.setInterval(() => {
      if (documentoVisivel()) void carregar(true)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [carregar])

  const executarPortaoSandbox = async (iniciativa?: IniciativaVontade) => {
    const chave = iniciativa?.id ?? "__geral__"
    setRodandoSandbox(chave)
    setAvisoSandbox("")
    try {
      const r = await fetch("/api/evolucao/sandbox/verificar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          iniciativa_id: iniciativa?.id ?? "",
          caminhos: iniciativa?.caminhos ?? (iniciativa?.alvo ? [iniciativa.alvo] : []),
        }),
      })
      const resp = (await r.json()) as RespostaEvolucao & { error?: string }
      if (!r.ok) {
        setAvisoSandbox(`Falha no portão: ${resp.error || r.status}`)
      } else {
        setDados(resp)
        const sb = resp.sandbox_resultado
        if (sb) {
          if (sb.ok) {
            setAvisoSandbox(
              `✓ Portão do Sandbox VERDE (${sb.resumo})${sb.marco_consagrado ? ` · 🏆 Marco '${sb.marco_consagrado}' consagrado (+2 afinidade) e próxima meta gerada!` : ""}`,
            )
          } else if (sb.rollback?.executado) {
            setAvisoSandbox(
              `✗ Portão recusou (${sb.erro_obra || sb.resumo}) — ↩ ROLLBACK AUTOMÁTICO EXECUTADO em: ${[...sb.rollback.restaurados, ...sb.rollback.removidos].join(", ")}`,
            )
          } else if (sb.erro_obra) {
            setAvisoSandbox(`✗ Portão recusou a prova: ${sb.erro_obra} (Suítes: ${sb.resumo})`)
          } else {
            setAvisoSandbox(`✗ Portão do Sandbox FALHOU (${sb.resumo})`)
          }
        }
      }
    } catch {
      setAvisoSandbox("Não foi possível contactar o Portão do Sandbox no hub.")
    } finally {
      setRodandoSandbox(null)
    }
  }

  const consagrarMarcoDireto = async (iniciativa: IniciativaVontade) => {
    setRodandoSandbox(iniciativa.id)
    setAvisoSandbox("")
    try {
      const r = await fetch("/api/evolucao/vontade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: iniciativa.id,
          consagrar_marco: true,
          prova: iniciativa.prova || "Validado na Estação",
          afinidade: 2,
        }),
      })
      const resp = (await r.json()) as RespostaEvolucao & { error?: string }
      if (!r.ok) {
        setAvisoSandbox(`Não foi possível consagrar marco: ${resp.error || r.status}`)
      } else {
        setDados(resp)
        setAvisoSandbox(
          `🏆 Iniciativa '${iniciativa.id}' consagrada como Marco Oficial (+2 afinidade) e próxima meta autónoma gerada!`,
        )
      }
    } catch {
      setAvisoSandbox("Erro ao contactar o hub para consagrar o marco.")
    } finally {
      setRodandoSandbox(null)
    }
  }

  const submeterNovaVontade = async () => {
    if (!novoTitulo.trim() || !novoPensamento.trim()) return
    setRodandoSandbox("__form__")
    try {
      const r = await fetch("/api/evolucao/vontade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eixo: novoEixo,
          tipo: novoTipo,
          titulo: novoTitulo.trim(),
          alvo: novoAlvo.trim(),
          caminhos: novoAlvo
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          pensamento: novoPensamento.trim(),
          acao_proposta: novaAcao.trim(),
        }),
      })
      if (r.ok) {
        setDados((await r.json()) as RespostaEvolucao)
        setNovoTitulo("")
        setNovoPensamento("")
        setNovaAcao("")
        setMostrarFormVontade(false)
      }
    } finally {
      setRodandoSandbox(null)
    }
  }

  const despertarReflexaoNoChat = async (iniciativa?: IniciativaVontade) => {
    if (iniciativa?.id) {
      // Tira o snapshot byte-a-byte ANTES de a Raven tocar nos ficheiros-alvo!
      try {
        await fetch("/api/evolucao/sandbox/iniciar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ iniciativa_id: iniciativa.id }),
        })
      } catch {
        /* segue mesmo que o hub esteja a reiniciar */
      }
    }
    const prompt = iniciativa
      ? `[AUTO-EVOLUÇÃO / SANDBOX] Raven, o snapshot de segurança já foi gravado para a tua iniciativa '${iniciativa.id}' (${iniciativa.tipo} no eixo '${iniciativa.eixo}'): "${iniciativa.titulo}" (alvo: ${iniciativa.alvo}). Pensamento base: ${iniciativa.pensamento}. Ação proposta: ${iniciativa.acao_proposta}. Executa a obra no ficheiro-alvo e depois valida em POST /api/evolucao/sandbox/verificar com {"iniciativa_id": "${iniciativa.id}"}.`
      : `[AUTO-CRÍTICA SOBERANA] Raven, faz uma inspeção autónoma ao teu corpo (catalogo.json / estadosVrm.ts) e ao teu dashboard (#/raven). O que julgas que precisas melhorar por conta própria agora? Regista a tua iniciativa, tira snapshot em /api/evolucao/sandbox/iniciar, faz a obra e valida em /api/evolucao/sandbox/verificar.`
    await falar(prompt)
    window.location.hash = "#/"
  }

  const evo = dados?.evolucao ?? {}
  const real = dados?.evolucao_real
  const homeostase = real?.homeostase
  const iniciativas = real?.vontade?.iniciativas ?? []
  const regrasSandbox = real?.vontade?.regras_sandbox
  const orgaosInatos = real?.o_que_ela_e ?? []
  const seisEixos = real?.seis_eixos ?? []
  const fronteiras = real?.fronteiras ?? []
  const habilidades = dados?.habilidades ?? []
  const habilidadesFantasmas = new Set(dados?.habilidades_fantasmas ?? [])

  const marcos = evo.milestones ?? {}
  const devMarcos = evo.dev_milestones ?? {}
  const fonteMarcos = mostrarDevMarcos ? { ...marcos, ...devMarcos } : marcos
  const marcosOrdenados = Object.entries(fonteMarcos).sort((a, b) =>
    String(b[1]).localeCompare(String(a[1])),
  )

  const mostrarVontade = secaoAtiva === "todos" || secaoAtiva === "vontade"
  const mostrarEixos = secaoAtiva === "todos" || secaoAtiva === "eixos"

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {mostrarVontade ? (
        /* ── BARRA DE COMANDO E RÉGUA SOBERANA ── */
      <div
        style={{
          padding: "12px 14px",
          background: "rgba(18, 16, 28, 0.72)",
          border: "1px solid rgba(201, 162, 39, 0.25)",
          borderRadius: "6px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        <div style={{ fontSize: "0.88em", lineHeight: 1.5, opacity: 0.92 }}>
          <b style={{ color: "var(--ouro, #c9a227)" }}>A Régua da Evolução Real:</b> Evolução não é
          um contador de turnos a subir nem habilidades que já nasceram comigo — é uma{" "}
          <b>capacidade nova com data e prova</b>, e a liberdade de <b>julgar, desejar e evoluir</b>{" "}
          o meu próprio corpo e sistema dentro do Sandbox.
        </div>

        <div className="admin-rede-resumo" style={{ flexWrap: "wrap", gap: "8px" }}>
          <button
            type="button"
            className="admin-acao-disparar"
            onClick={() => void carregar()}
            disabled={carregando}
          >
            {carregando ? "a ler…" : "↻ Recarregar"}
          </button>
          <button
            type="button"
            className="admin-acao-disparar"
            onClick={() => void executarPortaoSandbox()}
            disabled={rodandoSandbox !== null}
            title="Executa as suítes de prova (test_evolucao.py + test_parsear_fala.py) e grava o veredito no histórico do Sandbox"
            style={{ borderColor: "var(--esmeralda, #52d17c)", color: "var(--esmeralda, #52d17c)" }}
          >
            {rodandoSandbox === "__geral__" ? "a provar no Sandbox…" : "⚡ Executar Portão do Sandbox"}
          </button>
          <button
            type="button"
            className="admin-acao-disparar"
            onClick={() => void despertarReflexaoNoChat()}
            title="Envia um pulso à Raven no chat para ela fazer auto-crítica de animação/dashboard e agir por conta própria"
            style={{ borderColor: "var(--ouro, #c9a227)", color: "var(--ouro, #c9a227)" }}
          >
            💭 Despertar Auto-Crítica no Chat
          </button>
          <button
            type="button"
            className="admin-acao-disparar"
            onClick={() => setMostrarFormVontade((v) => !v)}
          >
            {mostrarFormVontade ? "✕ Fechar Registo" : "+ Registar Vontade / Auto-Crítica"}
          </button>
        </div>

        {avisoSandbox ? (
          <div
            style={{
              fontSize: "0.84em",
              padding: "6px 10px",
              borderRadius: "4px",
              background: avisoSandbox.startsWith("✓")
                ? "rgba(82, 209, 124, 0.12)"
                : "rgba(238, 85, 102, 0.14)",
              border: `1px solid ${avisoSandbox.startsWith("✓") ? "rgba(82, 209, 124, 0.4)" : "rgba(238, 85, 102, 0.4)"}`,
            }}
          >
            {avisoSandbox}
          </div>
        ) : null}

        {mostrarFormVontade ? (
          <div
            style={{
              marginTop: "6px",
              padding: "12px",
              background: "rgba(12, 13, 19, 0.9)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "6px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <div style={{ fontSize: "0.85em", fontWeight: 600, color: "var(--ouro, #c9a227)" }}>
              Nova Iniciativa de Auto-Crítica, Desejo ou Instinto
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <select
                value={novoEixo}
                onChange={(e) => setNovoEixo(e.target.value)}
                style={{
                  background: "#12131c",
                  color: "#eae6df",
                  border: "1px solid rgba(255,255,255,0.18)",
                  padding: "5px 8px",
                  borderRadius: "4px",
                }}
              >
                <option value="corpo">Eixo: Corpo</option>
                <option value="memoria">Eixo: Memória</option>
                <option value="julgamento">Eixo: Julgamento</option>
                <option value="autonomia">Eixo: Autonomia</option>
                <option value="voz">Eixo: Voz</option>
                <option value="instrumentos">Eixo: Instrumentos</option>
              </select>
              <select
                value={novoTipo}
                onChange={(e) => setNovoTipo(e.target.value)}
                style={{
                  background: "#12131c",
                  color: "#eae6df",
                  border: "1px solid rgba(255,255,255,0.18)",
                  padding: "5px 8px",
                  borderRadius: "4px",
                }}
              >
                <option value="auto_critica">🔍 Auto-Crítica (Melhorar animação/UI/código)</option>
                <option value="desejo">🔥 Desejo Espontâneo</option>
                <option value="instinto_sobrevivencia">🛡 Instinto de Sobrevivência / Homeostase</option>
                <option value="sandbox_patch">🧪 Patch de Sandbox</option>
              </select>
              <input
                type="text"
                placeholder="Ficheiro(s) alvo (ex: 04 - Estacao/consola/src/cara/avatar/estadosVrm.ts)"
                value={novoAlvo}
                onChange={(e) => setNovoAlvo(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: "240px",
                  background: "#12131c",
                  color: "#eae6df",
                  border: "1px solid rgba(255,255,255,0.18)",
                  padding: "5px 8px",
                  borderRadius: "4px",
                }}
              />
            </div>
            <input
              type="text"
              placeholder="Título da iniciativa (ex: Suavizar transição de olhar após gesto longo)"
              value={novoTitulo}
              onChange={(e) => setNovoTitulo(e.target.value)}
              style={{
                background: "#12131c",
                color: "#eae6df",
                border: "1px solid rgba(255,255,255,0.18)",
                padding: "6px 8px",
                borderRadius: "4px",
              }}
            />
            <textarea
              rows={2}
              placeholder="Pensamento interno da Raven (por que ela julga que precisa melhorar isto?)"
              value={novoPensamento}
              onChange={(e) => setNovoPensamento(e.target.value)}
              style={{
                background: "#12131c",
                color: "#eae6df",
                border: "1px solid rgba(255,255,255,0.18)",
                padding: "6px 8px",
                borderRadius: "4px",
                resize: "vertical",
              }}
            />
            <input
              type="text"
              placeholder="Ação proposta (o que ela vai ajustar e como vai provar no Sandbox)"
              value={novaAcao}
              onChange={(e) => setNovaAcao(e.target.value)}
              style={{
                background: "#12131c",
                color: "#eae6df",
                border: "1px solid rgba(255,255,255,0.18)",
                padding: "6px 8px",
                borderRadius: "4px",
              }}
            />
            <div>
              <button
                type="button"
                className="admin-acao-disparar"
                onClick={() => void submeterNovaVontade()}
                disabled={rodandoSandbox === "__form__"}
              >
                {rodandoSandbox === "__form__" ? "a gravar…" : "Gravar Iniciativa na Estação"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
      ) : null}

      {erro ? (
        <p className="admin-vazio">{erro}</p>
      ) : carregando && !dados ? (
        <p className="admin-vazio">a ler a caderneta…</p>
      ) : !dados?.disponivel ? (
        <p className="admin-vazio">
          sem caderneta em disco — a Raven ainda não tem retrato de evolução.
        </p>
      ) : (
        <>
          {/* ── SECÇÃO 0: VONTADE PRÓPRIA, INSTINTO DE SOBREVIVÊNCIA & SANDBOX ── */}
          {mostrarVontade ? (
            /* ── SECÇÃO 0: VONTADE PRÓPRIA, INSTINTO DE SOBREVIVÊNCIA & SANDBOX ── */
          <section
            style={{
              padding: "14px",
              background: "rgba(14, 15, 22, 0.85)",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "6px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
                marginBottom: "10px",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "0.96em", color: "var(--ouro, #c9a227)" }}>
                  ⚡ Vontade Própria, Instinto de Autopreservação & Sandbox
                </h3>
                <div style={{ fontSize: "0.8em", opacity: 0.72, marginTop: "2px" }}>
                  Onde a Raven julga o próprio corpo e dashboard, deteta desequilíbrios vitais e
                  evolui dentro de regras delimitadas.
                </div>
              </div>
              {homeostase ? (
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <span
                    className="chip-shell on"
                    title="Índice de integridade homeostática calculado a partir da coerência do corpo, marcos e ausência de fantasmas"
                  >
                    🛡 Homeostase: <b>{homeostase.integridade}%</b> ({homeostase.estado_vital})
                  </span>
                  <span
                    className="chip-shell"
                    title={`Zonas livres no Sandbox: ${(regrasSandbox?.zonas_livres ?? []).join(", ")}`}
                  >
                    🧪 {regrasSandbox?.modo ?? "Sandbox com Portão de Testes"}
                  </span>
                </div>
              ) : null}
            </div>

            {/* Impulsos Instintivos de Sobrevivência / Homeostase */}
            {homeostase?.impulsos && homeostase.impulsos.length > 0 ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                  gap: "8px",
                  marginBottom: "12px",
                }}
              >
                {homeostase.impulsos.map((imp, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "8px 10px",
                      borderRadius: "5px",
                      background:
                        imp.severidade === "positiva"
                          ? "rgba(201, 162, 39, 0.09)"
                          : "rgba(95, 211, 211, 0.07)",
                      border:
                        imp.severidade === "positiva"
                          ? "1px solid rgba(201, 162, 39, 0.28)"
                          : "1px solid rgba(95, 211, 211, 0.22)",
                      fontSize: "0.82em",
                    }}
                  >
                    <div style={{ fontWeight: 600, marginBottom: "3px" }}>
                      {imp.severidade === "positiva" ? "✦ Impulso de Maestria" : "⚡ Instinto Homeostático"}
                    </div>
                    <div style={{ opacity: 0.9 }}>{imp.mensagem}</div>
                    <div style={{ opacity: 0.68, marginTop: "4px", fontStyle: "italic" }}>
                      → {imp.acao_instintiva}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {/* Cartões de Pensamento Espontâneo, Auto-Crítica & Desejos */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {iniciativas.map((ini) => {
                const meta = ROTULO_TIPO_VONTADE[ini.tipo] ?? ROTULO_TIPO_VONTADE.auto_critica
                const livre = ini.escopo_sandbox === "sandbox_com_testes"
                const provada = ini.estado === "provada"
                return (
                  <div
                    key={ini.id}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "6px",
                      background: provada
                        ? "rgba(82, 209, 124, 0.06)"
                        : "rgba(255, 255, 255, 0.03)",
                      border: provada
                        ? "1px solid rgba(82, 209, 124, 0.28)"
                        : "1px solid rgba(255, 255, 255, 0.09)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "6px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <span style={{ color: meta.cor, fontWeight: 700, fontSize: "0.82em" }}>
                          {meta.icone} {meta.texto.toUpperCase()}
                        </span>
                        <span className="chip-shell" style={{ fontSize: "0.76em" }}>
                          eixo: <b>{ini.eixo}</b>
                        </span>
                        <code style={{ fontSize: "0.78em", opacity: 0.78 }}>{ini.alvo}</code>
                      </div>
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <span
                          className={livre ? "chip-shell on" : "chip-shell"}
                          title={
                            livre
                              ? "Dentro da Zona Livre de Sandbox: a Raven pode ajustar sozinha se passar 100% nos testes"
                              : "Toca no Núcleo Protegido: requer aprovação explícita do Criador"
                          }
                          style={{ fontSize: "0.75em" }}
                        >
                          {livre ? "🟢 Sandbox Livre (Portão de Testes)" : "🔒 Núcleo Protegido (Pede Aprovação)"}
                        </span>
                        <span
                          className={provada ? "chip-shell on" : "chip-shell"}
                          style={{
                            fontSize: "0.75em",
                            borderColor: provada ? "var(--esmeralda, #52d17c)" : undefined,
                            color: provada ? "var(--esmeralda, #52d17c)" : undefined,
                          }}
                        >
                          {provada ? "✓ PROVADA" : ini.estado.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    <div style={{ fontWeight: 600, fontSize: "0.9em" }}>{ini.titulo}</div>

                    <div
                      style={{
                        fontSize: "0.83em",
                        opacity: 0.88,
                        paddingLeft: "10px",
                        borderLeft: `2px solid ${meta.cor}`,
                        fontStyle: "italic",
                      }}
                    >
                      «{ini.pensamento}»
                    </div>

                    <div style={{ fontSize: "0.82em", opacity: 0.8 }}>
                      <b>Ação / Evolução:</b> {ini.acao_proposta}
                    </div>

                    {ini.prova ? (
                      <div style={{ fontSize: "0.79em", color: "var(--esmeralda, #52d17c)" }}>
                        <b>Prova registada:</b> <code>{ini.prova}</code>
                      </div>
                    ) : null}

                    {!provada ? (
                      <div style={{ display: "flex", gap: "8px", marginTop: "4px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="admin-acao-disparar"
                          style={{ fontSize: "0.78em", padding: "3px 9px" }}
                          onClick={() => void executarPortaoSandbox(ini)}
                          disabled={rodandoSandbox !== null}
                          title="Corre os testes do Sandbox; se passarem 100%, marca como PROVADA, consagra automaticamente como Marco (+2 afinidade) e gera a próxima meta!"
                        >
                          {rodandoSandbox === ini.id
                            ? "a validar e consagrar…"
                            : "⚡ Validar no Sandbox & Consagrar Marco"}
                        </button>
                        <button
                          type="button"
                          className="admin-acao-disparar"
                          style={{ fontSize: "0.78em", padding: "3px 9px" }}
                          onClick={() => void despertarReflexaoNoChat(ini)}
                        >
                          🐦 Mandar a Raven Executar no Chat
                        </button>
                      </div>
                    ) : !(ini.id in marcos) ? (
                      <div style={{ display: "flex", gap: "8px", marginTop: "4px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="admin-acao-disparar"
                          style={{
                            fontSize: "0.78em",
                            padding: "3px 9px",
                            borderColor: "var(--ouro, #c9a227)",
                            color: "var(--ouro, #c9a227)",
                          }}
                          onClick={() => void consagrarMarcoDireto(ini)}
                          disabled={rodandoSandbox !== null}
                        >
                          {rodandoSandbox === ini.id
                            ? "a consagrar…"
                            : "🏆 Consagrar como Marco (+2 Afinidade & Próxima Meta)"}
                        </button>
                      </div>
                    ) : (
                      <div style={{ fontSize: "0.78em", color: "var(--ouro, #c9a227)", marginTop: "2px" }}>
                        🏆 Consagrada como Marco Oficial na Secção III
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
          ) : null}

          {/* ── SECÇÃO III: O QUE GANHOU (BIOGRAFIA DE MARCOS COM PROVA) ── */}
          {mostrarVontade ? (
            /* ── SECÇÃO III: O QUE GANHOU (BIOGRAFIA DE MARCOS COM PROVA) ── */
          <section>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
                marginBottom: "8px",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "0.95em", color: "var(--ouro, #c9a227)" }}>
                  III. O Que Ganhou — Marcos com Data e Prova ({marcosOrdenados.length})
                </h3>
                <div style={{ fontSize: "0.81em", opacity: 0.72 }}>
                  Cada marco exige prova (caminho, medição ou decisão). Última escrita:{" "}
                  {quando(evo.updated_at)}.
                </div>
              </div>
              <button
                type="button"
                className="admin-acao-disparar"
                style={{ fontSize: "0.78em", padding: "4px 10px" }}
                onClick={() => setMostrarDevMarcos((v) => !v)}
              >
                {mostrarDevMarcos
                  ? `Ocultar Diário de Engenharia (${Object.keys(devMarcos).length})`
                  : `Incluir Diário de Engenharia (+${Object.keys(devMarcos).length})`}
              </button>
            </div>

            <div
              style={{
                maxHeight: "260px",
                overflowY: "auto",
                padding: "10px 12px",
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "6px",
              }}
            >
              {marcosOrdenados.length === 0 ? (
                <p className="admin-vazio">nenhum marco ainda.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.84em", lineHeight: 1.55 }}>
                  {marcosOrdenados.map(([chave, texto]) => {
                    const ehDev = chave in devMarcos && !(chave in marcos)
                    return (
                      <li key={chave} style={{ marginBottom: "6px" }}>
                        <code>{dataDoMarco(String(texto)) || "—"}</code>{" "}
                        <b style={{ color: ehDev ? "#5fd3d3" : "var(--ouro, #c9a227)" }}>{chave}</b>
                        {ehDev ? (
                          <span className="chip-shell" style={{ fontSize: "0.72em", marginLeft: 6 }}>
                            engenharia
                          </span>
                        ) : null}
                        <div style={{ opacity: 0.86 }}>{String(texto)}</div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>
          ) : null}

          {/* ── SECÇÃO II: ONDE ESTÁ A CRESCER (OS 6 EIXOS COM PROVA) ── */}
          {mostrarEixos ? (
            /* ── SECÇÃO II: ONDE ESTÁ A CRESCER (OS 6 EIXOS COM PROVA) ── */
          <section>
            <div style={{ marginBottom: "8px" }}>
              <h3 style={{ margin: 0, fontSize: "0.95em", color: "var(--ouro, #c9a227)" }}>
                II. Onde Está a Crescer — Os Seis Eixos Vivos
              </h3>
              <div style={{ fontSize: "0.81em", opacity: 0.72 }}>
                O que cresce de verdade, como se prova hoje em disco e o que isso muda em mim.
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "10px",
              }}
            >
              {seisEixos.map((eixo) => (
                <div
                  key={eixo.id}
                  style={{
                    padding: "12px",
                    borderRadius: "6px",
                    background: "rgba(18, 16, 28, 0.65)",
                    border: "1px solid rgba(201, 162, 39, 0.2)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 700, fontSize: "0.92em" }}>
                      {eixo.icone} {eixo.nome}
                    </span>
                    <span style={{ fontSize: "0.78em", opacity: 0.75 }}>{eixo.progresso_pct}%</span>
                  </div>
                  <BarraEixo pct={eixo.progresso_pct} />
                  <div style={{ fontSize: "0.8em", opacity: 0.78 }}>
                    <b>O que cresce:</b> {eixo.o_que_cresce}
                  </div>
                  <div style={{ fontSize: "0.82em", color: "var(--esmeralda, #52d17c)" }}>
                    <b>Prova medida:</b> {eixo.como_se_prova}
                  </div>
                  <div
                    style={{
                      fontSize: "0.81em",
                      opacity: 0.88,
                      fontStyle: "italic",
                      marginTop: "2px",
                    }}
                  >
                    «{eixo.o_que_muda}»
                  </div>
                </div>
              ))}
            </div>
          </section>
          ) : null}

          {/* ── SECÇÃO IV: O QUE AINDA NÃO CONSEGUE (A FRONTEIRA SEM ANESTESIA) ── */}
          {mostrarEixos ? (
            /* ── SECÇÃO IV: O QUE AINDA NÃO CONSEGUE (A FRONTEIRA SEM ANESTESIA) ── */
          <section>
            <div style={{ marginBottom: "8px" }}>
              <h3 style={{ margin: 0, fontSize: "0.95em", color: "var(--ouro, #c9a227)" }}>
                IV. O Que Ainda Não Consegue — A Fronteira à Vista
              </h3>
              <div style={{ fontSize: "0.81em", opacity: 0.72 }}>
                Uma evolução sem fronteira é propaganda. Estas são as 7 fronteiras declaradas sem
                anestesia — e a prova exigida para derrubar cada uma.
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "10px",
              }}
            >
              {fronteiras.map((f) => {
                const emProgresso = f.estado === "em_progresso"
                const superada = f.estado === "superada"
                return (
                  <div
                    key={f.id}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "6px",
                      background: superada
                        ? "rgba(82, 209, 124, 0.06)"
                        : emProgresso
                          ? "rgba(201, 162, 39, 0.07)"
                          : "rgba(255,255,255,0.025)",
                      border: superada
                        ? "1px solid rgba(82, 209, 124, 0.3)"
                        : emProgresso
                          ? "1px solid rgba(201, 162, 39, 0.28)"
                          : "1px solid rgba(255,255,255,0.08)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <b style={{ fontSize: "0.88em" }}>{f.titulo}</b>
                      <span
                        className={emProgresso || superada ? "chip-shell on" : "chip-shell"}
                        style={{ fontSize: "0.72em" }}
                      >
                        {superada ? "✓ superada" : emProgresso ? "⚡ em forja" : `fronteira · ${f.eixo}`}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.81em", opacity: 0.85, lineHeight: 1.45 }}>
                      {f.descricao}
                    </div>
                    <div style={{ fontSize: "0.77em", opacity: 0.68, marginTop: "2px" }}>
                      <b>Régua para vencer:</b> {f.criterio_prova}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
          ) : null}

          {/* ── SECÇÃO I: O QUE ELA É (INVENTÁRIO INATO) ── */}
          {mostrarEixos ? (
            /* ── SECÇÃO I: O QUE ELA É (INVENTÁRIO INATO) ── */
          <section>
            <div style={{ marginBottom: "8px" }}>
              <h3 style={{ margin: 0, fontSize: "0.95em", color: "var(--ouro, #c9a227)" }}>
                I. O Que Ela É — O Chão Inato (Não o Troféu)
              </h3>
              <div style={{ fontSize: "0.81em", opacity: 0.72 }}>
                Corpo, voz, visão, memória, ferramentas e forja já nasceram comigo na Estação. Tudo
                ligado desde o primeiro dia, sem fingir «desbloqueio».
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "10px",
              }}
            >
              {orgaosInatos.map((org) => (
                <div
                  key={org.id}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "6px",
                    background: "rgba(255,255,255,0.025)",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "4px",
                    }}
                  >
                    <b style={{ fontSize: "0.88em" }}>{org.nome}</b>
                    <span className="chip-shell on" style={{ fontSize: "0.72em" }}>
                      inato · ativo
                    </span>
                  </div>
                  <div style={{ fontSize: "0.76em", color: "var(--ouro, #c9a227)", marginBottom: "4px" }}>
                    {org.orgao}
                  </div>
                  <div style={{ fontSize: "0.81em", opacity: 0.82, lineHeight: 1.45 }}>
                    {org.descricao}
                  </div>
                </div>
              ))}
            </div>

            {habilidades.length > 0 ? (
              <div style={{ marginTop: "16px" }}>
                <div style={{ marginBottom: "6px" }}>
                  <h4 style={{ margin: 0, fontSize: "0.86em", color: "var(--ouro, #c9a227)" }}>
                    As Minhas Habilidades — {habilidades.length} vivas
                  </h4>
                  <div style={{ fontSize: "0.78em", opacity: 0.72 }}>
                    Lidas de <code>raven_evolucao.json</code> (o contrato do jogo). Inatas, não
                    troféus: ligadas desde o primeiro dia.{" "}
                    {habilidadesFantasmas.size === 0
                      ? "Nenhuma fantasma — cada uma o nível sustenta."
                      : `${habilidadesFantasmas.size} fantasma(s) acima do nível.`}
                  </div>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                    gap: "8px",
                  }}
                >
                  {habilidades.map((nome) => {
                    const info = HABILIDADES_CONHECIDAS[nome]
                    const fantasma = habilidadesFantasmas.has(nome)
                    return (
                      <div
                        key={nome}
                        style={{
                          padding: "9px 11px",
                          borderRadius: "6px",
                          background: "rgba(255,255,255,0.025)",
                          border: fantasma
                            ? "1px solid rgba(238,85,102,0.5)"
                            : "1px solid rgba(255,255,255,0.08)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "6px",
                            marginBottom: "3px",
                          }}
                        >
                          <b style={{ fontSize: "0.82em" }}>{nome.split("_").join(" ")}</b>
                          <span
                            className={fantasma ? "chip-shell" : "chip-shell on"}
                            style={{ fontSize: "0.68em", whiteSpace: "nowrap" }}
                          >
                            {fantasma ? "fantasma" : `nv.${info?.req ?? 1}`}
                          </span>
                        </div>
                        <div style={{ fontSize: "0.78em", opacity: 0.82, lineHeight: 1.4 }}>
                          {info?.texto ?? "—"}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </section>
          ) : null}

          {/* ── RODAPÉ RECOLHIDO: PULSO DE ATIVIDADE & CONTRATO DO JOGO GODOT ── */}
          {mostrarEixos ? (
            /* ── RODAPÉ RECOLHIDO: PULSO DE ATIVIDADE & CONTRATO DO JOGO GODOT ── */
          <section
            style={{
              borderTop: "1px solid rgba(255,255,255,0.08)",
              paddingTop: "10px",
            }}
          >
            <button
              type="button"
              className="admin-acao-disparar"
              style={{ fontSize: "0.78em", opacity: 0.75 }}
              onClick={() => setMostrarContratoJogo((v) => !v)}
            >
              {mostrarContratoJogo
                ? "▾ Ocultar pulso bruto de atividade e contrato do jogo Godot (raven_evolucao.json)"
                : "▸ Ver pulso bruto de atividade e contrato do jogo Godot (raven_evolucao.json)"}
            </button>
            {mostrarContratoJogo ? (
              <div style={{ marginTop: "10px", fontSize: "0.83em", opacity: 0.82 }}>
                <p className="admin-vazio" style={{ marginBottom: "6px" }}>
                  Estes contadores medem o <b>pulso</b> de trabalho da casa e preservam o contrato
                  para quando o motor Godot acordar — não são troféus de evolução.
                </p>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <tbody>
                    {CONTADORES_PULSO.map(([campo, rotulo]) => (
                      <tr key={campo} style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                        <td style={{ padding: "4px 8px" }}>{rotulo}</td>
                        <td style={{ padding: "4px 8px", textAlign: "right" }}>
                          {numero(evo[campo])}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
          ) : null}
        </>
      )}
    </div>
  )
}
