/**
 * Roteador de hash. Sem dependencia nova: o painel antigo ja usava `#/aba`,
 * entao o link direto continua valendo (`#/clientes`, `#/agenda`).
 *
 * A rota e um par area/vista: `#/clientes/financeiro`. A area define o bloco
 * da barra lateral; a vista, o que aparece dentro dela.
 */

import { useEffect, useState } from 'react'

export interface Rota {
  area: string
  vista: string
  /** Fonte da agenda: `estudio`, `palacio` ou `tudo`. */
  fonte?: string
}

const PADRAO: Rota = { area: 'hoje', vista: '' }

function normalizarDestino(area: string, vista: string, fonte?: string): Rota {
  if (area === 'agenda') {
    if (vista === 'posts') return { area: 'palco', vista: '', fonte }
    return { area: 'clientes', vista: 'sessoes', fonte }
  }
  if (area === 'mercurio') {
    if (vista === 'debug') return { area: 'sistema', vista: 'mercurio', fonte }
    if (vista === 'raven') return { area: 'sistema', vista: 'raven', fonte }
    return { area: 'mesa', vista: '', fonte }
  }
  if (area === 'ajustes') {
    return { area: 'sistema', vista: vista || '', fonte }
  }
  return { area: area || PADRAO.area, vista, fonte }
}

function ler(): Rota {
  const bruto = window.location.hash.replace(/^#\/?/, '')
  if (!bruto) return PADRAO
  const [caminho, query = ''] = bruto.split('?')
  const [area, vista = ''] = caminho.split('/')
  const params = new URLSearchParams(query)
  return normalizarDestino(area || PADRAO.area, vista, params.get('fonte') || undefined)
}

export function navegar(area: string, vista = ''): void {
  const norm = normalizarDestino(area, vista)
  const destino = norm.vista ? `#/${norm.area}/${norm.vista}` : `#/${norm.area}`
  if (window.location.hash === destino) return
  window.location.hash = destino
}

export function useRota(): Rota {
  const [rota, setRota] = useState<Rota>(ler)

  useEffect(() => {
    const aoMudar = () => setRota(ler())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  return rota
}
