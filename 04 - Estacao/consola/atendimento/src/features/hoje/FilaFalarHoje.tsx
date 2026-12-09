import { useState } from 'react'
import { AtSign, CalendarClock, MessageCircle, UserRound } from 'lucide-react'
import { quando } from '../../lib/format'
import { navegar } from '../../shell/useRota'
import type { CanalMensagem, Cliente } from '../../types/api'
import { useEnviarMensagem, useSalvarCliente } from '../clientes/useClientes'

interface FilaFalarProps {
  vencidos: Cliente[]
  diasAdiarPadrao: number
  compacto?: boolean
  aoAbrirCliente: (c: Cliente) => void
}

function proximaDataIso(dias: number): string {
  const d = new Date()
  d.setDate(d.getDate() + Math.max(1, dias))
  d.setHours(10, 0, 0, 0)
  return d.toISOString()
}

export function FilaFalarHoje({
  vencidos,
  diasAdiarPadrao,
  compacto,
  aoAbrirCliente,
}: FilaFalarProps) {
  const enviar = useEnviarMensagem()
  const salvar = useSalvarCliente()
  const [erro, setErro] = useState('')
  const [ocupadoId, setOcupadoId] = useState<number | null>(null)

  const dispararMensagem = (cliente: Cliente, canal: CanalMensagem) => {
    setErro('')
    setOcupadoId(cliente.id)
    enviar.mutate(
      { cliente_id: cliente.id, canal, ato: 'reabordagem' },
      {
        onSuccess: (res) => {
          setOcupadoId(null)
          if (res.url) {
            window.open(res.url, '_blank', 'noopener,noreferrer')
          }
        },
        onError: (e) => {
          setOcupadoId(null)
          setErro(e instanceof Error ? e.message : 'erro ao abrir contato')
        },
      },
    )
  }

  const adiarContato = (cliente: Cliente, dias: number) => {
    setErro('')
    setOcupadoId(cliente.id)
    salvar.mutate(
      {
        id: cliente.id,
        dados: {
          nome: cliente.nome,
          proxima_acao: cliente.proxima_acao || 'mensagem',
          proxima_acao_em: proximaDataIso(dias),
        },
      },
      {
        onSuccess: () => setOcupadoId(null),
        onError: (e) => {
          setOcupadoId(null)
          setErro(e instanceof Error ? e.message : 'erro ao adiar')
        },
      },
    )
  }

  return (
    <section
      id="hoje-bloco-falar"
      className="rounded-[12px] border border-line bg-panel"
    >
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <span className="text-warn">
          <MessageCircle size={14} />
        </span>
        <span className="font-semibold">Para falar</span>
        <span className="rounded-full bg-warn/15 px-2 py-0.5 text-[11px] tabular-nums text-warn">
          {vencidos.length}
        </span>
        <button
          type="button"
          onClick={() => navegar('clientes', 'lista')}
          className="ml-auto text-[11px] text-muted hover:text-txt"
        >
          abrir lista
        </button>
      </header>

      {erro && (
        <div className="border-b border-err/30 bg-err/10 px-3.5 py-1.5 text-[11px] text-err">
          {erro}
        </div>
      )}

      {vencidos.length === 0 ? (
        <p className="px-3.5 py-3 text-[12px] text-muted">
          ninguém vencido — sua fila de reabordagem está limpa.
        </p>
      ) : (
        <div className="flex flex-col divide-y divide-line/60">
          {vencidos.map((c) => {
            const emAcao = ocupadoId === c.id
            const temWhats = Boolean(c.whats?.trim())
            const temIg = Boolean(c.instagram?.trim())
            return (
              <div
                key={c.id}
                className={`flex flex-wrap items-center justify-between gap-2 px-3.5 ${
                  compacto ? 'py-2' : 'py-2.5'
                }`}
              >
                <button
                  type="button"
                  onClick={() => aoAbrirCliente(c)}
                  className="min-w-0 flex-1 text-left hover:opacity-85"
                >
                  <div className="flex items-center gap-2">
                    <span className="truncar font-medium text-txt" title={c.nome}>
                      {c.nome}
                    </span>
                    <span className="shrink-0 rounded bg-panel2 px-1.5 py-0.5 text-[10px] text-muted">
                      {c.situacao}
                    </span>
                  </div>
                  <div className="truncar mt-0.5 text-[11px] text-warn">
                    {c.proxima_acao || 'falar'} · venceu {quando(c.proxima_acao_em)}
                    {c.instagram ? ` · @${c.instagram}` : ''}
                  </div>
                </button>

                <div className="flex shrink-0 flex-wrap items-center gap-1">
                  {temWhats && (
                    <button
                      type="button"
                      disabled={emAcao}
                      onClick={() => dispararMensagem(c, 'whatsapp')}
                      className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-ok/40 bg-ok/10 px-2 py-1 text-[11px] font-medium text-ok hover:bg-ok/20 disabled:opacity-50"
                      title="Abrir WhatsApp com rascunho"
                    >
                      <MessageCircle size={12} />
                      <span>Whats</span>
                    </button>
                  )}
                  {temIg && (
                    <button
                      type="button"
                      disabled={emAcao}
                      onClick={() => dispararMensagem(c, 'instagram')}
                      className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-cat-rose/40 bg-cat-rose/10 px-2 py-1 text-[11px] font-medium text-cat-rose hover:bg-cat-rose/20 disabled:opacity-50"
                      title="Abrir perfil do Instagram e registrar toque"
                    >
                      <AtSign size={12} />
                      <span>IG</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={emAcao}
                    onClick={() => adiarContato(c, diasAdiarPadrao)}
                    className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[11px] text-muted hover:border-accent hover:text-txt disabled:opacity-50"
                    title={`Adiar próxima ação em +${diasAdiarPadrao}d`}
                  >
                    <CalendarClock size={12} />
                    <span>+{diasAdiarPadrao}d</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => aoAbrirCliente(c)}
                    className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-line px-2 py-1 text-[11px] text-muted hover:border-accent hover:text-txt"
                    title="Abrir ficha completa"
                  >
                    <UserRound size={12} />
                    <span className="hidden sm:inline">Ficha</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
