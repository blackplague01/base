import { Trash2 } from 'lucide-react'
import { Fragment } from 'react'
import type { DebugArteItem, DebugArtesGrupo } from '../mercurio/ponteMercurio'
import {
  CABECALHO_LINHA_AVULSA,
  ORDEM_ESTADO_ARTE,
  chaveItem,
  classeTipoPilha,
  ehFundoOuTextura,
  estadoArteDe,
  fundoArte,
  ordemSecaoPilha,
  pluralCartas,
  rotuloEstadoArte,
  rotuloTipoPilha,
  secaoDePilha,
  tipoDaPilha,
  type PilhaView,
} from './arteUtils'
import { ThumbImg } from './ThumbImg'

interface PilhasViewProps {
  pilhas: PilhaView[]
  subpilhas: PilhaView[]
  listaAvulsas: DebugArteItem[]
  itens: DebugArteItem[]
  grupos: Record<string, DebugArtesGrupo>
  orgPilhas: 'secoes' | 'espalhadas'
  setOrgPilhas: (v: 'secoes' | 'espalhadas') => void
  filtroPilha: string | null
  setFiltroPilha: (v: string | null) => void
  dragAlvo: string | null
  setDragAlvo: (v: string | null) => void
  onSelecionarPilha: (chave: string) => void
  onAbrirEditor: (it: DebugArteItem) => void
  onCombinarMatrizComFundo: (matriz: DebugArteItem, fundo: DebugArteItem) => void
  onVincularItemAPublicacao: (it: DebugArteItem, palacioId: number) => void
  onVincularPilhaACampanha: (origem: PilhaView, campanhaId: number) => void
  onJuntarPilhas: (chaveOrigem: string, chaveDestino: string) => void
  onAdicionarCardAPilhaManual: (chaveCard: string, rotuloPilha: string, nomeCard: string) => void
  onLargarSobre: (e: React.DragEvent, destinoItem?: DebugArteItem) => void
  onIniciarArrasto: (e: React.DragEvent, it: DebugArteItem) => void
  onExcluirPilha?: (p: PilhaView) => void
  onLimparPlanejadas?: (alvos: PilhaView[]) => void
  onApagarItem?: (it: DebugArteItem) => Promise<boolean>
}

