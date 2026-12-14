import { useEffect, useRef } from 'react'
import type { PainelMercurioDados } from '../features/mercurio/ponteMercurio'
import {
  garantirDestraveAudio,
  tocarSomNovoChamado,
  tocarSomReaberto,
  tocarSomSinoGoblin,
} from './somPainel'

/**
 * Monitor global de som montado no shell (App.tsx).
 * Observa apenas transições reais do payload já em cache (zero requisições extras),
 * tocando 1x por evento novo em qualquer aba (Hoje, Mesa, Palco, Clientes, Dia).
 */
export function useMonitorSomGlobal(mercurio?: PainelMercurioDados): void {
  const inicializadoRef = useRef(false)
  const idsAbertosRef = useRef<Set<string>>(new Set())
  const idsReabertosRef = useRef<Set<string>>(new Set())
  const urgentesPrevRef = useRef<number>(0)

  useEffect(() => garantirDestraveAudio(), [])

  useEffect(() => {
    if (!mercurio?.mensagens) return
    const raizesAbertas = mercurio.mensagens.filter((m) => !m.em_resposta_a && !m.resolvido)
    const atuaisAbertos = new Set(raizesAbertas.map((m) => m.id))
    const atuaisReabertos = new Set(
      raizesAbertas.filter((m) => m.estado_mesa === 'reaberto').map((m) => m.id),
    )
    const urgentesAgora = mercurio.urgentes_abertos ?? 0

    // Primeira carga apenas fotografa o baseline — nunca dispara som ao abrir a página.
    if (!inicializadoRef.current) {
      inicializadoRef.current = true
      idsAbertosRef.current = atuaisAbertos
      idsReabertosRef.current = atuaisReabertos
      urgentesPrevRef.current = urgentesAgora
      return
    }

    const novoReaberto = Array.from(atuaisReabertos).some((id) => !idsReabertosRef.current.has(id))
    const novoUrgente = urgentesAgora > urgentesPrevRef.current
    const novoChamado = Array.from(atuaisAbertos).some((id) => !idsAbertosRef.current.has(id))

    idsAbertosRef.current = atuaisAbertos
    idsReabertosRef.current = atuaisReabertos
    urgentesPrevRef.current = urgentesAgora

    if (novoReaberto) {
      tocarSomReaberto()
    } else if (novoUrgente) {
      tocarSomSinoGoblin()
    } else if (novoChamado) {
      tocarSomNovoChamado()
    }
  }, [mercurio?.mensagens, mercurio?.urgentes_abertos])
}
