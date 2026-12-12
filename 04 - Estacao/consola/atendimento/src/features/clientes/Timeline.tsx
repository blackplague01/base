/**
 * Timeline da ficha: o caminho percorrido, nao so o estado atual.
 *
 * Sem isso, "aguardando resposta" e uma caixa cega -- nao se sabe quando a
 * mensagem saiu nem se ja saiu duas vezes. O medo real da reabordagem nao e
 * mandar a mensagem ruim: e mandar a mesma de novo para quem ja respondeu.
 */

import { useState } from 'react'
import { Send } from 'lucide-react'
import { useInteracoes, useRegistrarInteracao } from './useClientes'
import { dataHora } from '../../lib/format'
import type { Interacao } from '../../types/api'

const ROTULO: Record<string, string> = {
  mensagem: 'mensagem',
  orcamento: 'orçamento',
  esboco: 'esboço',
  sessao: 'sessão',
  retoque: 'retoque',
  pagamento: 'pagamento',
  nota: 'nota',
  mudanca: 'mudança',
}

export function Timeline({ clienteId }: { clienteId: number }) {
  const { data, isLoading } = useInteracoes(clienteId)
  const registrar = useRegistrarInteracao()

  const [tipo, setTipo] = useState('mensagem')
  const [canal, setCanal] = useState('whatsapp')
  const [texto, setTexto] = useState('')

  const enviar = () => {
    if (!texto.trim() && tipo !== 'nota') return
    registrar.mutate(
      { cliente_id: clienteId, tipo, canal, direcao: 'saiu', texto: texto.trim() },
      { onSuccess: () => setTexto('') },
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-1.5">
        <select className="input w-[120px]" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          {Object.entries(ROTULO).map(([id, r]) => (
            <option key={id} value={id}>{r}</option>
          ))}
        </select>
        <select className="input w-[110px]" value={canal} onChange={(e) => setCanal(e.target.value)}>
          <option value="whatsapp">WhatsApp</option>
          <option value="instagram">Instagram</option>
          <option value="presencial">Presencial</option>
          <option value="telefone">Telefone</option>
        </select>
        <input
          className="input flex-1"
          placeholder="o que aconteceu…"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && enviar()}
        />
        <button
          type="button"
          onClick={enviar}
          disabled={registrar.isPending || (!texto.trim() && tipo !== 'nota')}
          className="shrink-0 rounded-[8px] bg-accent px-2.5 py-1.5 text-white disabled:opacity-50"
          aria-label="Registrar na timeline"
        >
          <Send size={14} />
        </button>
      </div>

      {registrar.error && <p className="text-[12px] text-err">{String(registrar.error)}</p>}

      {isLoading && <p className="text-[12px] text-muted">Carregando histórico…</p>}

      {data && data.length === 0 && (
        <p className="rounded-[8px] border border-line bg-panel2 px-3 py-2 text-[12px] text-muted">
          Nenhum registro ainda. O primeiro toque começa o histórico.
        </p>
      )}

      {data && data.length > 0 && (
        <ol className="flex flex-col">
          {data.map((i) => (
            <Item key={i.id} i={i} />
          ))}
        </ol>
      )}
    </div>
  )
}

function Item({ i }: { i: Interacao }) {
  const mudanca = i.tipo === 'mudanca'
  return (
    <li className="flex items-start gap-2.5 border-l-2 border-line py-1.5 pl-3">
      <span className="mt-[3px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: mudanca ? 'var(--color-accent)' : 'var(--color-cat-teal)' }} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <b className="text-[12px]">{ROTULO[i.tipo] ?? i.tipo}</b>
          {i.canal && <span className="text-[11px] text-muted">{i.canal}</span>}
          {i.direcao === 'chegou' && <span className="text-[11px] text-ok">recebido</span>}
          {i.direcao === 'saiu' && <span className="text-[11px] text-accent">enviado · cota</span>}
          {i.direcao === 'pendente' && (
            <span className="text-[11px] font-semibold text-warn">pendente (cota)</span>
          )}
          {i.direcao === 'cancelada' && (
            <span className="text-[11px] text-muted">cancelada · não enviada</span>
          )}
          <span className="ml-auto shrink-0 text-[11px] text-muted">{dataHora(i.quando)}</span>
        </span>
        {mudanca ? (
          <span className="text-[12px] text-muted">
            {i.situacao_antes || '—'} → <b className="text-txt">{i.situacao_depois}</b>
          </span>
        ) : (
          i.texto && <span className="block text-[12px] text-muted">{i.texto}</span>
        )}
      </span>
    </li>
  )
}
