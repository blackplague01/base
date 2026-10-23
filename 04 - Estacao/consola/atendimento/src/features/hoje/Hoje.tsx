/**
 * Hoje: o que fazer agora.
 *
 * Nao e um resumo do sistema -- e uma fila de trabalho. Cada bloco responde
 * a uma pergunta com uma acao atras: com quem falar, o que tatua hoje e o
 * que esta parado.
 */

import { AlertTriangle, CalendarDays, MessageCircle, RotateCcw } from 'lucide-react'
import { useClientes } from '../clientes/useClientes'
import { useAgenda } from '../agenda/useAgenda'
import { usePalacioDia } from '../agenda/usePalacio'
import { diaCurto, hoje, quando } from '../../lib/format'
import { navegar } from '../../shell/useRota'
import type { Cliente, Sessao } from '../../types/api'

export function Hoje() {
  const clientes = useClientes()
  const agenda = useAgenda({ vista: 'dia', referencia: hoje() })

  const fichas = clientes.data?.clientes ?? []
  const porId = new Map(fichas.map((c) => [c.id, c]))

  const vencidos = (clientes.data?.vencidos ?? [])
    .map((id) => porId.get(id))
    .filter((c): c is Cliente => !!c)

  const sessoesHoje = agenda.data?.dia?.sessoes ?? []
  const aAgendar = agenda.data?.a_agendar ?? []
  const retoques = agenda.data?.retoques ?? []

  const palacio = usePalacioDia(hoje())
  const tarefasPalacio = (palacio.data?.dia?.tarefas ?? []).filter(
    (t) => !t.feito && !t.atrasado,
  )
  const obrigacoesPalacio = (palacio.data?.dia?.obrigacoes ?? []).filter(
    (o) => !o.feito && !o.atrasado,
  )
  const atrasadosPalacio = palacio.data?.atrasados ?? []

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-3 p-4">
      <header className="flex items-baseline gap-3">
        <h1 className="text-[17px] font-semibold">Hoje</h1>
        <span className="text-[12px] text-muted">
          {new Date().toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
          })}
        </span>
      </header>

      <Bloco
        titulo="Para falar"
        icone={<MessageCircle size={14} />}
        cor="var(--color-warn)"
        vazio="ninguem vencido — sua fila esta limpa"
        acao={() => navegar('clientes', 'lista')}
        rotuloAcao="ver clientes"
      >
        {vencidos.map((c) => (
          <Linha
            key={c.id}
            titulo={c.nome}
            detalhe={`${c.proxima_acao || 'falar'} · venceu ${quando(c.proxima_acao_em)}`}
            destaque
            aoClicar={() => navegar('clientes', 'lista')}
          />
        ))}
      </Bloco>

      {atrasadosPalacio.length > 0 && (
        <Bloco
          titulo="Palácio atrasado"
          icone={<AlertTriangle size={14} />}
          cor="var(--color-err)"
          vazio=""
          acao={() => navegar('agenda')}
          rotuloAcao="abrir agenda"
        >
          {atrasadosPalacio.map((item) => (
            <Linha
              key={item.id}
              titulo={item.texto}
              detalhe={`prazo ${item.prazo} · atrasada há ${item.dias_atraso}d`}
              destaque
            />
          ))}
        </Bloco>
      )}

      <Bloco
        titulo="Sessoes de hoje"
        icone={<CalendarDays size={14} />}
        cor="var(--color-cat-violet)"
        vazio="nenhuma sessao marcada para hoje"
        acao={() => navegar('agenda')}
        rotuloAcao="abrir agenda"
      >
        {sessoesHoje.map((s) => (
          <Linha
            key={s.id}
            titulo={porId.get(s.cliente_id)?.nome ?? `cliente #${s.cliente_id}`}
            detalhe={detalheSessao(s)}
          />
        ))}
      </Bloco>

      <Bloco
        titulo="Palácio"
        icone={<CalendarDays size={14} />}
        cor="var(--color-cat-teal)"
        vazio="sem tarefas do palácio hoje"
        acao={() => navegar('agenda')}
        rotuloAcao="abrir agenda"
      >
        {obrigacoesPalacio.map((o) => (
          <Linha
            key={`o${o.id}`}
            titulo={o.texto}
            detalhe={`${o.hora || '--:--'} · obrigação`}
            destaque
          />
        ))}
        {tarefasPalacio.map((t) => (
          <Linha
            key={`t${t.id}`}
            titulo={t.texto}
            detalhe={`${t.prioridade} · ${t.materia || 'tarefa'}`}
          />
        ))}
      </Bloco>

      {aAgendar.length > 0 && (
        <Bloco
          titulo="Pagou e nao tem data"
          icone={<CalendarDays size={14} />}
          cor="var(--color-warn)"
          vazio=""
          acao={() => navegar('agenda')}
          rotuloAcao="agendar"
        >
          {aAgendar.map((c) => (
            <Linha
              key={c.cliente_id}
              titulo={c.nome}
              detalhe={`${c.situacao} · ${c.valor_pago || c.valor_total || 'sem valor anotado'}`}
              destaque
            />
          ))}
        </Bloco>
      )}

      {retoques.length > 0 && (
        <Bloco
          titulo="Retoques vencidos"
          icone={<RotateCcw size={14} />}
          cor="var(--color-cat-teal)"
          vazio=""
          acao={() => navegar('agenda')}
          rotuloAcao="ver agenda"
        >
          {retoques.map((r) => (
            <Linha
              key={r.sessao_id}
              titulo={r.nome}
              detalhe={`tatuou em ${diaCurto(r.dia)} — retoque de ${Math.round(r.duracao_min / 60)}h`}
            />
          ))}
        </Bloco>
      )}
    </div>
  )
}