export function PilhasView({
  pilhas,
  subpilhas,
  listaAvulsas,
  itens,
  grupos,
  orgPilhas,
  setOrgPilhas,
  filtroPilha,
  setFiltroPilha,
  dragAlvo,
  setDragAlvo,
  onSelecionarPilha,
  onAbrirEditor,
  onCombinarMatrizComFundo,
  onVincularItemAPublicacao,
  onVincularPilhaACampanha,
  onJuntarPilhas,
  onAdicionarCardAPilhaManual,
  onLargarSobre,
  onIniciarArrasto,
  onExcluirPilha,
  onLimparPlanejadas,
  onApagarItem,
}: PilhasViewProps) {
  const pilhasVisiveis = pilhas.filter((p) => tipoDaPilha(p) !== 'colecao')
  const pilhasOrdenadas =
    orgPilhas === 'secoes'
      ? [...pilhasVisiveis].sort(
          (a, b) =>
            ordemSecaoPilha(tipoDaPilha(a)) - ordemSecaoPilha(tipoDaPilha(b)) ||
            a.rotulo.localeCompare(b.rotulo),
        )
      : pilhasVisiveis

  const linhasAvulsas = filtroPilha
    ? listaAvulsas
    : [...listaAvulsas].sort(
        (a, b) =>
          (ORDEM_ESTADO_ARTE[estadoArteDe(a)] ?? 9) -
            (ORDEM_ESTADO_ARTE[estadoArteDe(b)] ?? 9) || a.nome.localeCompare(b.nome),
      )

  const todasPilhas = [...pilhas, ...subpilhas]
  const podeExcluirPilha = (p: PilhaView) => {
    const tp = tipoDaPilha(p)
    if (tp === 'colecao' || tp === 'campanha') return false
    if ((p.postados ?? 0) > 0) return false
    return (p.palacio_ids?.length ?? 0) > 0 || tp === 'minha'
  }
  const pilhasPlanejadasExcluiveis = pilhasOrdenadas.filter(podeExcluirPilha)
  const todosItens = [...listaAvulsas, ...itens]

  const tratarDropEmCard = (e: React.DragEvent, destinoItem: DebugArteItem) => {
    e.preventDefault()
    setDragAlvo(null)
    const chaveArrastada = e.dataTransfer.getData('text/plain')
    if (!chaveArrastada || chaveArrastada.startsWith('pilha:')) return
    const origem = todosItens.find((x) => chaveItem(x) === chaveArrastada)
    if (origem && chaveItem(origem) !== chaveItem(destinoItem)) {
      const origFundo = ehFundoOuTextura(origem)
      const destFundo = ehFundoOuTextura(destinoItem)
      if (origFundo !== destFundo) {
        const matriz = origFundo ? destinoItem : origem
        const fundo = origFundo ? origem : destinoItem
        onCombinarMatrizComFundo(matriz, fundo)
        return
      }
    }
    onLargarSobre(e, destinoItem)
  }

  return (
    <div className="mt-3 space-y-4">
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h3 className="text-[12px] font-semibold text-txt">Pilhas por categoria</h3>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
            Organizar:
          </span>
          {onLimparPlanejadas && pilhasPlanejadasExcluiveis.length > 0 && (
            <button
              type="button"
              onClick={() => onLimparPlanejadas(pilhasPlanejadasExcluiveis)}
              className="ml-auto inline-flex items-center gap-1 rounded-full border border-err/50 bg-err/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-err transition hover:border-err hover:bg-err/25"
              title="Exclui apenas pilhas planejadas (sem itens publicados). Nunca apaga arquivos nem matrizes."
            >
              <Trash2 className="h-3 w-3" />
              Limpar planejadas ({pilhasPlanejadasExcluiveis.length})
            </button>
          )}
          {(
            [
              ['secoes', 'Por secções'],
              ['espalhadas', 'Espalhadas'],
            ] as const
          ).map(([valor, texto]) => (
            <button
              key={valor}
              type="button"
              onClick={() => setOrgPilhas(valor)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                orgPilhas === valor
                  ? 'border-accent/60 bg-accent/15 text-accent'
                  : 'border-line bg-panel text-muted hover:text-txt'
              }`}
              title={
                valor === 'secoes'
                  ? 'Campanhas, posts/stories/reels e coleções de origem em secções separadas'
                  : 'Todas as pilhas juntas na grelha, sem secções'
              }
            >
              {texto}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {pilhasOrdenadas.map((p, idx, arr) => {
            const tipoP = tipoDaPilha(p)
            const secaoPilha = secaoDePilha(tipoP)
            const mudouSecaoPilha =
              orgPilhas === 'secoes' &&
              (idx === 0 || secaoDePilha(tipoDaPilha(arr[idx - 1])) !== secaoPilha)
            return (
              <Fragment key={p.chave}>
                {mudouSecaoPilha && (
                  <div className="col-span-full mt-1 flex flex-wrap items-baseline gap-x-2 border-b border-line pb-1">
                    <span className="text-[11.5px] font-bold text-txt">{secaoPilha}</span>
                    <span className="text-[10.5px] text-muted">
                      {secaoPilha === 'Campanhas'
                        ? 'pilhas-mãe — arrasta um post/story para dentro ou clica para abrir'
                        : secaoPilha === 'Coleções de origem'
                          ? 'pastas do Drive de onde saem as artes — não são posts'
                          : 'publicações e as tuas pilhas — arrasta para uma campanha para aninhar'}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onSelecionarPilha(p.chave)}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', `pilha:${p.chave}`)
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragAlvo(p.chave)
                  }}
                  onDragLeave={() => setDragAlvo(null)}
                  onDrop={(e) => {
                    const dadosArrasto = e.dataTransfer.getData('text/plain')
                    if (dadosArrasto.startsWith('pilha:')) {
                      e.preventDefault()
                      setDragAlvo(null)
                      const chaveOrig = dadosArrasto.slice('pilha:'.length)
                      const pilhaOrig = todasPilhas.find((x) => x.chave === chaveOrig)
                      if (
                        pilhaOrig &&
                        tipoP === 'campanha' &&
                        p.campanha_id != null &&
                        (pilhaOrig.palacio_ids?.length ?? 0) > 0
                      ) {
                        onVincularPilhaACampanha(pilhaOrig, p.campanha_id)
                        return
                      }
                      onJuntarPilhas(chaveOrig, p.chave)
                      return
                    }
                    const fontePilha = todosItens.find((x) => chaveItem(x) === dadosArrasto)
                    const pidPilha = p.palacio_ids?.[0]
                    if (fontePilha && pidPilha != null) {
                      e.preventDefault()
                      setDragAlvo(null)
                      onVincularItemAPublicacao(fontePilha, pidPilha)
                    } else if (fontePilha && (tipoP === 'colecao' || tipoP === 'minha')) {
                      e.preventDefault()
                      setDragAlvo(null)
                      onAdicionarCardAPilhaManual(dadosArrasto, p.rotulo, fontePilha.nome)
                    } else {
                      onLargarSobre(e)
                    }
                  }}
                  className={`group relative overflow-hidden rounded-[9px] border p-2 text-left hover:border-accent/60 ${classeTipoPilha(tipoP)} ${dragAlvo === p.chave ? 'ring-2 ring-accent/70' : ''}`}
                  title={`Folhear ${p.rotulo} — arrasta para outra pilha ou campanha`}
                >
                  <div className="absolute inset-1 rotate-[-2deg] rounded-[8px] border border-white/20 bg-[#5f1010]" />
                  <div className="absolute inset-1 rotate-[1.5deg] rounded-[8px] border border-white/15 bg-[#6d1212]" />
                  <div className="relative h-44">
                    {p.itens.slice(0, 3).map((it, i) => (
                      <span
                        key={it.nome}
                        className="absolute left-1/2 top-1/2 shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        style={{
                          transform: `translate(-50%,-55%) rotate(${(i - 1) * 5}deg) translateX(${(i - 1) * 30}px)`,
                        }}
                      >
                        {it.thumb ? (
                          <ThumbImg
                            rel={it.thumb}
                            alt={it.nome}
                            className={`h-32 w-28 rounded-[6px] border border-white/30 ${fundoArte(it)} object-contain ${estadoArteDe(it) === 'final' ? 'p-0' : 'p-1'}`}
                          />
                        ) : (
                          <span className="block h-32 w-28 rounded-[6px] border border-white/30 bg-[#7a1414]" />
                        )}
                      </span>
                    ))}
                    <span className="absolute bottom-1 left-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                      {rotuloTipoPilha(tipoP)}
                    </span>
                    <span
                      className={`absolute right-1 top-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase backdrop-blur ${
                        p.itens.length > 0 && p.postados === p.itens.length
                          ? 'bg-emerald-400/25 text-emerald-200 ring-1 ring-emerald-300/60 shadow-[0_0_10px_rgba(52,211,153,0.65)]'
                          : (p.postados ?? 0) > 0
                            ? 'bg-amber-300/20 text-amber-200'
                            : 'bg-sky-300/20 text-sky-200'
                      }`}
                    >
                      {p.itens.length > 0 && p.postados === p.itens.length
                        ? 'Postado'
                        : (p.postados ?? 0) > 0
                          ? 'Parcial'
                          : 'Planejado'}
                    </span>
                    <span className="absolute bottom-1 right-1 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[#7a1414] tabular-nums">
                      {pluralCartas(p.itens.length)}
                    </span>
                  </div>
                  <div className="relative px-1 pb-1">
                    <div className="flex items-center justify-between gap-1">
                      <div className="min-w-0 truncate text-[11px] font-medium text-white" title={p.rotulo}>
                        {p.rotulo}
                      </div>
                      {onExcluirPilha && podeExcluirPilha(p) && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation()
                            onExcluirPilha(p)
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              e.stopPropagation()
                              onExcluirPilha(p)
                            }
                          }}
                          aria-label={`Excluir pilha ${p.rotulo}`}
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-red-400/35 bg-black/55 text-red-300 transition hover:border-red-400/80 hover:bg-red-500/35 hover:text-red-100"
                          title="Excluir esta pilha planejada (mantém arquivos e matrizes intactos)"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    {(p.posts != null || p.stories != null) && (
                      <div className="text-[10px] text-white/85">
                        {`${pluralCartas(p.cartas ?? p.itens.length)} · ${p.posts ?? 0} post(s) · ${p.stories ?? 0} story(s)`}
                      </div>
                    )}
                    <div
                      className={`text-[10px] ${p.itens.length > 0 && p.postados === p.itens.length ? 'font-bold text-emerald-300' : 'text-white/70'}`}
                    >
                      {p.itens.length > 0 && p.postados === p.itens.length
                        ? 'TUDO POSTADO · '
                        : p.postados > 0
                          ? `${p.postados}/${p.itens.length} postados · `
                          : 'NADA POSTADO · '}
                      clica para folhear
                    </div>
                  </div>
                </button>
              </Fragment>
            )
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-muted">Filtrar por pilha:</span>
        <button
          type="button"
          onClick={() => setFiltroPilha(null)}
          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
            filtroPilha === null
              ? 'border-accent/60 bg-accent/15 text-accent'
              : 'border-line bg-panel text-muted hover:text-txt'
          }`}
        >
          Todas
        </button>
        {pilhas.map((p) => (
          <button
            key={p.chave}
            type="button"
            onClick={() => setFiltroPilha(filtroPilha === p.chave ? null : p.chave)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              filtroPilha === p.chave
                ? 'border-accent/60 bg-accent/15 text-accent'
                : 'border-line bg-panel text-muted hover:text-txt'
            }`}
          >
            {p.rotulo} ({p.itens.length})
          </button>
        ))}
      </div>

      <div className={filtroPilha ? undefined : 'border-t border-dashed border-white/25 pt-4'}>
        <h3 className="mb-2 text-[12px] font-semibold text-txt">
          {filtroPilha
            ? (pilhas.find((p) => p.chave === filtroPilha)?.rotulo ?? filtroPilha)
            : 'Avulsas — arquivos crus & finais'}
        </h3>
        {!filtroPilha && (
          <p className="mb-2 text-[11px] text-muted">
            Base de criação: arrasta uma matriz sobre um fundo para compor, ou junta duas cartas em uma pilha.
          </p>
        )}
        {listaAvulsas.length === 0 ? (
          <p className="text-[12px] text-muted">
            {filtroPilha
              ? 'Nenhuma imagem nesta pilha com estes filtros.'
              : 'Nenhuma imagem avulsa.'}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {linhasAvulsas.map((it, idx) => {
              const estAvulsa = estadoArteDe(it)
              const mudouLinha =
                !filtroPilha &&
                (idx === 0 || estadoArteDe(linhasAvulsas[idx - 1]) !== estAvulsa)
              return (
                <Fragment key={`${it.grupo}:${it.nome}`}>
                  {mudouLinha && (
                    <div className="col-span-full mt-1 flex flex-wrap items-baseline gap-x-2 border-b border-line pb-1">
                      <span className="text-[11.5px] font-bold text-txt">
                        {CABECALHO_LINHA_AVULSA[estAvulsa]?.rotulo ?? estAvulsa}
                        <span className="ml-1.5 font-medium text-muted">
                          {linhasAvulsas.filter((x) => estadoArteDe(x) === estAvulsa).length}
                        </span>
                      </span>
                      <span className="text-[10.5px] text-muted">
                        {CABECALHO_LINHA_AVULSA[estAvulsa]?.detalhe}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onAbrirEditor(it)}
                    draggable
                    onDragStart={(e) => onIniciarArrasto(e, it)}
                    onDragEnd={() => setDragAlvo(null)}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setDragAlvo(chaveItem(it))
                    }}
                    onDragLeave={() => setDragAlvo(null)}
                    onDrop={(e) => tratarDropEmCard(e, it)}
                    className={`overflow-hidden rounded-[9px] border bg-panel2/50 text-left hover:border-accent/50 ${dragAlvo === chaveItem(it) ? 'border-accent ring-2 ring-accent/50' : 'border-line'}`}
                  >
                    {it.thumb ? (
                      <ThumbImg
                        rel={it.thumb}
                        alt={it.nome}
                        className={`h-44 w-full ${fundoArte(it)} object-contain ${estadoArteDe(it) === 'final' ? 'p-0' : 'p-1.5'}`}
                      />
                    ) : (
                      <div className="flex h-44 w-full items-center justify-center bg-[#7a1414] text-[11px] text-white/85">
                        sem arquivo local
                      </div>
                    )}
                    <div className="space-y-0.5 px-2 pb-2 pt-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {(it.arte_numero ?? it.numero) != null && (
                          <span className="rounded bg-accent/15 px-1 py-0.5 font-mono text-[9.5px] font-bold text-accent">
                            #{it.arte_numero ?? it.numero}
                          </span>
                        )}
                        <span
                          className={`rounded px-1 py-0.5 text-[9px] font-bold ${
                            estAvulsa === 'final'
                              ? 'bg-amber-300/20 text-amber-200'
                              : estAvulsa === 'formacao'
                                ? 'bg-sky-300/20 text-sky-200'
                                : 'bg-white/10 text-white/80'
                          }`}
                        >
                          {ehFundoOuTextura(it) ? 'FUNDO' : rotuloEstadoArte(estAvulsa)}
                        </span>
                        {it.formato === 'story' ? (
                          <span className="rounded bg-fuchsia-300/20 px-1 py-0.5 text-[9px] font-bold text-fuchsia-200">
                            STORY
                          </span>
                        ) : ['post', 'feed', 'carrossel', 'reels'].includes(it.formato || '') ? (
                          <span className="rounded bg-sky-300/20 px-1 py-0.5 text-[9px] font-bold text-sky-200">
                            POST
                          </span>
                        ) : null}
                        {it.serie && (
                          <span className="rounded bg-panel px-1 py-0.5 text-[9px] font-semibold uppercase text-muted">
                            {it.serie}
                          </span>
                        )}
                        {it.postado && (
                          <span className="rounded-full border border-ok/40 bg-ok/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-ok">
                            Postado
                          </span>
                        )}
                        {!it.postado && it.palacio_id != null && (
                          <span className="rounded-full border border-sky-300/40 bg-sky-300/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-sky-200">
                            Planejado
                          </span>
                        )}
                        {it.palacio_id != null && (
                          <span className="rounded bg-accent/15 px-1 py-0.5 text-[9px] font-bold text-accent">
                            #{it.palacio_id}
                          </span>
                        )}
                        {it.post_ref && (
                          <span className="rounded bg-panel px-1 py-0.5 text-[9px] font-bold text-txt">
                            {it.post_ref.rotulo}
                          </span>
                        )}
                        {it.correcao && (
                          <span className="rounded-full border border-warn/50 bg-warn/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-warn">
                            Correção
                          </span>
                        )}
                      </div>
                      <div className="truncar text-[11px] font-medium text-txt" title={it.nome}>
                        {it.titulo || it.nome}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="min-w-0 truncate text-[10px] text-muted tabular-nums">
                          {it.valor != null
                            ? `R$ ${it.valor}`
                            : it.preco || grupos[it.grupo]?.rotulo || it.grupo}
                        </div>
                        {onApagarItem && !it.postado && it.grupo !== 'acervo' && (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation()
                              void onApagarItem(it)
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                e.stopPropagation()
                                void onApagarItem(it)
                              }
                            }}
                            aria-label={`Excluir arquivo ${it.nome}`}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-err/40 bg-err/10 text-err transition hover:border-err hover:bg-err/25 hover:text-red-100"
                            title="Excluir este arquivo avulso da pasta (matrizes do acervo ficam protegidas)"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </Fragment>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
