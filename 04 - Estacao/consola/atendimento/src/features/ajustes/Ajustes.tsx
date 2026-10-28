/**
 * Ajustes: leitura do sistema de atendimento.
 *
 * Nao ha mais publicacao nem integracoes externas. O que sobra e o estado
 * que ajuda a operar o dia: volume da fila, horas por dia e versao do hub.
 */

import type { AtendimentoStatus } from '../../types/api'
import { ModuloAparencia } from '../../lib/ModuloAparencia'

export function Ajustes({ status }: { status?: AtendimentoStatus }) {
  const itens = [
    { rotulo: 'Em aberto', valor: status?.abertos ?? 0 },
    { rotulo: 'A falar', valor: status?.vencidos ?? 0, alerta: (status?.vencidos ?? 0) > 0 },
    { rotulo: 'Sessoes hoje', valor: status?.sessoes_hoje ?? 0 },
    { rotulo: 'A agendar', valor: status?.a_agendar ?? 0, alerta: (status?.a_agendar ?? 0) > 0 },
    { rotulo: 'Retoques', valor: status?.retoques ?? 0, alerta: (status?.retoques ?? 0) > 0 },
  ]

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-3 p-4">
      <h1 className="text-[17px] font-semibold">Ajustes</h1>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <h2 className="mb-1 font-semibold">Sistema</h2>
        <p className="mb-3 text-[12px] text-muted">
          Estado atual do atendimento no hub. Os numeros seguem o mesmo
          contrato da tela Hoje.
        </p>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {itens.map((item) => (
            <div
              key={item.rotulo}
              className="rounded-[9px] border border-line bg-panel2 px-3 py-2"
            >
              <div className="text-[11px] text-muted">{item.rotulo}</div>
              <div
                className={`text-[17px] font-semibold tabular-nums ${
                  item.alerta ? 'text-warn' : 'text-txt'
                }`}
              >
                {item.valor}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-[12px] text-muted">
          <span>
            Horas por dia:{' '}
            <b className="text-txt tabular-nums">{status?.horas_por_dia ?? 0}h</b>
          </span>
          <span>
            Versao: <b className="text-txt">{status?.versao ?? '--'}</b>
          </span>
        </div>
      </section>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <h2 className="mb-1 font-semibold">Atendimento</h2>
        <p className="text-[12px] text-muted">
          Este painel cobre clientes, agenda, financeiro e mensagens. O envio
          de mensagem abre o WhatsApp ou o perfil, e o registo fica na
          timeline do cliente.
        </p>
      </section>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <h2 className="mb-1 font-semibold">Aparência & Tema</h2>
        <p className="mb-3 text-[12px] text-muted">
          Personalização de temas escuros, contraste e acento de cor da Estação Raven (sincronizado globalmente).
        </p>
        <ModuloAparencia />
      </section>
    </div>
  )
}