function detalheSessao(s: Sessao): string {
  const partes = [s.hora || `${s.ordem}o do dia`, `${s.horas}h`]
  if (s.descricao) partes.push(s.descricao)
  if (s.status === 'sinal_pago') partes.push('sinal ok')
  else if (s.status === 'retoque') partes.push('retoque')
  return partes.join(' · ')
}

function Bloco({
  titulo,
  icone,
  cor,
  vazio,
  acao,
  rotuloAcao,
  children,
}: {
  titulo: string
  icone: React.ReactNode
  cor: string
  vazio: string
  acao?: () => void
  rotuloAcao?: string
  children: React.ReactNode
}) {
  const itens = Array.isArray(children) ? children : [children]
  const vazioDeVerdade = itens.flat().filter(Boolean).length === 0

  return (
    <section className="rounded-[12px] border border-line bg-panel">
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2">
        <span style={{ color: cor }}>{icone}</span>
        <span className="font-semibold">{titulo}</span>
        {acao && (
          <button
            type="button"
            onClick={acao}
            className="ml-auto text-[11px] text-muted hover:text-txt"
          >
            {rotuloAcao}
          </button>
        )}
      </header>
      <div className="flex flex-col">
        {vazioDeVerdade ? (
          <p className="px-3.5 py-3 text-[12px] text-muted">{vazio || 'nada por aqui'}</p>
        ) : (
          children
        )}
      </div>
    </section>
  )
}

function Linha({
  titulo,
  detalhe,
  destaque,
  aoClicar,
}: {
  titulo: string
  detalhe: string
  destaque?: boolean
  aoClicar?: () => void
}) {
  return (
    <button
      type="button"
      onClick={aoClicar}
      disabled={!aoClicar}
      className="flex items-baseline gap-3 border-b border-line/60 px-3.5 py-2 text-left last:border-b-0 enabled:hover:bg-panel2"
    >
      <span className="truncar font-medium" title={titulo}>
        {titulo}
      </span>
      <span className={`truncar text-[12px] ${destaque ? 'text-warn' : 'text-muted'}`} title={detalhe}>
        {detalhe}
      </span>
    </button>
  )
}
