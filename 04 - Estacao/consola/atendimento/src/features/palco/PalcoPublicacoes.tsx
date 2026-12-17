import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  Layers,
  Plus,
  Search,
} from 'lucide-react'
import { post, tokenDoPainel } from '../../lib/api'
import { hoje } from '../../lib/format'
import { tocarSomPublicacao } from '../../lib/somPainel'
import {
  useEditarChamado,
  type CampanhaPalcoItem,
  type MensagemPonte,
  type PainelMercurioDados,
  type PublicacaoHojeItem,
} from '../mercurio/ponteMercurio'
import { basePonteFotoUrl, ModalFotoChamado } from '../mercurio/ModalFotoChamado'
import { PublicacaoCard, type PilarInstagram } from '../hoje/PublicacaoCard'
import { classeTipoPilha } from './arteUtils'
import { GoblinAberturas } from './GoblinAberturas'
import { ThumbImg } from './ThumbImg'

type ModoVisao = 'campanha' | 'fases' | 'cronologico'
type FiltroFormato = 'todos' | 'feed' | 'carrossel' | 'story' | 'reels'
type FiltroCategoria = 'todas' | 'post' | 'promocao' | 'campanha'
type FiltroFase =
  | 'todas'
  | 'publicado'
  | 'agendado'
  | 'finalizado'
  | 'planejado'
  | 'ideia'
  | 'nao_validada'
  | 'divergente'

function chavePilhaDaPub(p: PublicacaoHojeItem): { chave: string; rotulo: string } {
  if (p.formato === 'story' && p.dia) {
    const curto = fmtDataCurta(p.dia)
    return { chave: `story:${p.dia}`, rotulo: `Story ${curto}` }
  }
  const idTag = p.palacio_id != null ? `#${p.palacio_id} ` : ''
  const curto = (p.titulo || '').trim().slice(0, 46)
  return { chave: `pub:${p.id}`, rotulo: `${idTag}${curto}` }
}

interface PilhaDiaGrupo {
  chave: string
  rotulo: string
  dia: string
  formato: string
  itens: PublicacaoHojeItem[]
  fotos: string[]
  pubCount: number
  agendCount: number
}

function agruparEmPilhasPorDia(lista: PublicacaoHojeItem[]): PilhaDiaGrupo[] {
  const mapaP = new Map<string, PilhaDiaGrupo>()
  for (const p of lista) {
    const info = chavePilhaDaPub(p)
    const reg = mapaP.get(info.chave) ?? {
      chave: info.chave,
      rotulo:
        p.formato === 'story' && p.dia
          ? `Story ${fmtDataCurta(p.dia)}`
          : `${p.formato === 'carrossel' ? 'Carrossel' : p.formato === 'reels' ? 'Reel' : 'Post'} ${fmtDataCurta(p.dia || '')}`,
      dia: p.dia || '',
      formato: p.formato,
      itens: [],
      fotos: [],
      pubCount: 0,
      agendCount: 0,
    }
    reg.itens.push(p)
    if (p.estado === 'publicado' || p.feito) reg.pubCount += 1
    else if (p.estado === 'agendado') reg.agendCount += 1
    const fts = p.fotos?.length ? p.fotos : p.foto ? [p.foto] : []
    for (const f of fts) {
      if (f && !reg.fotos.includes(f)) reg.fotos.push(f)
    }
    mapaP.set(info.chave, reg)
  }
  return Array.from(mapaP.values()).sort((a, b) => {
    const cmpDia = a.dia.localeCompare(b.dia)
    if (cmpDia !== 0) return cmpDia
    return (a.itens[0]?.hora || '').localeCompare(b.itens[0]?.hora || '')
  })
}

const CAMPANHA_ESTADO_ESTILO: Record<string, { rotulo: string; classe: string }> = {
  em_andamento: {
    rotulo: 'Em andamento',
    classe: 'border-accent/50 bg-accent/15 text-accent',
  },
  concluida: {
    rotulo: 'Concluída',
    classe: 'border-ok/45 bg-ok/15 text-ok',
  },
  planejada: {
    rotulo: 'Planejada',
    classe: 'border-sky-400/45 bg-sky-400/15 text-sky-300',
  },
  arquivada: {
    rotulo: 'Arquivada',
    classe: 'border-line bg-panel2 text-muted',
  },
}

function fmtDataCurta(iso: string): string {
  if (!iso || iso.length < 10) return iso || '—'
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
}

function ordenarCronologico(a: PublicacaoHojeItem, b: PublicacaoHojeItem): number {
  const cmpDia = (a.dia || '').localeCompare(b.dia || '')
  if (cmpDia !== 0) return cmpDia
  const cmpHora = (a.hora || '').localeCompare(b.hora || '')
  if (cmpHora !== 0) return cmpHora
  return (a.palacio_id ?? 0) - (b.palacio_id ?? 0)
}

function publicacaoParaChamado(pub: PublicacaoHojeItem): MensagemPonte {
  return {
    id: pub.chamado_id || pub.id,
    quando: '',
    de: 'Mercurio',
    para: 'Raven',
    categoria: pub.categoria,
    tipo_midia: pub.formato,
    foto: pub.foto,
    fotos: pub.fotos,
    assunto: pub.titulo,
    mensagem: pub.legenda,
    resolvido: pub.feito,
  }
}

