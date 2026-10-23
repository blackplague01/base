import { useEffect, useRef, useState } from "react"
import { anunciarObservador, buscarCaixa, reportarResultado } from "../canais/hub"
import { descreverDispositivo, fichaDispositivo } from "./dispositivo"
import { documentoVisivel } from "./visibilidade"

// O id que o HUB deu a este observador. ==O iPad não sabe o seu IP — o hub
// diz-lho no anúncio.== O hook escreve-o; a `<Mao/>` lê-o para buscar a caixa.
let _idObs = ""

/**
 * O OBSERVADOR da consola — quem VÊ a rede (e, agora, também AGE).
 *
 * Anuncia-se ao hub pelo caminho confiável do proxy (==sem token: o hub assina
 * por ele==) e DECLARA o que sabe fazer. Assim aparece em `/api/rede` como
 * 'observador' — e, declarando `mostrar`, é também uma **mão**.
 *
 * `fio`: uma página sem o seu próprio SSE (a Administração — o App tem) abre um
 * só para manter a ligação viva. ==A vida do observador vem do FIO, não do
 * timer== — o iOS congela os timers da aba adormecida, mas o servidor vê o
 * socket e bate o coração por ele.
 */
export function useObservador({ fio = false }: { fio?: boolean } = {}): void {
  useEffect(() => {
    let cancelado = false
    let ficha: Record<string, unknown> | null = null

    const anunciar = async () => {
      if (!documentoVisivel()) return
      const d = descreverDispositivo()
      let corpoOn = true
      let avatarModo = "vrm"
      try {
        const estadoStore = (window as unknown as { __raven_store?: { getState: () => { corpoAtivo?: boolean; modoVisual?: string } } }).__raven_store?.getState?.()
        if (estadoStore) {
          if (typeof estadoStore.corpoAtivo === "boolean") corpoOn = estadoStore.corpoAtivo
          if (estadoStore.modoVisual) avatarModo = estadoStore.modoVisual
        }
      } catch {
        /* fallback seguro */
      }
      const id = await anunciarObservador({
        corpo_ativo: corpoOn,
        avatar_modo: avatarModo,
        nome: d.nome,
        dispositivo: d.dispositivo,
        agente: d.agente,
        ecra: d.ecra,
        idioma: d.idioma,
        // O iPad declara o que sabe FAZER. ==A boca diz o que a mão sabe.==
        capacidades: ["ver", "mostrar"],
        // E declara o que É: ==o Blackplague vê o iPad, sem o adivinhar.==
        ficha: ficha || undefined,
      })
      if (id) _idObs = id
    }

    // A FICHA recolhe-se uma vez; quando chega, anuncia-se JÁ — sem esperar pelo
    // próximo batimento. O que o browser não expõe fica de fora (não se inventa).
    void fichaDispositivo().then((f) => {
      if (cancelado) return
      ficha = f
      void anunciar()
    })

    void anunciar()
    const t = setInterval(() => void anunciar(), 12000)
    const aoVoltar = () => {
      if (documentoVisivel()) void anunciar()
    }
    document.addEventListener("visibilitychange", aoVoltar)
    return () => {
      cancelado = true
      clearInterval(t)
      document.removeEventListener("visibilitychange", aoVoltar)
    }
  }, [])

  useEffect(() => {
    if (!fio) return
    // O fio vivo: basta estar ABERTO — o servidor regista e alimenta o
    // observador. Ignoramos os eventos; o EventSource reconecta sozinho.
    const es = new EventSource("/eventos")
    return () => es.close()
  }, [fio])
}

type Aviso = { texto: string; t: number }

/**
 * A MÃO. Busca a PRÓPRIA caixa no hub e executa as ações que declara — hoje
 * `mostrar` (um aviso no ecrã) — reportando o desfecho. ==O token nunca entra
 * aqui: o hub assina o pedido pelo caminho confiável do proxy.==
 */
export function Mao() {
  const [aviso, setAviso] = useState<Aviso | null>(null)
  // ==DEDUPLICACAO:== o hub entrega "pelo menos uma vez" (reentrega ate' ao ack).
  // Cada `id` executa-se UMA vez; se voltar, so' se RE-CONFIRMA — o efeito nao
  // se repete (um aviso nao pisca duas vezes, uma voz nao fala em duplicado).
  const executados = useRef(new Map<string, { ok: boolean; saida: string; erro: string }>())

  useEffect(() => {
    let parar = false
    let ocupado = false
    const passo = async () => {
      if (parar || ocupado || !_idObs) return
      ocupado = true
      try {
        const comandos = await buscarCaixa(_idObs)
        for (const c of comandos) {
          const ja = executados.current.get(c.id)
          if (ja) {
            await reportarResultado(_idObs, c.id, ja.ok, ja.saida, ja.erro)
            continue
          }
          if (c.acao === "mostrar") {
            const texto = String(c.args?.texto ?? c.args?.mensagem ?? "").trim()
            if (texto) {
              // Regista ANTES de reportar: um poll concorrente ja' nao repete.
              executados.current.set(c.id, { ok: true, saida: "mostrado", erro: "" })
              setAviso({ texto, t: Date.now() })
              await reportarResultado(_idObs, c.id, true, "mostrado")
            } else {
              executados.current.set(c.id, { ok: false, saida: "", erro: "sem texto" })
              await reportarResultado(_idObs, c.id, false, "", "sem texto")
            }
          } else {
            executados.current.set(c.id, { ok: false, saida: "", erro: "acao nao suportada" })
            await reportarResultado(_idObs, c.id, false, "", "acao nao suportada")
          }
        }
        // A memória de dedup nao cresce sem fim: guarda as ultimas 200.
        if (executados.current.size > 200) {
          const chaves = Array.from(executados.current.keys())
          for (const k of chaves.slice(0, chaves.length - 200)) executados.current.delete(k)
        }
      } finally {
        ocupado = false
      }
    }
    const t = setInterval(() => void passo(), 4000)
    return () => {
      parar = true
      clearInterval(t)
    }
  }, [])

  // O aviso desaparece sozinho: ==nada fica preso no ecrã.==
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 6000)
    return () => clearTimeout(t)
  }, [aviso])

  if (!aviso) return null
  return (
    <div className="mao-aviso" role="alert">
      {aviso.texto}
    </div>
  )
}
