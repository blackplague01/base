import { ArrowDown, ArrowUp, Eye, EyeOff, RotateCcw, X } from 'lucide-react'
import {
  ROTULOS_BLOCOS,
  type BlocoHojeId,
  type ColunaBloco,
  type PreferenciasHoje,
} from './preferenciasHoje'

interface DrawerProps {
  aberto: boolean
  prefs: PreferenciasHoje
  sincronizando: boolean
  atualizadoEm: string
  aoAtualizar: (
    proxima: Partial<PreferenciasHoje> | ((atual: PreferenciasHoje) => PreferenciasHoje),
  ) => void
  aoRestaurar: () => void
  aoFechar: () => void
}

export function PersonalizarHojeDrawer({
  aberto,
  prefs,
  sincronizando,
  atualizadoEm,
  aoAtualizar,
  aoRestaurar,
  aoFechar,
}: DrawerProps) {
  if (!aberto) return null

  const moverBloco = (idx: number, dir: -1 | 1) => {
    const alvo = idx + dir
    if (alvo < 0 || alvo >= prefs.ordem_blocos.length) return
    const copia = [...prefs.ordem_blocos]
    const [item] = copia.splice(idx, 1)
    copia.splice(alvo, 0, item)
    aoAtualizar({ ordem_blocos: copia })
  }

  const alternarOculto = (id: BlocoHojeId) => {
    const jaOculto = prefs.ocultos.includes(id)
    aoAtualizar({
      ocultos: jaOculto
        ? prefs.ocultos.filter((x) => x !== id)
        : [...prefs.ocultos, id],
    })
  }

  const BLOCOS_ESQUERDA_PADRAO = new Set<BlocoHojeId>([
    'urgencias', 'publicacoes', 'falar', 'lembretes', 'sessoes', 'agendar',
  ])
  const colunaDe = (id: BlocoHojeId): ColunaBloco => {
    const salvo = prefs.colunas?.[id]
    if (salvo) return salvo
    return BLOCOS_ESQUERDA_PADRAO.has(id) ? 'esquerda' : 'direita'
  }
  const alternarColuna = (id: BlocoHojeId) => {
    const atual = colunaDe(id)
    const proxima: ColunaBloco = atual === 'esquerda' ? 'direita' : 'esquerda'
    aoAtualizar({ colunas: { ...prefs.colunas, [id]: proxima } })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar()
      }}
    >
      <aside className="safe-area-bottom flex h-full w-full max-w-[390px] flex-col border-l border-line bg-panel shadow-2xl">
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <h2 className="text-[15px] font-semibold text-txt">Personalizar Hoje</h2>
            <p className="text-[11px] text-muted">
              {sincronizando
                ? 'Sincronizando PC, Mobile e iPad...'
                : atualizadoEm
                  ? 'Sincronizado entre PC, Mobile e iPad'
                  : 'Preferências do painel'}
            </p>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            className="touch-alvo rounded-[8px] border border-line p-1.5 text-muted hover:border-accent hover:text-txt"
            aria-label="Fechar"
          >
            <X size={15} />
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 text-[12px]">
          <div className="flex flex-col gap-2 rounded-[10px] border border-line bg-panel2/50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Disposição & Tela
            </div>

            <label className="flex items-center justify-between gap-2">
              <span>Layout no desktop / iPad</span>
              <select
                value={prefs.layout}
                onChange={(e) =>
                  aoAtualizar({ layout: e.target.value === 'focado' ? 'focado' : 'colunas' })
                }
                className="input w-[150px]"
              >
                <option value="colunas">2 Colunas (Mesa)</option>
                <option value="focado">1 Coluna (Focado)</option>
              </select>
            </label>

            <label className="flex items-center justify-between gap-2">
              <span>Densidade dos cartões</span>
              <select
                value={prefs.densidade}
                onChange={(e) =>
                  aoAtualizar({
                    densidade: e.target.value === 'compacta' ? 'compacta' : 'confortavel',
                  })
                }
                className="input w-[150px]"
              >
                <option value="confortavel">Confortável</option>
                <option value="compacta">Compacta</option>
              </select>
            </label>

            <label className="flex items-center justify-between gap-2">
              <span>Menu lateral no iPad</span>
              <select
                value={prefs.sidebar_ipad}
                onChange={(e) =>
                  aoAtualizar({
                    sidebar_ipad: e.target.value === 'expandida' ? 'expandida' : 'compacta',
                  })
                }
                className="input w-[150px]"
              >
                <option value="compacta">Compacto (ícones)</option>
                <option value="expandida">Expandido</option>
              </select>
            </label>
          </div>

          <div className="flex flex-col gap-2 rounded-[10px] border border-line bg-panel2/50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Ritmo do Marcus
            </div>

            <label className="flex items-center justify-between gap-2">
              <span>Meta diária de contatos</span>
              <input
                type="number"
                min={1}
                max={50}
                value={prefs.meta_contatos_dia}
                onChange={(e) =>
                  aoAtualizar({ meta_contatos_dia: Number(e.target.value) || 5 })
                }
                className="input w-[88px] text-right tabular-nums"
              />
            </label>

            <label className="flex items-center justify-between gap-2">
              <span>Adiar contato rápido (dias)</span>
              <input
                type="number"
                min={1}
                max={30}
                value={prefs.dias_adiar_padrao}
                onChange={(e) =>
                  aoAtualizar({ dias_adiar_padrao: Number(e.target.value) || 2 })
                }
                className="input w-[88px] text-right tabular-nums"
              />
            </label>

            <label className="flex items-center justify-between gap-2">
              <span>Recolher atrasados acima de</span>
              <input
                type="number"
                min={0}
                max={20}
                value={prefs.recolher_atrasados_apos}
                onChange={(e) =>
                  aoAtualizar({ recolher_atrasados_apos: Number(e.target.value) || 0 })
                }
                className="input w-[88px] text-right tabular-nums"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-2 pt-1">
              <span>Ocultar blocos vazios</span>
              <input
                type="checkbox"
                checked={prefs.ocultar_vazios}
                onChange={(e) => aoAtualizar({ ocultar_vazios: e.target.checked })}
              />
            </label>
          </div>

          <div className="flex flex-col gap-1.5 rounded-[10px] border border-line bg-panel2/50 p-3">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Ordem e Visibilidade dos Blocos
            </div>
            {prefs.ordem_blocos.map((id, idx) => {
              const oculto = prefs.ocultos.includes(id)
              const coluna = colunaDe(id)
              return (
                <div
                  key={id}
                  className={`flex items-center justify-between gap-2 rounded-[8px] border border-line px-2.5 py-1.5 ${
                    oculto ? 'bg-bg/40 opacity-55' : 'bg-panel'
                  }`}
                >
                  <span className="truncar flex-1 text-[12px] text-txt">
                    {ROTULOS_BLOCOS[id]}
                    <span className="ml-1.5 text-[9px] font-medium uppercase tracking-wider text-muted">
                      · {coluna}
                    </span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => alternarColuna(id)}
                      className="rounded px-1 py-0.5 text-[9px] font-medium text-muted hover:text-txt"
                      title={coluna === 'esquerda' ? 'Mover para a direita' : 'Mover para a esquerda'}
                    >
                      {coluna === 'esquerda' ? '◧' : '◨'}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moverBloco(idx, -1)}
                      className="rounded p-1 text-muted hover:text-txt disabled:opacity-30"
                      title="Subir"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === prefs.ordem_blocos.length - 1}
                      onClick={() => moverBloco(idx, 1)}
                      className="rounded p-1 text-muted hover:text-txt disabled:opacity-30"
                      title="Descer"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => alternarOculto(id)}
                      className="rounded p-1 text-muted hover:text-accent"
                      title={oculto ? 'Mostrar bloco' : 'Ocultar bloco'}
                    >
                      {oculto ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <footer className="flex items-center justify-between border-t border-line px-4 py-3">
          <button
            type="button"
            onClick={aoRestaurar}
            className="touch-alvo inline-flex items-center gap-1.5 rounded-[8px] border border-line px-3 py-1.5 text-[12px] text-muted hover:border-accent hover:text-txt"
          >
            <RotateCcw size={12} />
            <span>Restaurar padrão</span>
          </button>
          <button
            type="button"
            onClick={aoFechar}
            className="touch-alvo rounded-[8px] bg-accent px-4 py-1.5 text-[12px] font-semibold text-bg"
          >
            Concluir
          </button>
        </footer>
      </aside>
    </div>
  )
}
