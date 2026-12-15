import { Suspense, lazy, useEffect, useState } from 'react'
import { Sidebar } from './shell/Sidebar'
import { BottomNav } from './shell/BottomNav'
import { Topbar } from './shell/Topbar'
import { PortaoToken } from './shell/PortaoToken'
import { BuscaGlobalModal } from './shell/BuscaGlobalModal'
import { navegar, useRota } from './shell/useRota'
import { useStatus } from './shell/useStatus'
import { ApiError, tokenDoPainel } from './lib/api'
import { useClientes } from './features/clientes/useClientes'
import { Hoje } from './features/hoje/Hoje'
import { usePainelMercurio } from './features/mercurio/ponteMercurio'
import { usePreferenciasPainel } from './features/hoje/preferenciasHoje'
import { useMonitorSomGlobal } from './lib/useMonitorSomGlobal'

const Clientes = lazy(() =>
  import('./features/clientes/Clientes').then((m) => ({ default: m.Clientes })),
)
const Palco = lazy(() =>
  import('./features/palco/Palco').then((m) => ({ default: m.Palco })),
)
const Mesa = lazy(() =>
  import('./features/mesa/Mesa').then((m) => ({ default: m.Mesa })),
)
const Dia = lazy(() =>
  import('./features/dia/Dia').then((m) => ({ default: m.Dia })),
)
const Sistema = lazy(() =>
  import('./features/sistema/Sistema').then((m) => ({ default: m.Sistema })),
)

/**
 * A casca: navegacao constante (lateral no desktop, inferior no celular),
 * estado global no topo, e a area ativa no meio. Nenhuma tela sabe de
 * navegacao -- elas so existem.
 */
export default function App() {
  const rota = useRota()
  const status = useStatus()
  const clientes = useClientes()
  const mercurio = usePainelMercurio()
  const [buscaAberta, setBuscaAberta] = useState(false)
  usePreferenciasPainel()
  useMonitorSomGlobal(mercurio.data)

  useEffect(() => {
    const aoTecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setBuscaAberta((v) => !v)
      }
    }
    window.addEventListener('keydown', aoTecla)
    return () => window.removeEventListener('keydown', aoTecla)
  }, [])

  // O portao so aparece quando o acesso remoto esta ligado e falta a
  // credencial. No uso local (127.0.0.1, sem panel_token) isso nunca ocorre.
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1'
  const local = ['127.0.0.1', 'localhost', '::1'].includes(hostname)
  const erroAuth =
    (status.error instanceof ApiError && status.error.status === 401) ||
    (clientes.error instanceof ApiError && clientes.error.status === 401) ||
    (mercurio.error instanceof ApiError && mercurio.error.status === 401)
  const precisaToken = erroAuth || (!local && !tokenDoPainel())

  if (precisaToken) {
    return (
      <PortaoToken
        carregando={status.isFetching || clientes.isFetching}
        erro={erroAuth}
        aoEntrar={() => {
          status.refetch()
          clientes.refetch()
          mercurio.refetch()
        }}
      />
    )
  }

  const urgentesLista = mercurio.data?.urgentes_lista ?? []
  const urgentesCount = mercurio.data?.urgentes_abertos ?? urgentesLista.filter((u) => !u.resolvido).length
  const destaqueUrgente = (() => {
    for (const u of urgentesLista) {
      if (!u.resolvido) return u
      const abertaFilha = (u._thread_pecas ?? []).find((p) => !p.resolvido)
      if (abertaFilha) return abertaFilha
    }
    return null
  })()

  const badges = {
    hoje: status.data?.vencidos ?? clientes.data?.vencidos_total ?? 0,
    clientes: status.data?.abertos ?? clientes.data?.abertos ?? 0,
    palacio: status.data?.palacio_atrasados ?? 0,
    mercurio:
      urgentesCount +
      (mercurio.data?.pendentes_mercurio ?? 0) +
      (mercurio.data?.leads_drive_pendentes ? 1 : 0),
  }

  const recarregar = () => {
    status.refetch()
    clientes.refetch()
  }

  return (
    <div className="flex h-full">
      <div className="hidden md:flex">
        <Sidebar badges={badges} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          status={status.data}
          carregando={status.isFetching}
          aoRecarregar={recarregar}
          aoAbrirBusca={() => setBuscaAberta(true)}
          urgentes={urgentesCount}
        />

        {destaqueUrgente && rota.area !== 'mesa' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-err/40 bg-err/10 px-4 py-2 text-[12px]">
            <div className="min-w-0 flex-1">
              <span className="mr-2 rounded bg-err px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                {destaqueUrgente.prioridade || 'urgente'}
              </span>
              <b className="text-txt">{destaqueUrgente.de}: {destaqueUrgente.assunto}</b>
              {destaqueUrgente.acao_requerida && (
                <span className="ml-2 text-warn">— Ação: {destaqueUrgente.acao_requerida}</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => navegar('mesa')}
              className="shrink-0 rounded-[7px] bg-err px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
            >
              Abrir {urgentesCount > 1 ? `(${urgentesCount})` : 'chamado'}
            </button>
          </div>
        )}

        <main className="min-h-0 flex-1 overflow-y-auto">
          <Suspense fallback={<div className="p-6 text-[13px] text-muted">Carregando...</div>}>
            {rota.area === 'hoje' && <Hoje aoAbrirBusca={() => setBuscaAberta(true)} />}
            {rota.area === 'clientes' && <Clientes vista={rota.vista || 'lista'} />}
            {rota.area === 'palco' && <Palco />}
            {rota.area === 'mesa' && <Mesa aoAtualizarClientes={recarregar} />}
            {rota.area === 'dia' && <Dia />}
            {rota.area === 'sistema' && (
              <Sistema
                vista={rota.vista || 'ajustes'}
                status={status.data}
                aoAtualizarClientes={recarregar}
              />
            )}
          </Suspense>
        </main>

        <BottomNav badges={badges} />
      </div>

      <BuscaGlobalModal aberto={buscaAberta} aoFechar={() => setBuscaAberta(false)} />
    </div>
  )
}
