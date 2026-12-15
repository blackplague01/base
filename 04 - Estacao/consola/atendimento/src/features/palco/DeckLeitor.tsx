import { useEffect, useState } from 'react'
import { Pause, Play, Trash2 } from 'lucide-react'
import type { DebugArteItem, DebugArtesDados } from '../mercurio/ponteMercurio'
import {
  chaveItem,
  classeTipoPilha,
  estadoArteDe,
  fundoArte,
  pluralCartas,
  rotuloEstadoArte,
  rotuloEstadoPost,
  rotuloTipoPilha,
  tipoDaPilha,
  type PilhaView,
} from './arteUtils'
import { ThumbImg } from './ThumbImg'

interface CampanhaSubpilhasViewProps {
  pilhaSelecionada: string
  pilhaAtual?: PilhaView
  filhasDaCampanha: PilhaView[]
  todosItens: DebugArteItem[]
  dragAlvo: string | null
  setDragAlvo: (v: string | null) => void
  onVoltarTodas: () => void
  onEntrarSubpilha: (chave: string) => void
  onJuntarPilhas: (chaveOrigem: string, chaveDestino: string) => void
  onVincularItemAPublicacao: (it: DebugArteItem, palacioId: number) => void
  onLargarSobre: (e: React.DragEvent, destinoItem?: DebugArteItem) => void
  onExcluirPilha?: (p: PilhaView) => void
  onLimparPlanejadas?: (alvos: PilhaView[]) => void
}