export function PalcoPublicacoes({
  mercurio,
  onAbrirCampanhaNoDebug,
  onAbrirPubNoDebug,
}: {
  mercurio?: PainelMercurioDados
  onAbrirCampanhaNoDebug?: (campanhaId: number) => void
  onAbrirPubNoDebug?: (pub: PublicacaoHojeItem) => void
}) {
  const qc = useQueryClient()
  const editar = useEditarChamado()

  const [modoVisao, setModoVisao] = useState<ModoVisao>('campanha')
  const [campanhaFiltro, setCampanhaFiltro] = useState<number | 'avulsas' | null>(null)
  const [formatoFiltro, setFormatoFiltro] = useState<FiltroFormato>('todos')
  const [categoriaFiltro, setCategoriaFiltro] = useState<FiltroCategoria>('todas')
  const [pilarFiltro, setPilarFiltro] = useState<string>('todos')
  const [pilhaFiltro, setPilhaFiltro] = useState<string>('todas')
  const [faseFiltro, setFaseFiltro] = useState<FiltroFase>('todas')
  const [busca, setBusca] = useState('')
  const [verArquivadas, setVerArquivadas] = useState(false)
  const [recolhidas, setRecolhidas] = useState<Record<string, boolean>>({})
  const [pilhaFocoCamp, setPilhaFocoCamp] = useState<Record<string, string | null>>({})
  const [modalPub, setModalPub] = useState<{ id: string; foto?: string } | null>(null)
  const [msgAcao, setMsgAcao] = useState('')

  // Estado de criação de nova publicação
  const [criando, setCriando] = useState(false)
  const [novoTitulo, setNovoTitulo] = useState('')
  const [novaCategoria, setNovaCategoria] = useState<'promocao' | 'post' | 'campanha'>('post')
  const [novoPilar, setNovoPilar] = useState<PilarInstagram>('Ofertas')
  const [novoFormato, setNovoFormato] = useState<'story' | 'feed' | 'carrossel' | 'reels'>('story')
  const [novoEstado, setNovoEstado] = useState<'ideia' | 'planejado' | 'finalizado'>('planejado')
  const [novoDia, setNovoDia] = useState(hoje())
  const [novaHora, setNovaHora] = useState('12:00')
  const [novaLegenda, setNovaLegenda] = useState('')
  const [novaCampanhaId, setNovaCampanhaId] = useState('')

  const campanhas = useMemo(() => mercurio?.campanhas_palco ?? [], [mercurio?.campanhas_palco])

  const ativas = useMemo(() => {
    const mapa = new Map<string, PublicacaoHojeItem>()
    for (const p of mercurio?.publicacoes_hoje ?? []) {
      const chave = p.palacio_id ? `pal_${p.palacio_id}` : p.id
      if (!mapa.has(chave)) mapa.set(chave, p)
    }
    for (const p of mercurio?.publicacoes_mercurio ?? []) {
      const chave = p.palacio_id ? `pal_${p.palacio_id}` : p.id
      if (!mapa.has(chave)) mapa.set(chave, p)
    }
    return Array.from(mapa.values()).sort(ordenarCronologico)
  }, [mercurio?.publicacoes_hoje, mercurio?.publicacoes_mercurio])

  const arquivadas = useMemo(
    () => [...(mercurio?.publicacoes_arquivadas ?? [])].sort(ordenarCronologico),
    [mercurio?.publicacoes_arquivadas],
  )

  const baseLista = verArquivadas ? arquivadas : ativas

  // Contadores rápidos de conferência por fase (sobre ativas)
  const resumoFases = useMemo(() => {
    const c = {
      publicado: 0,
      agendado: 0,
      finalizado: 0,
      planejado: 0,
      ideia: 0,
      nao_validada: 0,
      divergente: 0,
    }
    for (const p of ativas) {
      if (p.estado === 'publicado' || p.feito) c.publicado += 1
      else if (p.estado === 'agendado') c.agendado += 1
      else if (p.estado === 'finalizado') c.finalizado += 1
      else if (p.estado === 'planejado') c.planejado += 1
      else if (p.estado === 'divergente') c.divergente += 1
      else if (p.estado === 'nao_validada' || p.estado === 'congelada') c.nao_validada += 1
      else c.ideia += 1
    }
    return c
  }, [ativas])

  const opcoesPilha = useMemo(() => {
    const mapa = new Map<string, { rotulo: string; total: number }>()
    for (const p of baseLista) {
      const info = chavePilhaDaPub(p)
      const prev = mapa.get(info.chave)
      if (prev) prev.total += 1
      else mapa.set(info.chave, { rotulo: info.rotulo, total: 1 })
    }
    return Array.from(mapa.entries())
      .map(([chave, v]) => ({
        chave,
        rotulo: v.total > 1 ? `${v.rotulo} (${v.total} peças)` : v.rotulo,
      }))
      .sort((a, b) => a.rotulo.localeCompare(b.rotulo))
  }, [baseLista])

  const opcoesPilar = useMemo(() => {
    const s = new Set<string>()
    for (const p of baseLista) {
      if (p.pilar) s.add(p.pilar)
    }
    return Array.from(s).sort((a, b) => a.localeCompare(b))
  }, [baseLista])

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return baseLista.filter((p) => {
      if (campanhaFiltro === 'avulsas' && p.campanha_id != null) return false
      if (typeof campanhaFiltro === 'number' && p.campanha_id !== campanhaFiltro) return false
      if (formatoFiltro !== 'todos' && p.formato !== formatoFiltro) return false
      if (categoriaFiltro !== 'todas' && p.categoria !== categoriaFiltro) return false
      if (pilarFiltro !== 'todos' && (p.pilar || '') !== pilarFiltro) return false
      const infoPilha = chavePilhaDaPub(p)
      if (pilhaFiltro !== 'todas' && infoPilha.chave !== pilhaFiltro) return false
      if (!verArquivadas && faseFiltro !== 'todas') {
        if (faseFiltro === 'publicado' && !(p.estado === 'publicado' || p.feito)) return false
        if (
          faseFiltro === 'nao_validada' &&
          p.estado !== 'nao_validada' &&
          p.estado !== 'congelada'
        ) {
          return false
        }
        if (
          faseFiltro !== 'publicado' &&
          faseFiltro !== 'nao_validada' &&
          p.estado !== faseFiltro
        ) {
          return false
        }
      }
      if (!q) return true
      return `#${p.palacio_id ?? ''} ${p.titulo} ${p.legenda} ${p.arte} ${p.campanha_nome ?? ''} ${p.post_ref ?? ''} ${infoPilha.rotulo} ${p.categoria} ${p.pilar ?? ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [
    baseLista,
    campanhaFiltro,
    formatoFiltro,
    categoriaFiltro,
    pilarFiltro,
    pilhaFiltro,
    faseFiltro,
    busca,
    verArquivadas,
  ])

  const invalidarTudo = () => {
    qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    qc.invalidateQueries({ queryKey: ['palacio'] })
    qc.invalidateQueries({ queryKey: ['status'] })
  }

  const criarPub = useMutation({
    mutationFn: () => {
      const pref =
        novaCategoria === 'campanha'
          ? 'Campanha'
          : novaCategoria === 'promocao'
            ? 'Promoção'
            : 'Post'
      return post<{ ok: boolean }>('/palacio/add', {
        dia: novoDia || hoje(),
        tipo: 'publicacao',
        texto: novoTitulo.trim(),
        materia: `${pref} · ${novoPilar}`,
        formato: novoFormato,
        estado_post: novoEstado,
        hora: novaHora.trim(),
        observacao: novaLegenda.trim(),
        ...(novaCampanhaId ? { subtarefa_de: Number(novaCampanhaId) } : {}),
      })
    },
    onSuccess: () => {
      setNovoTitulo('')
      setNovaLegenda('')
      setCriando(false)
      setMsgAcao('Publicação adicionada ao Palco.')
      tocarSomPublicacao()
      invalidarTudo()
    },
  })

  const arquivarPublicadosDaCampanha = useMutation({
    mutationFn: async (camp: CampanhaPalcoItem) => {
      const alvos = ativas.filter(
        (p) =>
          p.campanha_id === camp.id &&
          p.palacio_id != null &&
          (p.estado === 'publicado' || p.feito),
      )
      for (const p of alvos) {
        await post('/palacio/update', { id: p.palacio_id, estado_post: 'arquivado' })
      }
      return { total: alvos.length, camp }
    },
    onSuccess: ({ total, camp }) => {
      setMsgAcao(
        total > 0
          ? `${total} publicação(ões) já publicada(s) da Campanha #${camp.id} movida(s) para Arquivadas.`
          : 'Nenhuma peça publicada para arquivar nesta campanha.',
      )
      if (total > 0) tocarSomPublicacao()
      invalidarTudo()
    },
  })

  const pubModal = modalPub ? [...ativas, ...arquivadas].find((p) => p.id === modalPub.id) : undefined

  const salvarFotoModal = async (payload: {
    id: string
    foto?: string
    foto_base64?: string
    foto_nome?: string
  }) => {
    if (!pubModal) return
    if (pubModal.fonte === 'chamado' && pubModal.chamado_id) {
      await editar.mutateAsync({ ...payload, id: pubModal.chamado_id })
      return
    }
    if (pubModal.palacio_id) {
      const tok = tokenDoPainel()
      const resp = await fetch(`${basePonteFotoUrl()}/palacio/foto`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({
          id: pubModal.palacio_id,
          foto: payload.foto,
          foto_base64: payload.foto_base64,
          foto_nome: payload.foto_nome,
        }),
      })
      if (!resp.ok) {
        const erroJson = (await resp.json().catch(() => null)) as { error?: string } | null
        throw new Error(erroJson?.error ?? `HTTP ${resp.status}`)
      }
      invalidarTudo()
    }
  }

  // Agrupamento Por Campanha + Avulsas
  const gruposPorCampanha = useMemo(() => {
    const porCamp = new Map<number, PublicacaoHojeItem[]>()
    const avulsas: PublicacaoHojeItem[] = []
    for (const p of filtradas) {
      if (p.campanha_id != null) {
        const arr = porCamp.get(p.campanha_id) ?? []
        arr.push(p)
        porCamp.set(p.campanha_id, arr)
      } else {
        avulsas.push(p)
      }
    }
    const secoesCamp = campanhas
      .filter((c) => {
        if (typeof campanhaFiltro === 'number') return c.id === campanhaFiltro
        if (campanhaFiltro === 'avulsas') return false
        return (porCamp.get(c.id)?.length ?? 0) > 0 || (!busca && faseFiltro === 'todas' && formatoFiltro === 'todos' && !verArquivadas)
      })
      .map((c) => ({
        campanha: c,
        itens: (porCamp.get(c.id) ?? []).sort(ordenarCronologico),
      }))
    return { secoesCamp, avulsas: avulsas.sort(ordenarCronologico) }
  }, [filtradas, campanhas, campanhaFiltro, busca, faseFiltro, formatoFiltro, verArquivadas])

  // Agrupamento Por Fase (Pipeline)
  const gruposPorFase = useMemo(() => {
    const buckets: Array<{ chave: string; titulo: string; cor: string; itens: PublicacaoHojeItem[] }> = [
      { chave: 'publicado', titulo: 'Publicadas', cor: 'text-ok', itens: [] },
      { chave: 'agendado_fin', titulo: 'Agendadas & Finalizadas', cor: 'text-accent2', itens: [] },
      { chave: 'planejado', titulo: 'Planejadas', cor: 'text-warn', itens: [] },
      { chave: 'ideia', titulo: 'Ideias', cor: 'text-muted', itens: [] },
      { chave: 'atencao', titulo: 'Atenção · Não validadas / Divergentes', cor: 'text-err', itens: [] },
    ]
    for (const p of filtradas) {
      if (p.estado === 'publicado' || p.feito) buckets[0].itens.push(p)
      else if (p.estado === 'agendado' || p.estado === 'finalizado') buckets[1].itens.push(p)
      else if (p.estado === 'planejado') buckets[2].itens.push(p)
      else if (p.estado === 'nao_validada' || p.estado === 'divergente' || p.estado === 'congelada') {
        buckets[4].itens.push(p)
      } else {
        buckets[3].itens.push(p)
      }
    }
    return buckets.filter((b) => b.itens.length > 0)
  }, [filtradas])

  const toggleSecao = (chave: string) =>
    setRecolhidas((prev) => ({ ...prev, [chave]: !prev[chave] }))

  const alternarFocoPilha = (chaveCamp: string, chavePilha: string | null) =>
    setPilhaFocoCamp((prev) => ({
      ...prev,
      [chaveCamp]: prev[chaveCamp] === chavePilha ? null : chavePilha,
    }))

  const abrirNovaNaCampanha = (cid?: number) => {
    setNovaCampanhaId(cid != null ? String(cid) : '')
    setCriando(true)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        {/* Coluna esquerda: widget do Goblin com a trilha das aberturas de publicações */}
        <aside className="order-2 lg:order-1 lg:sticky lg:top-3">
          <GoblinAberturas mensagens={mercurio?.mensagens} />
        </aside>

        <div className="order-1 flex min-w-0 flex-col gap-3 lg:order-2">
      {/* ── 2. BARRA DE CONTROLE, CONFERÊNCIA RÁPIDA E CRIAÇÃO ─────────────── */}
      <section className="rounded-[12px] border border-line bg-panel">
        <header className="flex flex-col gap-2.5 border-b border-line p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Modos de visualização */}
            <div className="flex items-center gap-1 rounded-full border border-line bg-bg p-0.5 text-[11px]">
              {(
                [
                  ['campanha', 'Por Campanha'],
                  ['fases', 'Por Fase'],
                  ['cronologico', 'Cronológico'],
                ] as const
              ).map(([k, rotulo]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setModoVisao(k)}
                  className={`rounded-full px-2.5 py-1 font-medium transition ${
                    modoVisao === k
                      ? 'bg-accent/20 text-accent'
                      : 'text-muted hover:text-txt'
                  }`}
                >
                  {rotulo}
                </button>
              ))}
            </div>

            {/* Busca */}
            <label className="flex items-center gap-1.5 rounded-[7px] border border-line bg-bg px-2.5 py-1">
              <Search size={12} className="text-muted" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar #ID, nome, pilha, legenda…"
                className="w-[180px] bg-transparent text-[11.5px] text-txt outline-none placeholder:text-muted"
              />
            </label>

            {/* Formato */}
            <select
              value={formatoFiltro}
              onChange={(e) => setFormatoFiltro(e.target.value as FiltroFormato)}
              aria-label="Filtrar por formato"
              className="rounded-[7px] border border-line bg-bg px-2 py-1 text-[11px] text-txt outline-none focus:border-accent"
            >
              <option value="todos">Formato: Todos</option>
              <option value="carrossel">Carrossel (4:5)</option>
              <option value="feed">Feed (4:5)</option>
              <option value="story">Story (9:16)</option>
              <option value="reels">Reels (9:16)</option>
            </select>

            {/* Tipo / Categoria */}
            <select
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value as FiltroCategoria)}
              aria-label="Filtrar por tipo de publicação"
              className="rounded-[7px] border border-line bg-bg px-2 py-1 text-[11px] text-txt outline-none focus:border-accent"
            >
              <option value="todas">Tipo: Todos</option>
              <option value="post">Post</option>
              <option value="promocao">Condição Especial / Promoção</option>
              <option value="campanha">Campanha</option>
            </select>

            {/* Pilar */}
            {opcoesPilar.length > 0 && (
              <select
                value={pilarFiltro}
                onChange={(e) => setPilarFiltro(e.target.value)}
                aria-label="Filtrar por pilar"
                className="rounded-[7px] border border-line bg-bg px-2 py-1 text-[11px] text-txt outline-none focus:border-accent"
              >
                <option value="todos">Pilar: Todos</option>
                {opcoesPilar.map((pil) => (
                  <option key={pil} value={pil}>
                    {pil}
                  </option>
                ))}
              </select>
            )}

            {/* Pilha / Publicação */}
            {opcoesPilha.length > 0 && (
              <select
                value={pilhaFiltro}
                onChange={(e) => setPilhaFiltro(e.target.value)}
                aria-label="Filtrar por pilha ou publicação"
                className="max-w-[230px] rounded-[7px] border border-line bg-bg px-2 py-1 text-[11px] text-txt outline-none focus:border-accent"
              >
                <option value="todas">Pilha / Publicação: Todas</option>
                {opcoesPilha.map((op) => (
                  <option key={op.chave} value={op.chave}>
                    {op.rotulo}
                  </option>
                ))}
              </select>
            )}

            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setVerArquivadas((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  verArquivadas
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-line bg-bg text-muted hover:text-txt'
                }`}
              >
                <Archive size={11} />
                Arquivadas ({arquivadas.length})
              </button>
              <button
                type="button"
                onClick={() => abrirNovaNaCampanha(typeof campanhaFiltro === 'number' ? campanhaFiltro : undefined)}
                className="inline-flex items-center gap-1 rounded-full border border-accent/45 bg-accent/15 px-2.5 py-1 text-[11px] font-semibold text-accent hover:bg-accent/25"
              >
                <Plus size={12} />
                Nova publicação
              </button>
            </div>
          </div>

          {/* Faixa de conferência rápida por fase (migalhas clicáveis) */}
          {!verArquivadas && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] tabular-nums">
              {(
                [
                  ['todas', `Todas (${ativas.length})`, 'border-line text-muted'],
                  ['publicado', `Publicadas (${resumoFases.publicado})`, 'border-ok/40 text-ok'],
                  ['agendado', `Agendadas (${resumoFases.agendado})`, 'border-accent2/40 text-accent2'],
                  ['planejado', `Planejadas (${resumoFases.planejado})`, 'border-warn/40 text-warn'],
                  ['ideia', `Ideias (${resumoFases.ideia})`, 'border-line text-muted'],
                  [
                    'nao_validada',
                    `Não validadas (${resumoFases.nao_validada})`,
                    'border-amber-400/40 text-amber-300',
                  ],
                  ['divergente', `Divergentes (${resumoFases.divergente})`, 'border-err/45 text-err'],
                ] as const
              ).map(([k, rotulo, cor]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFaseFiltro(k)}
                  className={`rounded-full border px-2.5 py-0.5 font-medium transition ${
                    faseFiltro === k ? 'bg-accent/20 border-accent text-accent' : `${cor} bg-bg hover:border-accent/60`
                  }`}
                >
                  {rotulo}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCampanhaFiltro(campanhaFiltro === 'avulsas' ? null : 'avulsas')}
                className={`ml-auto rounded-full border px-2.5 py-0.5 font-medium transition ${
                  campanhaFiltro === 'avulsas'
                    ? 'border-accent bg-accent/20 text-accent'
                    : 'border-line bg-bg text-muted hover:text-txt'
                }`}
              >
                Só avulsas ({ativas.filter((p) => p.campanha_id == null).length})
              </button>
            </div>
          )}

          {msgAcao && <p className="text-[11px] text-ok">{msgAcao}</p>}
        </header>

        {/* Formulário Nova Publicação */}
        {criando && (
          <div className="flex flex-col gap-2 border-b border-line bg-panel2/60 p-3 text-[12px]">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4">
              <select
                value={novaCampanhaId}
                onChange={(e) => setNovaCampanhaId(e.target.value)}
                aria-label="Campanha pai"
                className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              >
                <option value="">Sem campanha (Avulsa)</option>
                {campanhas.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    Campanha #{c.id} — {c.titulo}
                  </option>
                ))}
              </select>
              <select
                value={novoFormato}
                onChange={(e) =>
                  setNovoFormato(e.target.value as 'story' | 'feed' | 'carrossel' | 'reels')
                }
                aria-label="Formato"
                className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              >
                <option value="story">Formato: Story (9:16)</option>
                <option value="feed">Formato: Post Feed (4:5)</option>
                <option value="carrossel">Formato: Carrossel (4:5)</option>
                <option value="reels">Formato: Reels (9:16)</option>
              </select>
              <select
                value={novaCategoria}
                onChange={(e) =>
                  setNovaCategoria(e.target.value as 'promocao' | 'post' | 'campanha')
                }
                aria-label="Categoria"
                className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              >
                <option value="post">Categoria: Post</option>
                <option value="promocao">Categoria: Condição Especial</option>
                <option value="campanha">Categoria: Campanha</option>
              </select>
              <select
                value={novoPilar}
                onChange={(e) => setNovoPilar(e.target.value as PilarInstagram)}
                aria-label="Pilar"
                className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              >
                <option value="Ofertas">Pilar: Ofertas</option>
                <option value="Portfólio">Pilar: Portfólio</option>
                <option value="Educação">Pilar: Educação</option>
                <option value="Filosofia">Pilar: Filosofia</option>
                <option value="Bastidores">Pilar: Bastidores</option>
                <option value="Marco">Pilar: Marco</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={novoEstado}
                onChange={(e) => setNovoEstado(e.target.value as 'ideia' | 'planejado' | 'finalizado')}
                aria-label="Estado inicial"
                className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              >
                <option value="ideia">Estado: Ideia</option>
                <option value="planejado">Estado: Planejado</option>
                <option value="finalizado">Estado: Finalizado</option>
              </select>
              <input
                type="date"
                value={novoDia}
                onChange={(e) => setNovoDia(e.target.value)}
                aria-label="Data"
                className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              />
              <input
                type="text"
                value={novaHora}
                onChange={(e) => setNovaHora(e.target.value)}
                placeholder="Horário (ex. 12:00)"
                className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              />
            </div>

            <input
              type="text"
              value={novoTitulo}
              onChange={(e) => setNovoTitulo(e.target.value)}
              placeholder="Título / Chamada da publicação…"
              className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2.5 py-1 text-txt"
            />
            <textarea
              rows={2}
              value={novaLegenda}
              onChange={(e) => setNovaLegenda(e.target.value)}
              placeholder="Legenda / Copy (opcional para stories)…"
              className="rounded-[7px] border border-line bg-panel px-2.5 py-1.5 text-txt"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCriando(false)}
                className="rounded-[7px] border border-line px-3 py-1 text-[11px] text-muted"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!novoTitulo.trim() || criarPub.isPending}
                onClick={() => criarPub.mutate()}
                className="rounded-[7px] bg-accent px-3 py-1 text-[11px] font-semibold text-black disabled:opacity-40"
              >
                {criarPub.isPending ? 'Salvando…' : 'Criar publicação'}
              </button>
            </div>
          </div>
        )}

        {/* ── 3. CONTEÚDO PRINCIPAL ───────────────────────────────────────── */}
        {filtradas.length === 0 ? (
          <div className="px-4 py-8 text-center text-[12px] text-muted">
            {verArquivadas
              ? 'Nenhuma publicação arquivada ainda.'
              : 'Nenhuma publicação encontrada com estes filtros.'}
          </div>
        ) : modoVisao === 'campanha' ? (
          <div className="divide-y divide-line">
            {gruposPorCampanha.secoesCamp.map(({ campanha: c, itens }) => {
              const chave = `camp_${c.id}`
              const fechada = !!recolhidas[chave]
              const est = CAMPANHA_ESTADO_ESTILO[c.estado] ?? CAMPANHA_ESTADO_ESTILO.planejada
              const pct = c.total_ativas > 0 ? Math.round((c.publicadas / c.total_ativas) * 100) : 0
              return (
                <div key={chave}>
                  <div className="flex flex-wrap items-center gap-2 bg-panel2/50 px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSecao(chave)}
                      className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-left hover:text-accent"
                    >
                      {fechada ? (
                        <ChevronRight size={14} className="shrink-0 text-muted" />
                      ) : (
                        <ChevronDown size={14} className="shrink-0 text-muted" />
                      )}
                      <FolderKanban size={13} className="shrink-0 text-accent" />
                      <span className="font-mono text-[11px] font-semibold text-accent">#{c.id}</span>
                      <span className="truncate font-semibold text-[12.5px] text-txt">{c.titulo}</span>
                      <span className={`rounded-full border px-2 py-0.2 text-[10px] font-semibold ${est.classe}`}>
                        {est.rotulo}
                      </span>
                      {c.atrasada && (
                        <span className="rounded-full border border-err/50 bg-err/15 px-2 py-0.2 text-[10px] font-semibold text-err">
                          Prazo vencido
                        </span>
                      )}
                      <span className="font-mono text-[10.5px] text-muted">
                        {fmtDataCurta(c.dia)} → {fmtDataCurta(c.prazo)}
                      </span>
                      <span className="font-mono text-[10.5px] text-muted tabular-nums">
                        · {c.publicadas}/{c.total_ativas} pub ({pct}%)
                      </span>
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                      <button
                        type="button"
                        onClick={() => abrirNovaNaCampanha(c.id)}
                        className="inline-flex items-center gap-1 rounded-[6px] border border-accent/40 bg-accent/10 px-2 py-1 font-medium text-accent hover:bg-accent/20"
                      >
                        <Plus size={11} />
                        Nova peça
                      </button>
                      {onAbrirCampanhaNoDebug && (
                        <button
                          type="button"
                          onClick={() => onAbrirCampanhaNoDebug(c.id)}
                          className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-panel px-2 py-1 text-muted hover:border-accent hover:text-txt"
                        >
                          <Layers size={11} />
                          Debug
                        </button>
                      )}
                      {c.publicadas > 0 && (
                        <button
                          type="button"
                          disabled={arquivarPublicadosDaCampanha.isPending}
                          onClick={() => {
                            if (
                              confirm(
                                `Arquivar as ${c.publicadas} publicação(ões) já publicada(s) da Campanha #${c.id}? Peças em ideia, planejamento ou não validadas permanecem ativas.`,
                              )
                            ) {
                              arquivarPublicadosDaCampanha.mutate(c)
                            }
                          }}
                          title="Arquivamento por fase: move apenas os itens já publicados para a gaveta Arquivadas"
                          className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-panel px-2 py-1 text-muted hover:border-accent hover:text-txt disabled:opacity-40"
                        >
                          <Archive size={11} />
                          Arquivar pub ({c.publicadas})
                        </button>
                      )}
                    </div>
                  </div>
                  {!fechada && (() => {
                    const pilhasLista = agruparEmPilhasPorDia(itens)
                    const focoAtual = pilhaFocoCamp[chave] ?? null
                    const pilhasVisiveis = focoAtual
                      ? pilhasLista.filter((pl) => pl.chave === focoAtual)
                      : pilhasLista
                    const fotosCampanha: string[] = []
                    for (const pl of pilhasLista) {
                      for (const f of pl.fotos) {
                        if (!fotosCampanha.includes(f)) fotosCampanha.push(f)
                        if (fotosCampanha.length >= 3) break
                      }
                      if (fotosCampanha.length >= 3) break
                    }
                    return (
                      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px]">
                        {/* Coluna principal (estilo Hub): lista completa preservando textos, legendas, alertas e ações */}
                        <div className="min-w-0 divide-y divide-line/60 lg:border-r lg:border-line/70">
                          {itens.length === 0 ? (
                            <p className="px-4 py-4 text-[11.5px] text-muted">
                              Nenhuma peça desta campanha corresponde ao filtro atual.
                            </p>
                          ) : (
                            <>
                              {focoAtual && (
                                <div className="flex items-center justify-between gap-2 bg-amber-400/10 px-3.5 py-2 text-[11px]">
                                  <span className="text-txt">
                                    Filtrado na pilha:{' '}
                                    <strong className="text-amber-200">
                                      {pilhasVisiveis[0]?.rotulo ?? focoAtual}
                                    </strong>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => alternarFocoPilha(chave, null)}
                                    className="font-medium text-amber-200 hover:underline"
                                  >
                                    Voltar para Campanha #{c.id} ({pilhasLista.length} pilhas)
                                  </button>
                                </div>
                              )}
                              {pilhasVisiveis.map((pl) => {
                                const ehStory = pl.formato === 'story'
                                const idsLabel = pl.itens
                                  .map((i) => (i.palacio_id != null ? `#${i.palacio_id}` : ''))
                                  .filter(Boolean)
                                  .join(', ')
                                const tudoPub =
                                  pl.itens.length > 0 && pl.pubCount === pl.itens.length
                                const parcialPub = pl.pubCount > 0 && !tudoPub
                                const seloTxt = tudoPub
                                  ? 'Postado'
                                  : parcialPub
                                    ? `Parcial (${pl.pubCount}/${pl.itens.length})`
                                    : pl.agendCount > 0
                                      ? 'Agendado'
                                      : pl.fotos.length > 0
                                        ? 'Planejado'
                                        : 'Sem foto'
                                const seloCor = tudoPub
                                  ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
                                  : parcialPub
                                    ? 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                                    : pl.agendCount > 0
                                      ? 'border-accent2/45 bg-accent2/15 text-accent2'
                                      : pl.fotos.length > 0
                                        ? 'border-sky-400/40 bg-sky-400/15 text-sky-200'
                                        : 'border-line bg-panel text-muted'
                                return (
                                  <div key={`${chave}::grp::${pl.chave}`}>
                                    {/* Faixa com a mesma cor do Debug das artes (fúcsia = Story, azul = Post/Carrossel) */}
                                    <div
                                      className={`flex flex-wrap items-center gap-2 border-l-2 px-3.5 py-1.5 text-[11px] ${
                                        ehStory
                                          ? 'border-l-fuchsia-400/80 bg-[#2b0f30]/55'
                                          : 'border-l-sky-400/80 bg-[#0f2438]/55'
                                      }`}
                                    >
                                      <span
                                        className={`rounded px-1.5 py-0.2 font-mono text-[9px] font-bold uppercase ${
                                          ehStory
                                            ? 'bg-fuchsia-400/20 text-fuchsia-200'
                                            : 'bg-sky-400/20 text-sky-200'
                                        }`}
                                      >
                                        {pl.formato}
                                      </span>
                                      <span className="font-semibold text-txt">{pl.rotulo}</span>
                                      {idsLabel && (
                                        <span className="font-mono text-[10.5px] text-white/80">
                                          {idsLabel}
                                        </span>
                                      )}
                                      <span
                                        className={`rounded-full border px-1.5 py-0.2 text-[9.5px] font-semibold ${seloCor}`}
                                      >
                                        {seloTxt}
                                      </span>
                                      <span className="ml-auto font-mono text-[10px] text-muted tabular-nums">
                                        {pl.itens.length > 1
                                          ? `${pl.itens.length} frames`
                                          : '1 peça'}
                                        {pl.fotos.length > 0 ? ` · ${pl.fotos.length} img` : ''}
                                      </span>
                                    </div>
                                    <div
                                      className={`divide-y divide-line/60 border-l-2 ${
                                        ehStory
                                          ? 'border-l-fuchsia-400/45'
                                          : 'border-l-sky-400/45'
                                      }`}
                                    >
                                      {pl.itens.map((p) => (
                                        <PublicacaoCard
                                          key={p.id}
                                          pub={p}
                                          campanhas={campanhas}
                                          mostrarCampanhaBadge={false}
                                          onAbrirFoto={(foto) => setModalPub({ id: p.id, foto })}
                                          onAbrirNoDebug={onAbrirPubNoDebug}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                )
                              })}
                            </>
                          )}
                        </div>

                        {/* Coluna lateral: Padrão visual idêntico ao Debug das artes (Campanha âmbar → Stories fúcsia / Posts azul) */}
                        {pilhasLista.length > 0 && (
                          <aside className="border-t border-line/70 bg-bg/35 p-3 lg:border-t-0">
                            {/* Pilha-mãe: Campanha (âmbar/dourado igual ao Debug das artes) */}
                            <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide text-amber-200/90">
                              <span>Campanha (pilha-mãe)</span>
                              <span className="font-mono text-[9.5px] text-muted">
                                {c.publicadas}/{c.total_ativas} pub
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => alternarFocoPilha(chave, null)}
                              title="Mostrar todas as pilhas desta campanha"
                              className={`group mb-3 flex w-full items-center gap-2.5 rounded-[9px] border p-2 text-left transition ${classeTipoPilha('campanha')} ${
                                focoAtual === null
                                  ? 'ring-2 ring-amber-300/80'
                                  : 'opacity-85 hover:opacity-100'
                              }`}
                            >
                              <div className="relative h-14 w-16 shrink-0">
                                {fotosCampanha.length > 0 ? (
                                  fotosCampanha.map((fotoUrl, idx, arr) => {
                                    const centro = (arr.length - 1) / 2
                                    const off = idx - centro
                                    return (
                                      <span
                                        key={fotoUrl}
                                        className="absolute left-1/2 top-1/2 shadow-[0_3px_10px_rgba(0,0,0,0.55)] transition-transform group-hover:scale-105"
                                        style={{
                                          transform: `translate(-50%,-50%) rotate(${off * 8}deg) translateX(${off * 12}px)`,
                                          zIndex: idx + 1,
                                        }}
                                      >
                                        <ThumbImg
                                          rel={fotoUrl}
                                          alt={c.titulo}
                                          className="h-12 w-9 rounded-[4px] border border-amber-200/40 bg-[#12131a] object-cover"
                                        />
                                      </span>
                                    )
                                  })
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center rounded-[5px] border border-dashed border-amber-200/35 bg-black/25 text-[9px] text-amber-200/75">
                                    #{c.id}
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="rounded bg-amber-300/20 px-1.5 py-0.2 font-mono text-[8.5px] font-bold uppercase text-amber-200">
                                    CAMPANHA
                                  </span>
                                  <span className="font-mono text-[10px] font-bold text-amber-200">
                                    #{c.id}
                                  </span>
                                </div>
                                <div className="mt-0.5 truncate text-[11.5px] font-semibold text-white">
                                  {c.titulo}
                                </div>
                                <div className="mt-0.5 font-mono text-[9.5px] text-amber-100/80 tabular-nums">
                                  {pilhasLista.length} pilhas · {itens.length} peças
                                </div>
                              </div>
                            </button>

                            {/* Subpilhas da campanha (fúcsia = Story, azul = Post/Carrossel) */}
                            <div className="mb-2 flex items-center justify-between gap-2 border-t border-line/60 pt-2.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                              <span className="flex items-center gap-1.5">
                                <Layers size={11} className="text-accent" />
                                Pilhas dentro da campanha ({pilhasLista.length})
                              </span>
                              {focoAtual && (
                                <button
                                  type="button"
                                  onClick={() => alternarFocoPilha(chave, null)}
                                  className="normal-case font-medium text-amber-200 hover:underline"
                                >
                                  Todas
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                              {pilhasLista.map((pl) => {
                                const ehStory = pl.formato === 'story'
                                const tipoCor = ehStory ? 'story' : 'post'
                                const ativa = focoAtual === pl.chave
                                const tudoPub =
                                  pl.itens.length > 0 && pl.pubCount === pl.itens.length
                                const parcialPub = pl.pubCount > 0 && !tudoPub
                                const temFoto = pl.fotos.length > 0
                                const seloTxt = tudoPub
                                  ? 'Postado'
                                  : parcialPub
                                    ? `Parcial ${pl.pubCount}/${pl.itens.length}`
                                    : pl.agendCount > 0
                                      ? 'Agendado'
                                      : temFoto
                                        ? 'Planejado'
                                        : 'Sem foto'
                                const seloCor = tudoPub
                                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                                  : parcialPub
                                    ? 'border-amber-400/50 bg-amber-400/20 text-amber-200'
                                    : pl.agendCount > 0
                                      ? 'border-accent2/50 bg-accent2/20 text-accent2'
                                      : temFoto
                                        ? 'border-white/25 bg-black/30 text-white/90'
                                        : 'border-white/15 bg-black/25 text-white/60'
                                const idsLabel = pl.itens
                                  .map((i) => (i.palacio_id != null ? `#${i.palacio_id}` : ''))
                                  .filter(Boolean)
                                  .join(', ')
                                return (
                                  <button
                                    key={`${chave}::side::${pl.chave}`}
                                    type="button"
                                    onClick={() => alternarFocoPilha(chave, pl.chave)}
                                    className={`group flex items-center gap-2.5 rounded-[9px] border p-2 text-left transition ${classeTipoPilha(tipoCor)} ${
                                      ativa
                                        ? 'ring-2 ring-white/80 brightness-110'
                                        : 'opacity-90 hover:opacity-100'
                                    }`}
                                  >
                                    {/* Leque visual de até 3 imagens */}
                                    <div className="relative h-14 w-16 shrink-0">
                                      {temFoto ? (
                                        pl.fotos.slice(0, 3).map((fotoUrl, idx, arr) => {
                                          const centro = (arr.length - 1) / 2
                                          const off = idx - centro
                                          return (
                                            <span
                                              key={fotoUrl}
                                              className="absolute left-1/2 top-1/2 shadow-[0_3px_10px_rgba(0,0,0,0.55)] transition-transform group-hover:scale-105"
                                              style={{
                                                transform: `translate(-50%,-50%) rotate(${off * 8}deg) translateX(${off * 12}px)`,
                                                zIndex: idx + 1,
                                              }}
                                            >
                                              <ThumbImg
                                                rel={fotoUrl}
                                                alt={pl.rotulo}
                                                className="h-12 w-9 rounded-[4px] border border-white/30 bg-[#12131a] object-cover"
                                              />
                                            </span>
                                          )
                                        })
                                      ) : (
                                        <div className="flex h-full w-full items-center justify-center rounded-[5px] border border-dashed border-white/25 bg-black/25 text-[9px] text-white/65">
                                          sem img
                                        </div>
                                      )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          className={`rounded px-1 py-0.2 font-mono text-[8.5px] font-bold uppercase ${
                                            ehStory
                                              ? 'bg-fuchsia-400/25 text-fuchsia-200'
                                              : 'bg-sky-400/25 text-sky-200'
                                          }`}
                                        >
                                          {pl.formato}
                                        </span>
                                        <span className="truncate text-[11.5px] font-semibold text-white">
                                          {pl.rotulo}
                                        </span>
                                      </div>
                                      <div className="mt-0.5 truncate font-mono text-[10px] text-white/80">
                                        {idsLabel || `${pl.itens.length} peça(s)`}
                                      </div>
                                      <div className="mt-1 flex flex-wrap items-center gap-1">
                                        <span
                                          className={`rounded-full border px-1.5 py-0.2 text-[9px] font-semibold ${seloCor}`}
                                        >
                                          {seloTxt}
                                        </span>
                                        <span className="font-mono text-[9.5px] text-white/75 tabular-nums">
                                          {pl.itens.length > 1
                                            ? `${pl.itens.length} frames`
                                            : '1 peça'}
                                          {pl.fotos.length > 0 ? ` · ${pl.fotos.length} img` : ''}
                                        </span>
                                      </div>
                                    </div>
                                  </button>
                                )
                              })}
                            </div>
                          </aside>
                        )}
                      </div>
                    )
                  })()}
                </div>
              )
            })}

            {gruposPorCampanha.avulsas.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => toggleSecao('avulsas')}
                  className="flex w-full items-center gap-2 bg-panel2/40 px-3.5 py-2.5 text-left hover:bg-panel2"
                >
                  {recolhidas.avulsas ? (
                    <ChevronRight size={14} className="text-muted" />
                  ) : (
                    <ChevronDown size={14} className="text-muted" />
                  )}
                  <span className="font-semibold text-[12.5px] text-txt">
                    Publicações Avulsas (fora de campanha)
                  </span>
                  <span className="ml-auto font-mono text-[11px] text-muted tabular-nums">
                    {gruposPorCampanha.avulsas.length}
                  </span>
                </button>
                {!recolhidas.avulsas && (
                  <div className="divide-y divide-line/60">
                    {gruposPorCampanha.avulsas.map((p) => (
                      <PublicacaoCard
                        key={p.id}
                        pub={p}
                        campanhas={campanhas}
                        mostrarCampanhaBadge
                        onAbrirFoto={(foto) => setModalPub({ id: p.id, foto })}
                        onAbrirNoDebug={onAbrirPubNoDebug}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : modoVisao === 'fases' ? (
          <div className="divide-y divide-line">
            {gruposPorFase.map((b) => (
              <div key={b.chave}>
                <div className="flex items-center gap-2 bg-panel2/50 px-3.5 py-2 text-[12px] font-semibold">
                  <span className={b.cor}>{b.titulo}</span>
                  <span className="rounded-full bg-panel px-2 py-0.2 font-mono text-[10.5px] text-muted tabular-nums">
                    {b.itens.length}
                  </span>
                </div>
                <div className="divide-y divide-line/60">
                  {b.itens.map((p) => (
                    <PublicacaoCard
                      key={p.id}
                      pub={p}
                      campanhas={campanhas}
                      mostrarCampanhaBadge
                      onAbrirFoto={(foto) => setModalPub({ id: p.id, foto })}
                      onAbrirNoDebug={onAbrirPubNoDebug}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-line/60">
            {filtradas.map((p) => (
              <PublicacaoCard
                key={p.id}
                pub={p}
                campanhas={campanhas}
                mostrarCampanhaBadge
                onAbrirFoto={(foto) => setModalPub({ id: p.id, foto })}
                onAbrirNoDebug={onAbrirPubNoDebug}
              />
            ))}
          </div>
        )}
      </section>
        </div>
      </div>

      {pubModal && (
        <ModalFotoChamado
          chamado={publicacaoParaChamado(pubModal)}
          fotoInicial={modalPub?.foto}
          salvando={editar.isPending}
          aoFechar={() => setModalPub(null)}
          aoSalvarFoto={salvarFotoModal}
        />
      )}
    </div>
  )
}
