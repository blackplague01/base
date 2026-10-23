import { Sidebar } from './shell/Sidebar'
import { BottomNav } from './shell/BottomNav'
import { Topbar } from './shell/Topbar'
import { PortaoToken } from './shell/PortaoToken'
import { useRota } from './shell/useRota'
import { useStatus } from './shell/useStatus'
import { ApiError, tokenDoPainel } from './lib/api'
import { useClientes } from './features/clientes/useClientes'
import { Hoje } from './features/hoje/Hoje'
import { Agenda } from './features/agenda/Agenda'
import { Clientes } from './features/clientes/Clientes'
import { Ajustes } from './features/ajustes/Ajustes'

/**
 * A casca: navegacao constante (lateral no desktop, inferior no celular),
 * estado global no topo, e a area ativa no meio. Nenhuma tela sabe de
 * navegacao -- elas so existem.
 */
export default function App() {
  const rota = useRota()
  const status = useStatus()
  const clientes = useClientes()

  // O portao so aparece quando o acesso remoto esta ligado e falta a
  // credencial. No uso local (127.0.0.1, sem panel_token) isso nunca ocorre.
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1'
  const local = ['127.0.0.1', 'localhost', '::1'].includes(hostname)
  const precisaToken =
    (status.error instanceof ApiError && status.error.status === 401) ||
    (clientes.error instanceof ApiError && clientes.error.status === 401) ||
    (!local && !tokenDoPainel())

  if (precisaToken) {
    return (
      <PortaoToken
        aoEntrar={() => {
          status.refetch()
          clientes.refetch()
        }}
      />
    )
  }

  const badges = {
    hoje: status.data?.vencidos ?? clientes.data?.vencidos_total ?? 0,
    clientes: status.data?.abertos ?? clientes.data?.abertos ?? 0,
    palacio: status.data?.palacio_atrasados ?? 0,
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
        />

        <main className="min-h-0 flex-1 overflow-y-auto">
          {rota.area === 'hoje' && <Hoje />}
          {rota.area === 'agenda' && <Agenda />}
          {rota.area === 'clientes' && <Clientes vista={rota.vista || 'lista'} />}
          {rota.area === 'ajustes' && <Ajustes status={status.data} />}
        </main>

        <BottomNav badges={badges} />
      </div>
    </div>
  )
}