export function CampanhaSubpilhasView({
  pilhaSelecionada,
  pilhaAtual,
  filhasDaCampanha,
  todosItens,
  dragAlvo,
  setDragAlvo,
  onVoltarTodas,
  onEntrarSubpilha,
  onJuntarPilhas,
  onVincularItemAPublicacao,
  onLargarSobre,
  onExcluirPilha,
  onLimparPlanejadas,
}: CampanhaSubpilhasViewProps) {
  const totalCartasCamp = filhasDaCampanha.reduce((soma, sp) => soma + sp.itens.length, 0)
  const campId = pilhaAtual?.campanha_id ?? filhasDaCampanha[0]?.campanha_id
  const podeExcluirSub = (sp: PilhaView) => (sp.postados ?? 0) === 0 && (sp.palacio_ids?.length ?? 0) > 0
  const subsPlanejadas = filhasDaCampanha.filter(podeExcluirSub)

  return (
    <div className="mt-3 flex flex-col gap-3 lg:flex-row">
      <div className="min-w-0 flex-1 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onVoltarTodas}
            className="text-[11px] font-semibold text-accent hover:underline"
          >
            ‹ Todas as pilhas
          </button>
          <span className="text-[12px] font-semibold text-txt">
            {pilhaAtual?.rotulo ?? pilhaSelecionada}
          </span>
          <span className="text-[11px] text-muted">
            {filhasDaCampanha.length} pilha(s) dentro · {pluralCartas(totalCartasCamp)}
          </span>
          {onLimparPlanejadas && subsPlanejadas.length > 0 && (
            <button
              type="button"
              onClick={() => onLimparPlanejadas(subsPlanejadas)}
              className="ml-auto inline-flex items-center gap-1 rounded-full border border-err/50 bg-err/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-err transition hover:border-err hover:bg-err/25"
              title="Exclui apenas subpilhas planejadas desta campanha (sem itens publicados). Arquivos e matrizes ficam intactos."
            >
              <Trash2 className="h-3 w-3" />
              Limpar planejadas ({subsPlanejadas.length})
            </button>
          )}
        </div>
        {filhasDaCampanha.length === 0 ? (
          <p className="text-[12px] text-muted">Nenhum post/story nesta campanha.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filhasDaCampanha.map((sp) => (
              <button
                key={sp.chave}
                type="button"
                onClick={() => onEntrarSubpilha(sp.chave)}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', `pilha:${sp.chave}`)
                  e.dataTransfer.effectAllowed = 'move'
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragAlvo(sp.chave)
                }}
                onDragLeave={() => setDragAlvo(null)}
                onDrop={(e) => {
                  e.preventDefault()
                  const chaveArrastada = e.dataTransfer.getData('text/plain')
                  setDragAlvo(null)
                  if (chaveArrastada.startsWith('pilha:')) {
                    onJuntarPilhas(chaveArrastada.slice('pilha:'.length), sp.chave)
                    return
                  }
                  const pidDestino = sp.palacio_ids?.[0]
                  const fonte = todosItens.find((x) => chaveItem(x) === chaveArrastada)
                  if (fonte && pidDestino != null) {
                    onVincularItemAPublicacao(fonte, pidDestino)
                  } else {
                    onLargarSobre(e, sp.itens[0])
                  }
                }}
                className={`group relative overflow-hidden rounded-[9px] border p-2 text-left hover:border-accent/60 ${classeTipoPilha(tipoDaPilha(sp))} ${dragAlvo === sp.chave ? 'ring-2 ring-accent/70' : ''} ${sp.itens.length > 0 && sp.postados === sp.itens.length ? 'shadow-[0_0_14px_rgba(52,211,153,0.35)]' : ''}`}
                title={`Folhear ${sp.rotulo}`}
              >
                <div className="relative h-44">
                  {sp.itens.slice(0, 3).map((it, idx) => (
                    <span
                      key={it.nome}
                      className="absolute left-1/2 top-1/2 shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                      style={{
                        transform: `translate(-50%,-55%) rotate(${(idx - 1) * 5}deg) translateX(${(idx - 1) * 30}px)`,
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
                    {rotuloTipoPilha(tipoDaPilha(sp))}
                  </span>
                  <span
                    className={`absolute right-1 top-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase backdrop-blur ${
                      sp.itens.length > 0 && sp.postados === sp.itens.length
                        ? 'bg-emerald-400/25 text-emerald-200 ring-1 ring-emerald-300/60 shadow-[0_0_10px_rgba(52,211,153,0.65)]'
                        : (sp.postados ?? 0) > 0
                          ? 'bg-amber-300/20 text-amber-200'
                          : 'bg-sky-300/20 text-sky-200'
                    }`}
                  >
                    {sp.itens.length > 0 && sp.postados === sp.itens.length
                      ? 'Postado'
                      : (sp.postados ?? 0) > 0
                        ? 'Parcial'
                        : 'Planejado'}
                  </span>
                  <span className="absolute bottom-1 right-1 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[#7a1414] tabular-nums">
                    {pluralCartas(sp.itens.length)}
                  </span>
                </div>
                <div className="relative px-1 pb-1">
                  <div className="flex items-center justify-between gap-1">
                    <div className="min-w-0 truncate text-[11px] font-medium text-white" title={sp.rotulo}>
                      {sp.rotulo}
                    </div>
                    {onExcluirPilha && podeExcluirSub(sp) && (
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`Excluir subpilha ${sp.rotulo}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          onExcluirPilha(sp)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            e.stopPropagation()
                            onExcluirPilha(sp)
                          }
                        }}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-red-400/35 bg-black/55 text-red-300 transition hover:border-red-400/80 hover:bg-red-500/35 hover:text-red-100"
                        title="Excluir esta subpilha planejada (mantém arquivos e matrizes intactos)"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[10px] ${sp.itens.length > 0 && sp.postados === sp.itens.length ? 'font-bold text-emerald-300' : 'text-white/70'}`}
                  >
                    {sp.itens.length > 0 && sp.postados === sp.itens.length
                      ? 'TUDO POSTADO · '
                      : sp.postados > 0
                        ? `${sp.postados}/${sp.itens.length} postados · `
                        : 'NADA POSTADO · '}
                    clica para folhear
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <aside className="w-full shrink-0 space-y-2 lg:w-72">
        <div className="rounded-[8px] border border-line bg-panel2/50 p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
            Informações da campanha
          </div>
          <div className="mt-1 text-[12px] font-semibold text-txt">
            {pilhaAtual?.rotulo ?? pilhaSelecionada}
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
            {(
              [
                ['Campanha', campId != null ? `#${campId}` : '—'],
                ['Pilhas dentro', String(filhasDaCampanha.length)],
                [
                  'Posts/reels',
                  String(filhasDaCampanha.filter((sp) => tipoDaPilha(sp) !== 'story').length),
                ],
                [
                  'Stories',
                  String(filhasDaCampanha.filter((sp) => tipoDaPilha(sp) === 'story').length),
                ],
                ['Cartas', String(totalCartasCamp)],
                [
                  'Postadas',
                  String(filhasDaCampanha.reduce((soma, sp) => soma + (sp.postados ?? 0), 0)),
                ],
                ['Chave', String(pilhaSelecionada ?? '')],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-[10px] uppercase tracking-wide text-muted">{k}</dt>
                <dd className="break-all text-txt" title={v}>
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-2 space-y-1 border-t border-line pt-2">
            {filhasDaCampanha.map((sp) => (
              <button
                key={sp.chave}
                type="button"
                onClick={() => onEntrarSubpilha(sp.chave)}
                className="flex w-full items-center justify-between gap-2 rounded-[6px] px-1.5 py-1 text-left text-[11px] text-muted hover:bg-accent/10 hover:text-txt"
                title={sp.rotulo}
              >
                <span className="truncate">{sp.rotulo}</span>
                <span className="shrink-0 tabular-nums">{pluralCartas(sp.itens.length)}</span>
              </button>
            ))}
          </div>
        </div>
        <p className="text-[10.5px] text-muted">
          Clica numa pilha da grelha ou desta lista para folhear as suas cartas.
        </p>
      </aside>
    </div>
  )
}

interface DeckLeitorProps {
  dados?: DebugArtesDados
  pilhaSelecionada: string | null
  pilhaAtual?: PilhaView
  listaDeck: DebugArteItem[]
  deckItem: DebugArteItem
  deckIdx: number
  setDeckIdx: (i: number) => void
  tocando: boolean
  setTocando: (v: boolean | ((p: boolean) => boolean)) => void
  nomesPilhas: string[]
  pilhaAtiva: string
  setPilhaAtiva: (v: string) => void
  usadas: string[]
  verUsadas: boolean
  setVerUsadas: (v: boolean | ((p: boolean) => boolean)) => void
  unidadeGuardando: boolean
  dragAlvo: string | null
  setDragAlvo: (v: string | null) => void
  onVoltarPilha: () => void
  onAbrirEditor: (it: DebugArteItem) => void
  onAbrirGrande: (it: DebugArteItem) => void
  onAvancarDeck: () => void
  onRecuarDeck: () => void
  onDesusarEsta: () => void
  onNovaPilha: () => void
  onEnviarPng: (f: File | null) => void
  onApagarItem: (it: DebugArteItem) => Promise<boolean>
  onExcluirPublicacao: (pid: number, rotuloHint?: string) => Promise<void>
  onCopiarParaEditar: (it: DebugArteItem) => Promise<void>
  onIniciarArrasto: (e: React.DragEvent, it: DebugArteItem) => void
  onLargarSobre: (e: React.DragEvent, destinoItem?: DebugArteItem) => void
  onEditarPost?: (
    palacioId: number,
    campos: {
      texto: string
      observacao: string
      dia: string
      hora: string
      formato: string
      estado_post: string
      materia: string
      link_publicado: string
    },
  ) => Promise<void>
  onDefinirPapelCarta?: (it: DebugArteItem, papel: string, palacioId?: number | null) => Promise<void>
}

export function DeckLeitor({
  dados,
  pilhaSelecionada,
  pilhaAtual,
  listaDeck,
  deckItem,
  deckIdx,
  setDeckIdx,
  tocando,
  setTocando,
  nomesPilhas,
  pilhaAtiva,
  setPilhaAtiva,
  usadas,
  verUsadas,
  setVerUsadas,
  unidadeGuardando,
  dragAlvo,
  setDragAlvo,
  onVoltarPilha,
  onAbrirEditor,
  onAbrirGrande,
  onAvancarDeck,
  onRecuarDeck,
  onDesusarEsta,
  onNovaPilha,
  onEnviarPng,
  onApagarItem,
  onExcluirPublicacao,
  onCopiarParaEditar,
  onIniciarArrasto,
  onLargarSobre,
  onEditarPost,
  onDefinirPapelCarta,
}: DeckLeitorProps) {
  const pubDoDeck = deckItem.pub ?? deckItem.publicacoes?.[0]
  const pidDoDeck = deckItem.palacio_id ?? pubDoDeck?.palacio_id ?? pilhaAtual?.palacio_ids?.[0]
  const tipoDoDeck =
    deckItem.finalidade ||
    (deckItem.grupo === 'fundos'
      ? 'fundo/textura'
      : estadoArteDe(deckItem) === 'final'
        ? 'frame final'
        : 'desenho/matriz')

  const pubDaPilha =
    pubDoDeck ??
    (pidDoDeck != null
      ? Object.values(dados?.grupos ?? {})
          .flatMap((g) => g.itens ?? [])
          .find((x) => x.palacio_id === pidDoDeck && (x.pub || x.publicacoes?.length))?.pub ??
        Object.values(dados?.grupos ?? {})
          .flatMap((g) => g.itens ?? [])
          .find((x) => x.palacio_id === pidDoDeck && x.publicacoes?.length)?.publicacoes?.[0]
      : undefined)

  const [editandoPost, setEditandoPost] = useState(false)
  const [salvandoPost, setSalvandoPost] = useState(false)
  const [salvandoPapel, setSalvandoPapel] = useState(false)
  const [edTexto, setEdTexto] = useState('')
  const [edLegenda, setEdLegenda] = useState('')
  const [edDia, setEdDia] = useState('')
  const [edHora, setEdHora] = useState('')
  const [edFormato, setEdFormato] = useState('post')
  const [edEstado, setEdEstado] = useState('planejado')
  const [edMateria, setEdMateria] = useState('')
  const [edLink, setEdLink] = useState('')

  useEffect(() => {
    setEditandoPost(false)
  }, [pidDoDeck, pilhaSelecionada])

  const abrirEdicaoPost = () => {
    setEdTexto(pubDaPilha?.texto || deckItem.titulo || '')
    setEdLegenda(pubDaPilha?.observacao || '')
    setEdDia(pubDaPilha?.dia || deckItem.dia_palacio || '')
    setEdHora(pubDaPilha?.hora || '')
    setEdFormato(pubDaPilha?.formato || deckItem.formato || 'post')
    setEdEstado(pubDaPilha?.estado_post || 'planejado')
    setEdMateria(pubDaPilha?.materia || deckItem.serie || '')
    setEdLink(pubDaPilha?.link_publicado || '')
    setEditandoPost(true)
  }

  const salvarEdicaoPost = async () => {
    if (pidDoDeck == null || !onEditarPost) return
    const nomeLimpo = edTexto.trim()
    if (!nomeLimpo) {
      window.alert('Informe o nome do post.')
      return
    }
    setSalvandoPost(true)
    try {
      await onEditarPost(pidDoDeck, {
        texto: nomeLimpo,
        observacao: edLegenda.trim(),
        dia: edDia.trim(),
        hora: edHora.trim(),
        formato: edFormato,
        estado_post: edEstado,
        materia: edMateria.trim(),
        link_publicado: edLink.trim(),
      })
      setEditandoPost(false)
    } finally {
      setSalvandoPost(false)
    }
  }

  const papelAtualCarta = (
    deckItem.papel ||
    deckItem.publicacoes?.find((v) => v.palacio_id === pidDoDeck)?.papel ||
    deckItem.finalidade ||
    ''
  )
    .toLowerCase()
    .trim()

  const PAPEIS_CARTA = [
    ['capa', 'Capa'],
    ['frame', 'Frame'],
    ['final', 'Final'],
    ['matriz', 'Matriz'],
    ['fundo', 'Fundo'],
  ] as const

  const primitivasDe = (it: DebugArteItem): DebugArteItem[] => {
    const stem = it.nome.replace(/\.[^.]+$/, '')
    const base = stem
      .replace(/-(post|story|reel)-(montado|fundo|gemini|pollinations)$/i, '')
      .toLowerCase()
    const achados: DebugArteItem[] = []
    for (const g of Object.values(dados?.grupos ?? {})) {
      for (const x of g.itens ?? []) {
        if (x.grupo === 'posts' || x.grupo === 'fundos') continue
        if (x.grupo === it.grupo && x.nome === it.nome) continue
        const stemX = x.nome.replace(/\.[^.]+$/, '').toLowerCase()
        const mesmoNumero =
          it.arte_numero != null &&
          (x.numero === it.arte_numero || x.arte_numero === it.arte_numero)
        if ((base !== stem.toLowerCase() && stemX === base) || mesmoNumero) achados.push(x)
      }
    }
    return achados
  }

  return (
    <div className="mt-3">
      {pilhaSelecionada && (
        <div className="mb-2 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={onVoltarPilha}
            className="text-[11px] font-semibold text-accent hover:underline"
          >
            {pilhaAtual?.pais?.length ? '‹ Voltar à campanha' : '‹ Todas as pilhas'}
          </button>
          <span className="text-[11px] text-muted">
            {pilhaAtual?.rotulo ?? pilhaSelecionada} ·{' '}
            {pluralCartas(pilhaAtual?.itens.length ?? listaDeck.length)}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="flex gap-1.5 overflow-x-auto pb-1 lg:max-h-[520px] lg:w-44 lg:shrink-0 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto">
          {listaDeck.map((it, i) => (
            <button
              key={chaveItem(it)}
              type="button"
              onClick={() => {
                if (i === Math.min(deckIdx, listaDeck.length - 1)) onAbrirEditor(it)
                else setDeckIdx(i)
              }}
              title="Clica para selecionar; clica outra vez na carta já aberta para ver/editar"
              draggable
              onDragStart={(e) => onIniciarArrasto(e, it)}
              onDragEnd={() => setDragAlvo(null)}
              onDragOver={(e) => {
                e.preventDefault()
                setDragAlvo(chaveItem(it))
              }}
              onDragLeave={() => setDragAlvo(null)}
              onDrop={(e) => onLargarSobre(e, it)}
              className={`w-28 shrink-0 overflow-hidden rounded-[7px] border text-left lg:w-full ${
                i === Math.min(deckIdx, listaDeck.length - 1)
                  ? 'border-accent'
                  : dragAlvo === chaveItem(it)
                    ? 'border-accent ring-2 ring-accent/50'
                    : 'border-line opacity-75 hover:opacity-100'
              }`}
            >
              {it.thumb ? (
                <ThumbImg
                  rel={it.thumb}
                  alt={it.nome}
                  className={`h-20 w-full ${fundoArte(it)} object-contain ${estadoArteDe(it) === 'final' ? 'p-0' : 'p-1'}`}
                />
              ) : (
                <span className="flex h-20 w-full items-center justify-center bg-[#7a1414] text-[9px] text-white/85">
                  sem arquivo
                </span>
              )}
              <span className="block truncate px-1.5 py-1 text-[9.5px] text-txt">
                {it.titulo || it.nome}
              </span>
            </button>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative">
            <div className="absolute inset-0 rotate-[-2deg] rounded-[10px] border border-line bg-panel2" />
            <div className="absolute inset-0 rotate-[1.5deg] rounded-[10px] border border-line bg-panel2/70" />
            <button
              type="button"
              onClick={() => onAbrirEditor(deckItem)}
              className="relative block w-full overflow-hidden rounded-[10px] border border-line bg-panel2/50"
              title="Abrir imagem individual"
            >
              {deckItem.thumb ? (
                <ThumbImg
                  rel={deckItem.thumb}
                  alt={deckItem.nome}
                  className={`h-80 w-full ${fundoArte(deckItem)} object-contain ${estadoArteDe(deckItem) === 'final' ? 'p-0' : 'p-3'}`}
                />
              ) : (
                <span className="flex h-80 items-center justify-center bg-[#7a1414] text-[12px] text-white/85">
                  sem arquivo local
                </span>
              )}
            </button>
          </div>

          <div className="mt-2 text-center">
            <div className="flex items-center justify-center gap-1.5 text-[12px] font-semibold text-txt">
              <span>{deckItem.titulo || deckItem.nome}</span>
              {deckItem.postado && (
                <span className="rounded-full border border-ok/40 bg-ok/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-ok">
                  Postado
                </span>
              )}
            </div>
            <div className="text-[11px] text-muted tabular-nums">
              {Math.min(deckIdx + 1, listaDeck.length)}/{listaDeck.length} ·{' '}
              {rotuloEstadoArte(estadoArteDe(deckItem))}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onRecuarDeck}
              className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt"
            >
              ‹ Anterior
            </button>
            <span className="text-[11px] text-muted tabular-nums">
              {Math.min(deckIdx + 1, listaDeck.length)}/{listaDeck.length}
            </span>
            <button
              type="button"
              onClick={onAvancarDeck}
              className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt"
            >
              Próxima ›
            </button>
            <button
              type="button"
              onClick={() => setTocando((v) => !v)}
              className={`touch-alvo inline-flex items-center gap-1 rounded-[7px] border px-2.5 py-1 text-[11px] font-semibold ${
                tocando
                  ? 'border-accent/60 bg-accent/15 text-accent'
                  : 'border-line bg-panel text-muted hover:text-txt'
              }`}
              title={tocando ? 'Parar reprodução' : 'Reproduzir a pilha automaticamente'}
            >
              {tocando ? <Pause size={12} /> : <Play size={12} />}
              {tocando ? 'Pausar' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => onAbrirGrande(deckItem)}
              className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent"
            >
              Ver grande
            </button>
            {usadas.includes(chaveItem(deckItem)) ? (
              <button
                type="button"
                onClick={onDesusarEsta}
                className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt"
              >
                Devolver à pilha
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onAbrirEditor(deckItem)}
                title="Define papel e dia na Unidade para virar post/story"
                className="touch-alvo rounded-[7px] border border-ok/40 bg-ok/10 px-2.5 py-1 text-[11px] font-semibold text-ok hover:bg-ok/20"
              >
                Usar esta…
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
            {['todas', ...nomesPilhas].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPilhaAtiva(p)
                  setDeckIdx(0)
                }}
                className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${
                  pilhaAtiva === p
                    ? 'border-accent/60 bg-accent/15 text-accent'
                    : 'border-line bg-panel text-muted hover:text-txt'
                }`}
              >
                {p === 'todas' ? 'Todas as cartas' : p}
              </button>
            ))}
            <button
              type="button"
              onClick={onNovaPilha}
              className="rounded-full border border-dashed border-line bg-panel px-2.5 py-1 text-[10.5px] font-semibold text-muted hover:text-accent"
            >
              + Nova pilha
            </button>
            <label className="cursor-pointer rounded-full border border-accent/50 bg-accent/10 px-2.5 py-1 text-[10.5px] font-semibold text-accent hover:text-txt">
              Enviar PNG
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null
                  e.currentTarget.value = ''
                  onEnviarPng(f)
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setVerUsadas((v) => !v)
                setDeckIdx(0)
              }}
              className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${
                verUsadas
                  ? 'border-ok/50 bg-ok/15 text-ok'
                  : 'border-line bg-panel text-muted hover:text-txt'
              }`}
            >
              {verUsadas ? `Esconder usadas (${usadas.length})` : `Ver usadas (${usadas.length})`}
            </button>
          </div>
          <p className="mt-1 text-center text-[10.5px] text-muted">
            Folheia carta a carta ou salta pela lista da pilha.
          </p>
        </div>

        <aside className="w-full shrink-0 space-y-2 lg:w-72">
          <div className="rounded-[8px] border border-accent/30 bg-accent/5 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                {pilhaAtual?.tipo === 'story' ? 'Informações do story' : 'Informações do post'}
              </div>
              {pidDoDeck != null && pubDaPilha && onEditarPost && !editandoPost && (
                <button
                  type="button"
                  onClick={abrirEdicaoPost}
                  className="rounded border border-accent/50 bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent hover:bg-accent/25"
                >
                  Editar post
                </button>
              )}
            </div>
            <div className="mt-1 text-[12px] font-semibold text-txt">
              {pubDaPilha?.texto ||
                deckItem.titulo ||
                (pilhaAtual?.rotulo && !/^#\d+$/.test(pilhaAtual.rotulo) ? pilhaAtual.rotulo : '') ||
                deckItem.nome}
            </div>
            {pidDoDeck != null && !pubDaPilha && (
              <div className="mt-1 rounded-[6px] border border-warn/40 bg-warn/10 px-2 py-1 text-[10.5px] text-warn">
                Registro #{pidDoDeck} não encontrado no Palácio (vínculo órfão).
              </div>
            )}
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
              {(
                [
                  ['Publicação', pidDoDeck != null ? `#${pidDoDeck}` : ''],
                  [
                    'Estado do post',
                    rotuloEstadoPost(
                      pubDaPilha,
                      deckItem.postado ||
                        (pilhaAtual != null &&
                          pilhaAtual.itens.length > 0 &&
                          pilhaAtual.postados === pilhaAtual.itens.length),
                    ) || (pidDoDeck != null ? 'Planejado' : ''),
                  ],
                  [
                    'Dia / Hora',
                    [pubDaPilha?.dia, pubDaPilha?.hora].filter(Boolean).join(' ') ||
                      deckItem.dia_palacio ||
                      '',
                  ],
                  ['Formato', pubDaPilha?.formato || deckItem.formato || ''],
                  [
                    'Estrutura',
                    (() => {
                      const tot = listaDeck.length
                      const papeis = listaDeck.map((x) => (x.papel || x.finalidade || '').toLowerCase())
                      const nCapa = papeis.filter((p) => p.includes('capa')).length
                      const nFrame = papeis.filter((p) => p.includes('frame')).length
                      const nFinal = papeis.filter((p) => p.includes('final')).length
                      if (nCapa || nFrame || nFinal) {
                        return [
                          nCapa ? `${nCapa} capa` : '',
                          nFrame ? `${nFrame} frame(s)` : '',
                          nFinal ? `${nFinal} final` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')
                      }
                      const fin = listaDeck.filter((x) => estadoArteDe(x) === 'final').length
                      const mat = listaDeck.filter((x) => estadoArteDe(x) === 'matriz').length
                      if (tot <= 1) return `${tot} carta (${fin ? 'final' : mat ? 'matriz' : 'formação'})`
                      return `${tot} cartas (${fin} final · ${mat} matriz)`
                    })(),
                  ],
                  ['Série / Matéria', pubDaPilha?.materia || deckItem.serie || ''],
                  ['Dono da vez', pubDaPilha?.dono_vez || ''],
                  ['Tipo da imagem', tipoDoDeck],
                  ['Processo', `${rotuloEstadoArte(estadoArteDe(deckItem))} → Final`],
                  [
                    'Link publicado',
                    pubDaPilha?.link_publicado
                      ? pubDaPilha.link_publicado
                      : pidDoDeck != null
                        ? 'Sem link publicado'
                        : '',
                  ],
                ] as const
              )
                .filter(([, v]) => !!v)
                .map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-[10px] uppercase tracking-wide text-muted">{k}</dt>
                    <dd className="break-words text-txt">
                      {k === 'Link publicado' && /^https?:\/\//i.test(v) ? (
                        <a
                          href={v}
                          target="_blank"
                          rel="noreferrer"
                          className="text-accent underline hover:opacity-80"
                        >
                          Abrir publicação
                        </a>
                      ) : (
                        v
                      )}
                    </dd>
                  </div>
                ))}
            </dl>
            {editandoPost ? (
              <div className="mt-2 space-y-2 border-t border-line/70 pt-2 text-[11px]">
                <label className="block">
                  <span className="text-[10px] uppercase tracking-wide text-muted">Nome do post</span>
                  <input
                    type="text"
                    value={edTexto}
                    onChange={(e) => setEdTexto(e.target.value)}
                    className="mt-0.5 w-full rounded border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] uppercase tracking-wide text-muted">
                    Legenda (pode ficar vazia para story)
                  </span>
                  <textarea
                    rows={4}
                    value={edLegenda}
                    onChange={(e) => setEdLegenda(e.target.value)}
                    placeholder="Opcional — deixe vazio para story"
                    className="mt-0.5 w-full rounded border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
                  />
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="block">
                    <span className="text-[10px] uppercase tracking-wide text-muted">Dia</span>
                    <input
                      type="text"
                      value={edDia}
                      onChange={(e) => setEdDia(e.target.value)}
                      placeholder="YYYY-MM-DD"
                      className="mt-0.5 w-full rounded border border-line bg-panel px-2 py-1 text-[11px] text-txt"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] uppercase tracking-wide text-muted">Hora</span>
                    <input
                      type="text"
                      value={edHora}
                      onChange={(e) => setEdHora(e.target.value)}
                      placeholder="12:00"
                      className="mt-0.5 w-full rounded border border-line bg-panel px-2 py-1 text-[11px] text-txt"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] uppercase tracking-wide text-muted">Formato</span>
                    <select
                      value={edFormato}
                      onChange={(e) => setEdFormato(e.target.value)}
                      className="mt-0.5 w-full rounded border border-line bg-panel px-1.5 py-1 text-[11px] text-txt"
                    >
                      <option value="post">post</option>
                      <option value="story">story</option>
                      <option value="carrossel">carrossel</option>
                      <option value="reels">reels</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[10px] uppercase tracking-wide text-muted">Estado</span>
                    <select
                      value={edEstado}
                      onChange={(e) => setEdEstado(e.target.value)}
                      className="mt-0.5 w-full rounded border border-line bg-panel px-1.5 py-1 text-[11px] text-txt"
                    >
                      <option value="planejado">Planejado</option>
                      <option value="aprovado">Aprovado</option>
                      <option value="agendado">Agendado</option>
                      <option value="publicado">Publicado</option>
                    </select>
                  </label>
                </div>
                <label className="block">
                  <span className="text-[10px] uppercase tracking-wide text-muted">Série / Matéria</span>
                  <input
                    type="text"
                    value={edMateria}
                    onChange={(e) => setEdMateria(e.target.value)}
                    className="mt-0.5 w-full rounded border border-line bg-panel px-2 py-1 text-[11px] text-txt"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] uppercase tracking-wide text-muted">Link publicado</span>
                  <input
                    type="text"
                    value={edLink}
                    onChange={(e) => setEdLink(e.target.value)}
                    placeholder="https://instagram.com/..."
                    className="mt-0.5 w-full rounded border border-line bg-panel px-2 py-1 text-[11px] text-txt"
                  />
                </label>
                <div className="flex gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={salvandoPost}
                    onClick={() => void salvarEdicaoPost()}
                    className="flex-1 rounded-[7px] border border-accent bg-accent/20 px-2.5 py-1 text-[11px] font-semibold text-accent hover:bg-accent/30 disabled:opacity-50"
                  >
                    {salvandoPost ? 'Salvando…' : 'Salvar post'}
                  </button>
                  <button
                    type="button"
                    disabled={salvandoPost}
                    onClick={() => setEditandoPost(false)}
                    className="rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-2 border-t border-line/70 pt-2">
                <div className="text-[10px] uppercase tracking-wide text-muted">Legenda do post</div>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-txt/90">
                  {pubDaPilha?.observacao?.trim() || (
                    <span className="italic text-muted">
                      {pubDaPilha?.formato === 'story'
                        ? 'Sem legenda (story).'
                        : 'Sem legenda cadastrada no Palácio.'}
                    </span>
                  )}
                </p>
              </div>
            )}
            <div className="mt-2 flex flex-col gap-1.5 border-t border-line pt-2">
              <button
                type="button"
                disabled={unidadeGuardando}
                onClick={() => void onApagarItem(deckItem)}
                className="touch-alvo rounded-[7px] border border-err/40 bg-err/5 px-2.5 py-1 text-[11px] font-semibold text-err hover:bg-err/10 disabled:opacity-50"
                title="Apaga só o ficheiro desta carta da pasta; o story/post continua"
              >
                Excluir imagem
              </button>
              {pidDoDeck != null && (
                <button
                  type="button"
                  disabled={unidadeGuardando}
                  onClick={() => void onExcluirPublicacao(pidDoDeck, pilhaAtual?.rotulo)}
                  className="touch-alvo rounded-[7px] border border-err/60 bg-err/15 px-2.5 py-1 text-[11px] font-semibold text-err hover:bg-err/25 disabled:opacity-50"
                  title="Remove o registo do story/post no Palácio; os ficheiros ficam nas pastas"
                >
                  Excluir {pilhaAtual?.tipo === 'story' ? 'story' : 'post'} #{pidDoDeck}
                </button>
              )}
            </div>
          </div>

          <div className="rounded-[8px] border border-line bg-panel2/50 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
              Informações da carta
            </div>
            {onDefinirPapelCarta && (
              <div className="mt-2">
                <div className="text-[10px] uppercase tracking-wide text-muted">
                  Papel deste arquivo na pilha
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {PAPEIS_CARTA.map(([valor, rot]) => {
                    const ativo = papelAtualCarta === valor || papelAtualCarta.includes(valor)
                    return (
                      <button
                        key={valor}
                        type="button"
                        disabled={salvandoPapel || unidadeGuardando}
                        onClick={async () => {
                          setSalvandoPapel(true)
                          try {
                            await onDefinirPapelCarta(deckItem, valor, pidDoDeck)
                          } finally {
                            setSalvandoPapel(false)
                          }
                        }}
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                          ativo
                            ? 'border-accent bg-accent/25 text-accent'
                            : 'border-line bg-panel text-muted hover:border-accent/50 hover:text-txt'
                        } disabled:opacity-50`}
                      >
                        {rot}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                  estadoArteDe(deckItem) === 'final'
                    ? 'bg-amber-300/20 text-amber-200'
                    : estadoArteDe(deckItem) === 'formacao'
                      ? 'bg-sky-300/20 text-sky-200'
                      : 'bg-white/10 text-white/85'
                }`}
              >
                {rotuloEstadoArte(estadoArteDe(deckItem))}
              </span>
              {deckItem.postado && (
                <span className="rounded-full border border-ok/40 bg-ok/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-ok">
                  Postado
                </span>
              )}
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
              {(
                [
                  [
                    'Arte',
                    (deckItem.arte_numero ?? deckItem.numero) != null
                      ? `#${deckItem.arte_numero ?? deckItem.numero}`
                      : '',
                  ],
                  ['Série', deckItem.serie || (deckItem.grupo === 'acervo' ? 'Acervo PNG' : '')],
                  ['Preço', deckItem.preco || ''],
                  ['Valor', deckItem.valor != null ? `R$ ${deckItem.valor}` : ''],
                  [
                    'Transparência',
                    deckItem.estado_arte === 'matriz' && deckItem.transparente_pct != null
                      ? `${deckItem.transparente_pct}%`
                      : '',
                  ],
                  ['Uso', deckItem.uso || ''],
                  ['Finalidade', deckItem.finalidade || ''],
                  ['Campanha', deckItem.campanha_id != null ? `#${deckItem.campanha_id}` : ''],
                  ['Agente', deckItem.agente || ''],
                  [
                    'Publicação',
                    deckItem.palacio_id != null
                      ? `#${deckItem.palacio_id}${deckItem.papel ? ` · ${deckItem.papel}` : ''}`
                      : '',
                  ],
                  ['Pilha atual', pilhaAtual?.rotulo || ''],
                  [
                    'Estado do post',
                    rotuloEstadoPost(deckItem.publicacoes?.[0], deckItem.postado),
                  ],
                  [
                    'Dia do post',
                    [deckItem.publicacoes?.[0]?.dia, deckItem.publicacoes?.[0]?.hora]
                      .filter(Boolean)
                      .join(' '),
                  ],
                  ['Formato do post', deckItem.publicacoes?.[0]?.formato || ''],
                  ['Na campanha', deckItem.post_ref?.rotulo || ''],
                  [
                    'Carrossel',
                    deckItem.publicacoes && deckItem.publicacoes.length > 1
                      ? `×${deckItem.publicacoes.length} publicações`
                      : '',
                  ],
                  ['Correção', deckItem.correcao || ''],
                  ['Pasta', deckItem.pasta || ''],
                  ['Ficheiro', deckItem.nome],
                ] as const
              )
                .filter(([, v]) => !!v)
                .map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-[10px] uppercase tracking-wide text-muted">{k}</dt>
                    <dd className="truncate text-txt" title={v}>
                      {v}
                    </dd>
                  </div>
                ))}
            </dl>
          </div>

          <div className="rounded-[8px] border border-line bg-panel2/50 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
              Composição
            </div>
            <div className="mt-1.5 space-y-1 text-[11px]">
              {primitivasDe(deckItem).length > 0 ? (
                primitivasDe(deckItem).map((x) => (
                  <button
                    key={chaveItem(x)}
                    type="button"
                    onClick={() => onAbrirEditor(x)}
                    className="flex w-full items-center justify-between gap-2 rounded-[6px] px-1.5 py-1 text-left text-muted hover:bg-accent/10 hover:text-txt"
                    title={`Abrir a primitiva ${x.nome} (${x.grupo})`}
                  >
                    <span className="truncate">Primitiva · {x.titulo || x.nome}</span>
                    <span className="shrink-0">{x.grupo}</span>
                  </button>
                ))
              ) : (
                <p className="text-muted">Sem primitiva reconhecível por nome/número.</p>
              )}
              {(dados?.grupos?.fundos?.itens ?? []).map((f) => (
                <button
                  key={chaveItem(f)}
                  type="button"
                  onClick={() => onAbrirEditor(f)}
                  className="flex w-full items-center justify-between gap-2 rounded-[6px] px-1.5 py-1 text-left text-muted hover:bg-accent/10 hover:text-txt"
                  title={`Abrir o fundo/textura ${f.nome}`}
                >
                  <span className="truncate">Fundo/textura · {f.titulo || f.nome}</span>
                  <span className="shrink-0">fundos</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={unidadeGuardando}
              onClick={() => void onCopiarParaEditar(deckItem)}
              className="touch-alvo mt-2 w-full rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
              title="Copia a imagem fechada na mesma pasta para editar a cópia sem tocar no original"
            >
              Copiar imagem para editar
            </button>
          </div>
          <p className="text-[10.5px] text-muted">
            Ligar a publicação, montar moldura, fundo ou apagar: abre com “Usar esta…”.
            {(pilhaAtual?.palacio_ids?.[0] ?? deckItem.palacio_id) != null
              ? ` Para juntar mais artes a este post, liga a carta ao #${pilhaAtual?.palacio_ids?.[0] ?? deckItem.palacio_id}.`
              : ''}
          </p>
        </aside>
      </div>
    </div>
  )
}
