// ───────────────────────────────────────────────────────────────────────────
//  HOOKS E UTILITÁRIOS DE SESSÃO DA CONSOLA
//
//  Extraído de App.tsx na Frente 5 (Desmembramento do Monolito) e enriquecido
//  com o cache por aba na loja Zustand (`fiosPorAba`), fila otimista reconciliada
//  (`pendentesPorAba`) e estado de carregamento inicial (`carregandoFioPorAba`)
//  para eliminar piscadas na troca de abas (Frente 1).
// ───────────────────────────────────────────────────────────────────────────

import { useEffect } from "react"
import { usarLoja, type FioItem } from "../estado/loja"
import { lerFio, type SessaoResumo } from "../canais/hub"
import { documentoVisivel } from "../lib/visibilidade"

export type { FioItem }

/**
 * O motor de uma aba. A verdade é o mapa por sessão; `visivel` é só a rede de
 * segurança para a primeira fala de uma aba que ainda não tem motor guardado.
 * Nunca se usa o motor de outra conversa: o fallback é o que o seletor mostra
 * AGORA e, ao ser usado, fica gravado naquela aba.
 */
export function resolverModeloAba(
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

// A ABA ACTIVA — a CONVERSA, não o processo. ==Um estado, N observadores==: lê a
// loja (um só poll, no App); o `ses_…` vem das stats, o título do registo. A aba
// escolhida manda; sem escolha, é a VIVA. Sem dado, fica frio — nunca um nome
// inventado.
export function usarAbaAtiva(): {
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
  const lista = reg?.sessoes ?? []
  const conhecida = !reg || lista.length === 0 || lista.some((x) => x.id === escolhida)
  const id = conhecida ? escolhida || vivaId : vivaId || escolhida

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

// A IDADE EM PALAVRAS — o «1d», «2h», «3m» do Antigravity.
export function idadeCurta(ms?: number): string {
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

// Um número grande, legível: 12345 -> 12k. ==Compacta, não inventa.==
export function compacto(n?: number): string {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—"
  if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k"
  return String(n)
}

// A IDADE em palavras: ==diz-se "há 3 min", não um número cru de ms.==
export function desde(ms?: number): string {
  if (!ms) return "—"
  const s = Math.max(0, (Date.now() - ms) / 1000)
  if (s < 60) return "agora"
  if (s < 3600) return `há ${Math.floor(s / 60)} min`
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`
  return `há ${Math.floor(s / 86400)} d`
}

/**
 * Atualiza imediatamente o fio de uma sessão no Hub e grava na loja Zustand.
 * Pode ser chamado fora do ciclo de 3s (ex.: logo após chegada de fala SSE ou
 * restauração de mensagens ocultas).
 */
export async function atualizarFioSessao(id: string): Promise<void> {
  if (!id) return
  const f = await lerFio(id)
  if (!f) {
    usarLoja.getState().definirCarregandoFioAba(id, false)
    return
  }
  const ms: FioItem[] = (f.mensagens ?? [])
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
  const ocultasTotal = typeof (f as { ocultas_total?: number }).ocultas_total === "number"
    ? (f as { ocultas_total?: number }).ocultas_total
    : undefined
  usarLoja.getState().definirFioAba(id, ms, ocultasTotal)
}

const VAZIO_FIO: FioItem[] = []

/**
 * Hook que lê o fio da conversa `id` a partir do cache em memória (`fiosPorAba[id]`),
 * mesclado de forma determinística com as mensagens otimistas (`pendentesPorAba[id]`)
 * que já saíram da consola mas ainda não voltaram no poll do plugin.
 *
 * Ao trocar de aba, se a conversa já foi visitada, o retorno é instantâneo (0ms,
 * zero piscadas); se é a primeira visita, acende `carregandoFioPorAba[id]` para
 * exibir o Skeleton Loading Cyber-Gótico.
 */
export function useFio(id: string): FioItem[] {
  const fioGuardado = usarLoja((s) => (id ? s.fiosPorAba[id] : undefined))
  const pendentes = usarLoja((s) => (id ? s.pendentesPorAba[id] : undefined))

  useEffect(() => {
    if (!id) return
    let vivo = true
    const est = usarLoja.getState()
    if (est.fiosPorAba[id] === undefined) {
      est.definirCarregandoFioAba(id, true)
    }

    async function ciclo() {
      if (!documentoVisivel() || !vivo) return
      await atualizarFioSessao(id)
    }

    void ciclo()
    const t = setInterval(ciclo, 3000)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [id])

  const base = fioGuardado ?? VAZIO_FIO
  if (!pendentes || pendentes.length === 0) return base
  return [...base, ...pendentes]
}
