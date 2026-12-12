import { ChevronLeft, ChevronRight, Images, Pause, Play, Search, X } from 'lucide-react'
import { Fragment, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { post, tokenDoPainel } from '../../lib/api'
import type { DebugArteItem, DebugArtesDados } from '../mercurio/ponteMercurio'

function urlArte(rel: string): string {
  if (typeof window === 'undefined') return rel
  return window.location.port === '8770' ? `http://127.0.0.1:8776${rel}` : rel
}

function tipoDaPilha(p: { chave: string; tipo?: string }): string {
  if (p.tipo) return p.tipo
  if (p.chave.startsWith('story-')) return 'story'
  if (p.chave.startsWith('campanha-')) return 'campanha'
  if (p.chave.startsWith('minha:') || p.chave.startsWith('pilha-')) return 'minha'
  return 'post'
}

function rotuloTipoPilha(tipo: string): string {
  if (tipo === 'campanha') return 'CAMPANHA'
  if (tipo === 'story') return 'STORY'
  if (tipo === 'minha') return 'SUA PILHA'
  if (tipo === 'colecao') return 'ORIGEM'
  return 'POST'
}

function secaoDePilha(tipo: string): string {
  if (tipo === 'campanha') return 'Campanhas'
  if (tipo === 'colecao') return 'Coleções de origem'
  return 'Posts, stories e reels'
}

function ordemSecaoPilha(tipo: string): number {
  if (tipo === 'campanha') return 0
  if (tipo === 'colecao') return 2
  return 1
}

function classeTipoPilha(tipo: string): string {
  if (tipo === 'campanha') return 'border-amber-300/70 bg-[#3a2a0a] ring-1 ring-amber-300/50'
  if (tipo === 'story') return 'border-fuchsia-300/60 bg-[#2b0f30] ring-1 ring-fuchsia-300/40'
  if (tipo === 'colecao') return 'border-dashed border-white/25 bg-[#171a22]'
  if (tipo === 'minha') return 'border-dashed border-white/50 bg-[#7a1414]'
  return 'border-sky-300/60 bg-[#0f2438] ring-1 ring-sky-300/40'
}

function estadoArteDe(it: DebugArteItem): string {
  if (it.estado_arte === 'final') return 'final'
  if (it.estado_arte === 'matriz' && (it.palacio_id != null || (it.publicacoes?.length ?? 0) > 0))
    return 'formacao'
  return 'matriz'
}

function rotuloEstadoArte(estado: string): string {
  if (estado === 'final') return 'FINAL'
  if (estado === 'formacao') return 'EM FORMAÇÃO'
  return 'MATRIZ'
}

function rotuloEstadoPost(
  v?: { estado_post?: string; feito?: boolean } | null,
  postado?: boolean,
): string {
  if (postado || v?.feito || v?.estado_post === 'publicado') return 'Postado'
  if (v?.estado_post === 'agendado') return 'Agendado'
  if (v?.estado_post === 'nao_publicado') return 'Não publicado'
  if (v?.estado_post === 'ideia') return 'Ideia'
  return v ? 'Planejado' : ''
}

const ORDEM_ESTADO_ARTE: Record<string, number> = { matriz: 0, formacao: 1, final: 2 }

const CABECALHO_LINHA_AVULSA: Record<string, { rotulo: string; detalhe: string }> = {
  matriz: {
    rotulo: 'Matrizes transparentes',
    detalhe: 'PNG transparente, sem moldura — arrasta duas cartas e nasce uma pilha nova',
  },
  formacao: {
    rotulo: 'Em formação',
    detalhe: 'matriz já ligada a uma publicação, ainda sem fundo',
  },
  final: {
    rotulo: 'Finais com moldura',
    detalhe: 'fundo e moldura já colocados, prontos a associar',
  },
}

function fundoArte(it: DebugArteItem): string {
  // Vermelho = transparente sem moldura; escuro proprio = moldura ja incluida.
  return estadoArteDe(it) === 'final' ? 'bg-[#0c0d13]' : 'bg-[#7a1414]'
}

function ThumbImg({ rel, alt, className }: { rel: string; alt: string; className?: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let cancelado = false
    let url = ''
    const tok = tokenDoPainel()
    fetch(urlArte(rel), { headers: tok ? { 'X-Panel-Token': tok } : undefined })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((blob) => {
        if (cancelado) return
        url = URL.createObjectURL(blob)
        setSrc(url)
      })
      .catch(() => {})
    return () => {
      cancelado = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [rel])
  if (!src) return <span className={className} aria-label={alt} />
  return <img src={src} alt={alt} loading="lazy" draggable={false} className={className} />
}

export function DebugArtes({ dados }: { dados?: DebugArtesDados }) {
  const [texto, setTexto] = useState('')
  const [serie, setSerie] = useState('')
  const [grupo, setGrupo] = useState('acervo')
  const [aberta, setAberta] = useState<DebugArteItem | null>(null)
  const [abertaGrande, setAbertaGrande] = useState(false)
  const abrirEditor = (it: DebugArteItem | null) => {
    setAbertaGrande(false)
    setAberta(it)
  }
  const abrirGrande = (it: DebugArteItem | null) => {
    setAbertaGrande(true)
    setAberta(it)
  }
  const fecharAberta = () => {
    setAberta(null)
    setAbertaGrande(false)
  }
  const [deckIdx, setDeckIdx] = useState(0)
  const [usadas, setUsadas] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('debug-usadas-v1') || '[]') as string[]
    } catch {
      return []
    }
  })
  const [pilhasNomeadas, setPilhasNomeadas] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('debug-pilhas-v1') || '{}') as Record<string, string>
    } catch {
      return {}
    }
  })
  const [verUsadas, setVerUsadas] = useState(false)
  const [soNaoPostadas, setSoNaoPostadas] = useState(false)
  const [filtroPilha, setFiltroPilha] = useState<string | null>(null)
  const [pilhaAtiva, setPilhaAtiva] = useState('todas')
  const [orgPilhas, setOrgPilhas] = useState<'secoes' | 'espalhadas'>('secoes')
  const [draftTitulo, setDraftTitulo] = useState('')
  const [draftNomeFicheiro, setDraftNomeFicheiro] = useState('')
  const [draftPapel, setDraftPapel] = useState('')
  const [draftPalacio, setDraftPalacio] = useState('')
  const [draftSerie, setDraftSerie] = useState('')
  const [draftPreco, setDraftPreco] = useState('')
  const [draftArte, setDraftArte] = useState('')
  const [draftValor, setDraftValor] = useState('')
  const [draftFinalidade, setDraftFinalidade] = useState('')
  const [draftCampanha, setDraftCampanha] = useState('')
  const [draftAgente, setDraftAgente] = useState('')
  const [draftCorrecao, setDraftCorrecao] = useState('')
  const [draftPrioChamado, setDraftPrioChamado] = useState('normal')
  const [draftProvedor, setDraftProvedor] = useState('gemini')
  const [draftPrompt, setDraftPrompt] = useState('')
  const [draftFormatoMontar, setDraftFormatoMontar] = useState('post')
  const [draftFundoNome, setDraftFundoNome] = useState('')
  const [camadas, setCamadas] = useState<Array<{
    tipo: 'imagem' | 'texto'
    nome?: string
    grupo?: string
    texto?: string
    x: number
    y: number
    largura?: number
    opacidade?: number
    tamanho?: number
    cor?: string
  }>>([])
  const [novaCamadaTexto, setNovaCamadaTexto] = useState('')
  const [previewCamadasSrc, setPreviewCamadasSrc] = useState('')
  const [versoesCamadas, setVersoesCamadas] = useState<Array<{ id: number; arquivo: string; palacio_id: number | null; autor: string; criado_em: string }>>([])
  const [draftDia, setDraftDia] = useState(() => new Date().toLocaleDateString('en-CA'))
  const [unidadeMsg, setUnidadeMsg] = useState('')
  const [unidadeGuardando, setUnidadeGuardando] = useState(false)
  const qc = useQueryClient()
  const [pilhaSelecionada, setPilhaSelecionada] = useState<string | null>(null)
  const [origemPilha, setOrigemPilha] = useState<string | null>(null)
  const [dragAlvo, setDragAlvo] = useState<string | null>(null)
  const [dragMsg, setDragMsg] = useState('')
  const [tocando, setTocando] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem('debug-usadas-v1', JSON.stringify(usadas))
    } catch {
      /* sem persistência */
    }
  }, [usadas])
  useEffect(() => {
    try {
      localStorage.setItem('debug-pilhas-v1', JSON.stringify(pilhasNomeadas))
    } catch {
      /* sem persistência */
    }
  }, [pilhasNomeadas])
  useEffect(() => {
    const t = window.setTimeout(() => {
      const tok = tokenDoPainel()
      fetch(urlArte('/ponte-admin/arte/pilhas-sync'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({ pilhas: pilhasNomeadas }),
      }).catch(() => {})
    }, 800)
    return () => window.clearTimeout(t)
  }, [pilhasNomeadas])

  useEffect(() => {
    setDeckIdx(0)
    setTocando(false)
  }, [grupo, serie, texto, pilhaSelecionada])

  const grupos = dados?.grupos ?? {}
  const chaves = Object.keys(grupos).filter((c) => (grupos[c]?.total ?? 0) > 0)
  const totalGeral = chaves.reduce((s, c) => s + (grupos[c]?.total ?? 0), 0)

  const itens = useMemo(() => {
    const base = (grupo ? [grupos[grupo]] : chaves.map((c) => grupos[c])).flatMap(
      (g) => g?.itens ?? [],
    )
    const q = texto.trim().toLowerCase()
    return base.filter((it) => {
      if (serie && it.serie !== serie) return false
      if (soNaoPostadas && it.postado) return false
      if (!q) return true
      return `${it.numero ?? ''} ${it.nome} ${it.serie ?? ''} ${it.preco ?? ''} ${it.uso ?? ''}`
        .toLowerCase()
        .includes(q)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dados, grupo, serie, texto, soNaoPostadas])

  const chaveItem = (it: DebugArteItem) => `${it.grupo}:${it.nome}`
  const nomesPilhas = useMemo(() => [...new Set(Object.values(pilhasNomeadas))].sort(), [pilhasNomeadas])
  const acervoTodos = dados?.grupos?.acervo?.itens ?? []
  const acervoRestantes = acervoTodos.filter((it) => !usadas.includes(chaveItem(it)))
  const acervoPostadas = acervoTodos.filter((it) => it.postado).length
  const numerosAcervo = new Set<number>()
  for (const i of acervoTodos) if (i.numero != null) numerosAcervo.add(i.numero)
  const nomesCanonicos = new Set<string>()
  for (const c of Object.keys(grupos)) {
    if (c === 'posts') continue
    for (const i of grupos[c]?.itens ?? []) nomesCanonicos.add(i.nome)
  }
  const visivelNaGrelha = (it: DebugArteItem) => {
    if (grupo !== '') return true
    if (it.grupo === 'acervo') return false
    if (it.grupo === 'previas' && it.numero != null && numerosAcervo.has(it.numero)) return false
    if (it.grupo === 'posts' && nomesCanonicos.has(it.nome)) return false
    return true
  }

  const gruposPilha = useMemo(() => {
    if (dados?.pilhas?.length) {
      const canonico = new Map<string, DebugArteItem>()
      for (const c of Object.keys(grupos)) {
        for (const it of grupos[c]?.itens ?? []) canonico.set(chaveItem(it), it)
      }
      const resolver = (it: DebugArteItem) => canonico.get(chaveItem(it)) ?? it
      const resolveLista = (lst?: DebugArteItem[]) =>
        (lst ?? []).map(resolver).sort((a, b) => a.nome.localeCompare(b.nome))
      const pilhas = (dados.pilhas ?? []).map((p) => {
        const itens = resolveLista(p.itens)
        return {
          chave: p.chave,
          rotulo: p.rotulo,
          tipo: tipoDaPilha(p),
          campanha_id: p.campanha_id ?? null,
          pais: p.pais ?? [],
          palacio_ids: p.palacio_ids ?? [],
          posts: p.posts,
          stories: p.stories,
          cartas: p.cartas,
          itens,
          postados: p.postados ?? itens.filter((i) => i.postado).length,
        }
      })
      const subpilhas = (dados.subpilhas ?? []).map((p) => {
        const itens = resolveLista(p.itens)
        return {
          chave: p.chave,
          rotulo: p.rotulo,
          tipo: tipoDaPilha(p),
          campanha_id: p.campanha_id ?? null,
          pais: p.pais ?? [],
          palacio_ids: p.palacio_ids ?? [],
          posts: p.posts,
          stories: p.stories,
          cartas: p.cartas,
          itens,
          postados: p.postados ?? itens.filter((i) => i.postado).length,
        }
      })
      const porNomeSrv = new Map<string, DebugArteItem[]>()
      for (const [k, nomePilha] of Object.entries(pilhasNomeadas)) {
        const sep = k.indexOf(':')
        if (sep < 0) continue
        const encontrado = canonico.get(k)
        if (!encontrado) continue
        const arr = porNomeSrv.get(nomePilha) ?? []
        arr.push(encontrado)
        porNomeSrv.set(nomePilha, arr)
      }
      for (const [nomePilha, lst] of porNomeSrv) {
        const existenteSrv = pilhas.find((x) => x.rotulo === nomePilha)
        if (existenteSrv) {
          const chavesExist = new Set(existenteSrv.itens.map(chaveItem))
          for (const itNomeada of lst) {
            if (!chavesExist.has(chaveItem(itNomeada))) existenteSrv.itens.push(itNomeada)
          }
          existenteSrv.itens.sort((a, b) => a.nome.localeCompare(b.nome))
          existenteSrv.postados = existenteSrv.itens.filter((i) => i.postado).length
          existenteSrv.cartas = existenteSrv.itens.length
          continue
        }
        pilhas.push({
          chave: `minha:${nomePilha}`,
          rotulo: nomePilha,
          tipo: 'minha',
          campanha_id: null,
          pais: [],
          palacio_ids: [],
          posts: undefined,
          stories: undefined,
          cartas: undefined,
          itens: [...lst].sort((a, b) => a.nome.localeCompare(b.nome)),
          postados: lst.filter((i) => i.postado).length,
        })
      }
      pilhas.sort((a, b) => a.rotulo.localeCompare(b.rotulo))
      return { pilhas, subpilhas, avulsas: (dados.avulsas ?? []).map(resolver) }
    }
    const mapa = new Map<string, DebugArteItem[]>()
    const avulsas: DebugArteItem[] = []
    const push = (k: string, it: DebugArteItem) => {
      const arr = mapa.get(k) ?? []
      arr.push(it)
      mapa.set(k, arr)
    }
    for (const c of Object.keys(grupos)) {
      for (const it of grupos[c]?.itens ?? []) {
        if (c === 'acervo') push('acervo', it)
        else if (c === 'previas') {
          if (it.numero == null || !numerosAcervo.has(it.numero)) avulsas.push(it)
        } else if (c === 'posts' || c === 'flash') {
          const mStory = it.nome.match(/^story_(\d{4})(\d{2})(\d{2})_/)
          const mData = it.nome.match(/^(\d{2})-(\d{2})-story-/)
          if (mStory) push(`story-${mStory[1]}${mStory[2]}${mStory[3]}`, it)
          else if (it.formato === 'story' && it.dia_palacio)
            push(`story-${it.dia_palacio.replaceAll('-', '')}`, it)
          else if (mData) push(`story-2026${mData[2]}${mData[1]}`, it)
          else if (it.post_ref) push(`campanha-${it.post_ref.campanha_id}`, it)
          else if (it.dia_palacio) push(`postday-${it.dia_palacio}`, it)
          else if (c === 'flash') push(c, it)
          else avulsas.push(it)
        } else push(c, it)
      }
    }
    const rotuloDe = (k: string): string => {
      if (k.startsWith('story-')) {
        const d = k.slice(6)
        return `Story ${d.slice(6, 8)}/${d.slice(4, 6)}`
      }
      if (k.startsWith('postday-')) {
        const d = k.slice(8)
        return `Posts ${d.slice(8, 10)}/${d.slice(5, 7)}`
      }
      if (k.startsWith('campanha-')) {
        return mapa.get(k)?.[0]?.post_ref?.campanha_nome || 'Campanha'
      }
      if (k.startsWith('minha:')) return k.slice(6)
      return grupos[k]?.rotulo ?? k
    }
    const pilhas = [...mapa.entries()].map(([chave, lst]) => ({
      chave,
      rotulo: rotuloDe(chave),
      tipo: tipoDaPilha({ chave }),
      campanha_id: null as number | null,
      pais: [] as string[],
      palacio_ids: [] as number[],
      posts: undefined as number | undefined,
      stories: undefined as number | undefined,
      cartas: undefined as number | undefined,
      itens: [...lst].sort((a, b) => a.nome.localeCompare(b.nome)),
      postados: lst.filter((i) => i.postado).length,
    }))
    const porNome = new Map<string, DebugArteItem[]>()
    for (const [k, nomePilha] of Object.entries(pilhasNomeadas)) {
      const sep = k.indexOf(':')
      if (sep < 0) continue
      const g = k.slice(0, sep)
      const nomeArq = k.slice(sep + 1)
      const encontrado = (grupos[g]?.itens ?? []).find((i) => i.nome === nomeArq)
      if (!encontrado) continue
      const arr = porNome.get(nomePilha) ?? []
      arr.push(encontrado)
      porNome.set(nomePilha, arr)
    }
    for (const [nomePilha, lst] of porNome) {
      const existenteFb = pilhas.find((x) => x.rotulo === nomePilha)
      if (existenteFb) {
        const chavesExistFb = new Set(existenteFb.itens.map(chaveItem))
        for (const itNomeada of lst) {
          if (!chavesExistFb.has(chaveItem(itNomeada))) existenteFb.itens.push(itNomeada)
        }
        existenteFb.itens.sort((a, b) => a.nome.localeCompare(b.nome))
        existenteFb.postados = existenteFb.itens.filter((i) => i.postado).length
        continue
      }
      pilhas.push({
        chave: `minha:${nomePilha}`,
        rotulo: nomePilha,
        tipo: 'minha',
        campanha_id: null,
        pais: [],
        palacio_ids: [],
        posts: undefined,
        stories: undefined,
        cartas: undefined,
        itens: [...lst].sort((a, b) => a.nome.localeCompare(b.nome)),
        postados: lst.filter((i) => i.postado).length,
      })
    }
    pilhas.sort((a, b) => a.rotulo.localeCompare(b.rotulo))
    return { pilhas, subpilhas: [] as typeof pilhas, avulsas }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dados, pilhasNomeadas])

  const pilhaAtual = pilhaSelecionada
    ? [...gruposPilha.pilhas, ...(gruposPilha.subpilhas ?? [])].find(
        (p) => p.chave === pilhaSelecionada,
      )
    : undefined
  const ehCampanhaSelecionada = !!pilhaAtual && tipoDaPilha(pilhaAtual) === 'campanha'
  const filhasDaCampanha = ehCampanhaSelecionada
    ? (gruposPilha.subpilhas ?? []).filter((sp) => sp.pais?.includes(pilhaSelecionada as string))
    : []

  const chavesItens = useMemo(() => new Set(itens.map(chaveItem)), [itens])
  const pilhaFiltrada = filtroPilha
    ? ((gruposPilha.pilhas.find((p) => p.chave === filtroPilha)?.itens ?? []).filter((it) =>
        chavesItens.has(chaveItem(it)),
      ) as DebugArteItem[])
    : null
  const listaAvulsas = filtroPilha ? (pilhaFiltrada ?? []) : gruposPilha.avulsas
  const linhasAvulsas = useMemo(
    () =>
      filtroPilha
        ? listaAvulsas
        : [...listaAvulsas].sort(
            (a, b) =>
              (ORDEM_ESTADO_ARTE[estadoArteDe(a)] ?? 9) -
                (ORDEM_ESTADO_ARTE[estadoArteDe(b)] ?? 9) || a.nome.localeCompare(b.nome),
          ),
    [filtroPilha, listaAvulsas],
  )

  const sugestoesPublicacoes = useMemo(() => {
    const mapa = new Map<number, string>()
    const rotuloCampanha = (cid?: number | null, chaveCamp?: string): string => {
      if (chaveCamp) {
        const p = (dados?.pilhas ?? []).find((x) => x.chave === chaveCamp)
        if (p) return p.rotulo
      }
      if (cid != null) {
        const p = (dados?.pilhas ?? []).find((x) => x.campanha_id === cid)
        if (p) return p.rotulo
      }
      return ''
    }
    const tipoDe = (fmt?: string, tipoPilha?: string): string => {
      const f = (fmt || '').toLowerCase()
      if (f === 'story' || tipoPilha === 'story') return 'STORY'
      if (f === 'reels' || f === 'reel' || tipoPilha === 'reel') return 'REEL'
      if (f === 'carrossel') return 'CARROSSEL'
      return 'POST'
    }
    for (const sp of dados?.subpilhas ?? []) {
      for (const pid of sp.palacio_ids ?? []) {
        if (mapa.has(pid)) continue
        const it = sp.itens.find((x) => x.palacio_id === pid) ?? sp.itens[0]
        const base = it?.post_ref?.rotulo || sp.rotulo
        const camp =
          rotuloCampanha(sp.campanha_id, sp.pais?.[0]) || it?.post_ref?.campanha_nome || ''
        mapa.set(pid, camp ? `${tipoDe(it?.formato, sp.tipo)} — ${base} · ${camp}` : `${tipoDe(it?.formato, sp.tipo)} — ${base}`)
      }
    }
    for (const g of Object.values(dados?.grupos ?? {})) {
      for (const it of g.itens ?? []) {
        const pid = it.palacio_id ?? it.publicacoes?.[0]?.palacio_id
        if (pid == null || mapa.has(pid)) continue
        const camp = it.post_ref?.campanha_nome || rotuloCampanha(it.campanha_id)
        const base = it.post_ref?.rotulo || it.titulo || it.nome
        mapa.set(pid, camp ? `${tipoDe(it.formato)} — ${base} · ${camp}` : `${tipoDe(it.formato)} — ${base}`)
      }
    }
    return [...mapa.entries()].sort((a, b) => a[0] - b[0])
  }, [dados])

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

  const listaDeck = useMemo(() => {
    let base: DebugArteItem[]
    if (pilhaSelecionada) {
      base =
        [...gruposPilha.pilhas, ...(gruposPilha.subpilhas ?? [])].find(
          (p) => p.chave === pilhaSelecionada,
        )?.itens ?? []
    } else if (grupo === 'acervo') {
      base = itens
    } else {
      return []
    }
    if (!pilhaSelecionada) {
      base = base.filter((it) => verUsadas || !usadas.includes(chaveItem(it)))
      if (pilhaAtiva !== 'todas')
        base = base.filter((it) => pilhasNomeadas[chaveItem(it)] === pilhaAtiva)
    }
    return base
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itens, grupo, verUsadas, usadas, pilhaAtiva, pilhasNomeadas, pilhaSelecionada, gruposPilha])

  const deckItem = listaDeck.length ? listaDeck[Math.min(deckIdx, listaDeck.length - 1)] : null
  const pubDoDeck = deckItem?.pub ?? deckItem?.publicacoes?.[0]
  const pidDoDeck =
    deckItem?.palacio_id ?? pubDoDeck?.palacio_id ?? pilhaAtual?.palacio_ids?.[0]
  const tipoDoDeck = deckItem
    ? deckItem.finalidade ||
      (deckItem.grupo === 'fundos'
        ? 'fundo/textura'
        : estadoArteDe(deckItem) === 'final'
          ? 'frame final'
          : 'desenho/matriz')
    : ''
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

  useEffect(() => {
    if (!tocando || listaDeck.length < 2) return
    const t = window.setInterval(() => {
      setDeckIdx((i) => (i + 1) % listaDeck.length)
    }, 2500)
    return () => window.clearInterval(t)
  }, [tocando, listaDeck.length])
  const listaModal = grupo === 'acervo' ? listaDeck : itens.filter(visivelNaGrelha)
  const idxModal = aberta
    ? listaModal.findIndex((i) => i.grupo === aberta.grupo && i.nome === aberta.nome)
    : -1
  const navegarModal = (dir: 1 | -1) => {
    if (idxModal < 0 || !listaModal.length) return
    const proximo = listaModal[(idxModal + dir + listaModal.length) % listaModal.length]
    if (proximo) setAberta(proximo)
  }

  useEffect(() => {
    if (!aberta) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') navegarModal(1)
      else if (e.key === 'ArrowLeft') navegarModal(-1)
      else if (e.key === 'Escape') fecharAberta()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberta, listaModal])

  const avancarDeck = () => {
    if (deckItem) setDeckIdx((i) => (i + 1) % listaDeck.length)
  }
  const recuarDeck = () => {
    if (deckItem) setDeckIdx((i) => (i - 1 + listaDeck.length) % listaDeck.length)
  }
  const desusarEsta = () => {
    if (!deckItem) return
    const k = chaveItem(deckItem)
    setUsadas((u) => u.filter((x) => x !== k))
  }
  const novaPilha = () => {
    if (!deckItem) return
    const nome = window.prompt('Nome da nova pilha para esta carta:')
    const limpo = (nome || '').trim()
    if (!limpo) return
    setPilhasNomeadas((p) => ({ ...p, [chaveItem(deckItem)]: limpo }))
    setPilhaAtiva(limpo)
    setDeckIdx(0)
  }
  const enviarPng = (file: File | null) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      window.alert('Selecione um arquivo de imagem.')
      return
    }
    if (file.size > 12000000) {
      window.alert('Imagem acima de 12 MB.')
      return
    }
    const leitor = new FileReader()
    leitor.onload = async () => {
      const resultado = typeof leitor.result === 'string' ? leitor.result : ''
      const b64 = resultado.includes(',') ? resultado.split(',').slice(1).join(',') : resultado
      if (!b64) {
        window.alert('Falha ao ler o arquivo.')
        return
      }
      try {
        const tok = tokenDoPainel()
        const resp = await fetch(urlArte('/ponte-admin/arte/upload'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(tok ? { 'X-Panel-Token': tok } : {}),
          },
          body: JSON.stringify({ nome: file.name, base64: b64 }),
        })
        const j = await resp.json().catch(() => null)
        if (!resp.ok || !j?.ok) throw new Error(j?.error || `HTTP ${resp.status}`)
        setDragMsg(`PNG enviado: ${j.nome}`)
        qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Erro no upload')
      }
    }
    leitor.readAsDataURL(file)
  }

  useEffect(() => {
    if (!aberta) return
    setDraftTitulo(aberta.titulo || '')
    setDraftNomeFicheiro(aberta.nome)
    setDraftPapel(aberta.papel || '')
    setDraftPalacio(
      aberta.palacio_id != null
        ? String(aberta.palacio_id)
        : aberta.grupo === 'posts' && aberta.numero != null
          ? String(aberta.numero)
          : '',
    )
    setDraftSerie(aberta.serie || '')
    setDraftPreco(aberta.preco || '')
    setDraftArte(aberta.arte_numero != null ? String(aberta.arte_numero) : '')
    setDraftValor(aberta.valor != null ? String(aberta.valor) : '')
    setDraftFinalidade(aberta.finalidade || '')
    setDraftCampanha(aberta.campanha_id != null ? String(aberta.campanha_id) : '')
    setDraftAgente(aberta.agente || '')
    setDraftCorrecao(aberta.correcao || '')
    setUnidadeMsg('')
  }, [aberta?.grupo, aberta?.nome])

  const guardarUnidade = async (criarPublicacao: boolean) => {
    if (!aberta) return
    const porNome = !['acervo', 'previas', 'recortes'].includes(aberta.grupo)
    if (!porNome && !aberta.numero && !aberta.nome) return
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/unidade'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({
          ...(porNome
            ? {
                serie: draftSerie.trim(),
                preco: draftPreco.trim(),
                arte_numero: draftArte.trim() ? Number(draftArte) : undefined,
                dia: draftDia || undefined,
              }
            : { numero: aberta.numero }),
          grupo: aberta.grupo,
          nome: aberta.nome,
          dia: draftDia || undefined,
                titulo: draftTitulo.trim(),
                agente: draftAgente || undefined,
                correcao: draftCorrecao.trim(),
                valor: draftValor.trim() ? Number(draftValor.replace(',', '.')) : '',
                finalidade: draftFinalidade,
                campanha_id: draftCampanha.trim() ? Number(draftCampanha) : undefined,
          papel: draftPapel,
          palacio_id: draftPalacio.trim() ? Number(draftPalacio) : undefined,
          criar_publicacao: criarPublicacao,
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const dados = (await resp.json()) as { palacio_id?: number | null }
      setUnidadeMsg(
        criarPublicacao && dados.palacio_id != null
          ? `Ligada à publicação #${dados.palacio_id}`
          : 'Unidade guardada',
      )
      if (dados.palacio_id != null) {
        const k = chaveItem(aberta)
        setUsadas((u) => (u.includes(k) ? u : [...u, k]))
      }
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setUnidadeMsg(`Falhou ao guardar: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const acaoPublicacao = async (
    acao: 'adicionar' | 'remover' | 'mover',
    palacioId: number,
    direcao?: number,
  ) => {
    if (!aberta) return
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const porNome = !['acervo', 'previas', 'recortes'].includes(aberta.grupo)
      const resp = await fetch(urlArte('/ponte-admin/arte/unidade'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({
          acao,
          palacio_id: palacioId,
          numero: porNome ? undefined : (aberta.numero ?? undefined),
          arte_numero:
            aberta.arte_numero ?? (draftArte.trim() ? Number(draftArte) : undefined),
          grupo: aberta.grupo,
          nome: aberta.nome,
          papel: draftPapel,
          direcao,
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      setUnidadeMsg(acao === 'remover' ? 'Removida desta publicação' : 'Publicação atualizada')
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setUnidadeMsg(`Falhou: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const vincularItemAPublicacao = async (it: DebugArteItem, palacioId: number) => {
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/unidade'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({
          acao: 'adicionar',
          palacio_id: palacioId,
          numero: it.numero ?? undefined,
          arte_numero: it.arte_numero ?? it.numero ?? undefined,
          grupo: it.grupo,
          nome: it.nome,
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      setDragMsg(`Ligada ao #${palacioId}: ${it.nome}`)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setDragMsg(`Falhou ao ligar ao #${palacioId}: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const criarCampanha = async () => {
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/unidade'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({ acao: 'criar_campanha', titulo: draftTitulo.trim() || 'Campanha' }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const dados = (await resp.json()) as { campanha_id?: number }
      if (dados.campanha_id != null) setDraftCampanha(String(dados.campanha_id))
      setUnidadeMsg(
        dados.campanha_id != null ? `Campanha #${dados.campanha_id} criada (30 dias)` : 'Campanha criada',
      )
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setUnidadeMsg(`Falhou: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const iniciarArrasto = (e: React.DragEvent, it: DebugArteItem) => {
    e.dataTransfer.setData('text/plain', chaveItem(it))
    e.dataTransfer.effectAllowed = 'move'
  }
  const largarSobre = (e: React.DragEvent, destinoItem?: DebugArteItem) => {
    e.preventDefault()
    setDragAlvo(null)
    const chaveArrastada = e.dataTransfer.getData('text/plain')
    if (!chaveArrastada) return
    if (destinoItem && chaveItem(destinoItem) === chaveArrastada) return
    const nomePilha = window.prompt(
      destinoItem
        ? 'Nome da nova pilha para estas duas imagens:'
        : 'Nome da pilha para esta imagem:',
    )
    const limpo = (nomePilha || '').trim()
    if (!limpo) return
    setPilhasNomeadas((p) => {
      const novo = { ...p, [chaveArrastada]: limpo }
      if (destinoItem) novo[chaveItem(destinoItem)] = limpo
      return novo
    })
    setDragMsg(
      destinoItem
        ? `Pilhas juntas em “${limpo}”`
        : `“${chaveArrastada.split(':').slice(1).join(':')}” entrou em “${limpo}”`,
    )
    if (
      !gruposPilha.pilhas.some((x) => x.rotulo === limpo) &&
      !(gruposPilha.subpilhas ?? []).some((x) => x.rotulo === limpo)
    ) {
      setOrigemPilha(null)
      setPilhaSelecionada(`minha:${limpo}`)
      setDeckIdx(0)
    }
    void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
  }

  const juntarPilhasArrasto = (chaveOrigem: string, chaveDestino: string) => {
    const todas = [...gruposPilha.pilhas, ...(gruposPilha.subpilhas ?? [])]
    const origem = todas.find((x) => x.chave === chaveOrigem)
    const destino = todas.find((x) => x.chave === chaveDestino)
    if (!origem || !destino || origem.chave === destino.chave) return
    const nomePilha = window.prompt(
      'Nome da nova pilha para estas duas pilhas:',
      `${destino.rotulo} + ${origem.rotulo}`,
    )
    const limpo = (nomePilha || '').trim()
    if (!limpo) return
    setPilhasNomeadas((prev) => {
      const novo = { ...prev }
      for (const it of [...origem.itens, ...destino.itens]) novo[chaveItem(it)] = limpo
      return novo
    })
    setDragMsg(`Pilhas juntas em “${limpo}”`)
    if (
      !gruposPilha.pilhas.some((x) => x.rotulo === limpo) &&
      !(gruposPilha.subpilhas ?? []).some((x) => x.rotulo === limpo)
    ) {
      setOrigemPilha(null)
      setPilhaSelecionada(`minha:${limpo}`)
      setDeckIdx(0)
    }
    void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
  }

  const enviarCorrecao = async () => {
    if (!aberta || !draftCorrecao.trim() || !draftAgente) return
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/correcao'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({
          numero: aberta.numero ?? undefined,
          arte_numero: aberta.arte_numero ?? undefined,
          grupo: aberta.grupo,
          nome: aberta.nome,
          titulo: draftTitulo.trim() || aberta.titulo || aberta.nome,
          agente: draftAgente,
          correcao: draftCorrecao.trim(),
          prioridade: draftPrioChamado,
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const dados = (await resp.json()) as { chamado?: { id?: string } }
      setUnidadeMsg(
        `Correção enviada a ${draftAgente}${dados.chamado?.id ? ` (${dados.chamado.id})` : ''}`,
      )
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setUnidadeMsg(`Falhou ao enviar: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const montarMoldura = async () => {
    if (!aberta) return
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/montar'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({
          grupo: aberta.grupo,
          nome: aberta.nome,
          formato: draftFormatoMontar,
          titulo: draftTitulo.trim() || aberta.titulo || aberta.nome,
          serie: draftSerie.trim() || aberta.serie || '',
          preco: draftPreco.trim() || aberta.preco || '',
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const dados = (await resp.json()) as { arquivo?: string }
      setUnidadeMsg(`Moldura montada (${draftFormatoMontar}): ${dados.arquivo || ''}`)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setUnidadeMsg(`Falhou ao montar: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const enviarFundo = (file: File | null, comoSobreposicao = false) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      window.alert('Selecione um arquivo de imagem.')
      return
    }
    if (file.size > 12000000) {
      window.alert('Fundo acima de 12 MB.')
      return
    }
    const leitor = new FileReader()
    leitor.onload = async () => {
      const resultado = typeof leitor.result === 'string' ? leitor.result : ''
      const b64 = resultado.includes(',') ? resultado.split(',').slice(1).join(',') : resultado
      if (!b64) {
        window.alert('Falha ao ler o arquivo.')
        return
      }
      try {
        const tok = tokenDoPainel()
        const resp = await fetch(urlArte('/ponte-admin/arte/fundo/upload'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(tok ? { 'X-Panel-Token': tok } : {}),
          },
          body: JSON.stringify({ nome: file.name, base64: b64 }),
        })
        const j = await resp.json().catch(() => null)
        if (!resp.ok || !j?.ok) throw new Error(j?.error || `HTTP ${resp.status}`)
        if (comoSobreposicao) {
          setCamadas((prev) => [
            ...prev,
            { tipo: 'imagem', grupo: 'fundos', nome: j.nome, x: 0.5, y: 0.5, largura: 0.3, opacidade: 1 },
          ])
          setUnidadeMsg(`Sobreposição pronta: ${j.nome} — ajusta x/y/largura e ensaia.`)
        } else {
          setDraftFundoNome(j.nome)
          setUnidadeMsg(`Fundo pronto: ${j.nome} — combina com a matriz aberta.`)
        }
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Erro no upload do fundo')
      }
    }
    leitor.readAsDataURL(file)
  }

  const combinarFundo = async () => {
    if (!aberta || !draftFundoNome) return
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/montar'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({
          grupo: aberta.grupo,
          nome: aberta.nome,
          formato: draftFormatoMontar,
          titulo: draftTitulo.trim() || aberta.titulo || aberta.nome,
          serie: draftSerie.trim() || aberta.serie || '',
          preco: draftPreco.trim() || aberta.preco || '',
          fundo: draftFundoNome,
          palacio_id: draftPalacio.trim() ? Number(draftPalacio) : undefined,
          papel: draftPapel || undefined,
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const dados = (await resp.json()) as { arquivo?: string; palacio_id?: number | null }
      setUnidadeMsg(
        `Combinada com o fundo (${draftFormatoMontar}): ${dados.arquivo || ''}${
          dados.palacio_id != null ? ` — ligada ao #${dados.palacio_id}` : ''
        }`,
      )
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setUnidadeMsg(`Falhou ao combinar: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const payloadCamadas = () => ({
    grupo: aberta?.grupo,
    nome: aberta?.nome,
    formato: draftFormatoMontar,
    titulo: draftTitulo.trim() || aberta?.titulo || aberta?.nome || '',
    serie: draftSerie.trim() || aberta?.serie || '',
    preco: draftPreco.trim() || aberta?.preco || '',
    fundo: draftFundoNome || undefined,
    camadas,
    palacio_id: draftPalacio.trim() ? Number(draftPalacio) : undefined,
    papel: draftPapel || undefined,
  })

  const ensaiarCamadas = async () => {
    if (!aberta || !camadas.length) return
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/preview'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify(payloadCamadas()),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const dados = (await resp.json()) as { imagem_base64?: string }
      if (!dados.imagem_base64) throw new Error('resposta sem imagem')
      setPreviewCamadasSrc(`data:image/png;base64,${dados.imagem_base64}`)
      setUnidadeMsg('Ensaio pronto — nada foi gravado. Ajusta e salva quando estiver certo.')
    } catch (e) {
      setUnidadeMsg(`Falhou ao ensaiar: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const salvarCamadas = async () => {
    if (!aberta || !camadas.length) return
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/montar'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify(payloadCamadas()),
      })
      const dados = (await resp.json().catch(() => null)) as {
        ok?: boolean
        arquivo?: string
        versao?: number
        palacio_id?: number | null
        error?: string
      } | null
      if (!resp.ok || !dados?.ok) throw new Error(dados?.error || `HTTP ${resp.status}`)
      setUnidadeMsg(
        `Camadas salvas: ${dados.arquivo || ''} (versão ${dados.versao ?? '?'})${
          dados.palacio_id != null ? ` — ligadas ao #${dados.palacio_id}` : ''
        }. Matriz intacta.`,
      )
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setUnidadeMsg(`Falhou ao salvar camadas: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const verVersoes = async () => {
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/versoes'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({
          palacio_id: draftPalacio.trim() ? Number(draftPalacio) : undefined,
        }),
      })
      const dados = (await resp.json().catch(() => null)) as {
        ok?: boolean
        versoes?: Array<{ id: number; arquivo: string; palacio_id: number | null; autor: string; criado_em: string }>
        error?: string
      } | null
      if (!resp.ok || !dados?.ok) throw new Error(dados?.error || `HTTP ${resp.status}`)
      const listaVersoes = dados.versoes || []
      setVersoesCamadas(listaVersoes)
      setUnidadeMsg(
        listaVersoes.length
          ? `${listaVersoes.length} versão(ões) registada(s) abaixo.`
          : 'Nenhuma versão de camadas registada ainda.',
      )
    } catch (e) {
      setUnidadeMsg(`Falhou ao listar versões: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const copiarItem = async (it: DebugArteItem): Promise<DebugArteItem> => {
    const tok = tokenDoPainel()
    const resp = await fetch(urlArte('/ponte-admin/arte/copiar'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(tok ? { 'X-Panel-Token': tok } : {}),
      },
      body: JSON.stringify({ grupo: it.grupo, nome: it.nome }),
    })
    const j = await resp.json().catch(() => null)
    if (!resp.ok || !j?.ok) throw new Error(j?.error || `HTTP ${resp.status}`)
    return {
      ...it,
      nome: j.nome,
      palacio_id: undefined,
      publicacoes: [],
      postado: false,
      thumb: it.thumb?.replace(it.nome, j.nome),
      full: it.full?.replace(it.nome, j.nome),
    }
  }

  const copiarAberta = async () => {
    if (!aberta) return
    const nomeAntigo = aberta.nome
    setUnidadeGuardando(true)
    try {
      const copia = await copiarItem(aberta)
      setAberta(copia)
      setDraftNomeFicheiro(copia.nome)
      setUnidadeMsg(
        `Cópia criada: ${copia.nome} (de ${nomeAntigo}) — o original fica intacto; renomeia, categoriza e vincula a cópia.`,
      )
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setUnidadeMsg(`Falhou ao copiar: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const apagarItem = async (it: DebugArteItem): Promise<boolean> => {
    if (
      !window.confirm(
        `Apagar o ficheiro ${it.nome} da pasta ${it.grupo}? O ficheiro sai da pasta e deixa de aparecer no Palco. Se estiver ligada a uma publicação, o apagar fica bloqueado. Isto NÃO apaga o story/post.`,
      )
    )
      return false
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/apagar'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({ grupo: it.grupo, nome: it.nome }),
      })
      const j = await resp.json().catch(() => null)
      if (!resp.ok || !j?.ok) throw new Error(j?.error || `HTTP ${resp.status}`)
      setDragMsg(`Imagem apagada: ${it.nome}`)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      return true
    } catch (e) {
      const msgErro = (e as Error).message || 'tenta de novo.'
      setUnidadeMsg(`Falhou ao apagar a imagem: ${msgErro}`)
      window.alert(`Falhou ao apagar a imagem: ${msgErro}`)
      return false
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const apagarAberta = async () => {
    if (!aberta) return
    if (await apagarItem(aberta)) fecharAberta()
  }

  const excluirPublicacao = async (pid: number, rotuloHint?: string) => {
    const rotuloPub =
      rotuloHint || pilhaAtual?.rotulo || deckItem?.titulo || aberta?.titulo || `#${pid}`
    if (
      !window.confirm(
        `Excluir o story/post #${pid} (${rotuloPub}) do Palácio?\nRemove o registo da publicação e as ligações às imagens. Os ficheiros ficam nas pastas — para apagar um ficheiro, usa Excluir imagem.`,
      )
    )
      return
    try {
      await post('/palacio/delete', { id: pid })
      fecharAberta()
      setPilhaSelecionada(null)
      setOrigemPilha(null)
      setDeckIdx(0)
      setDragMsg(`Publicação #${pid} excluída do Palácio (imagens mantidas nas pastas).`)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      window.alert(`Falhou ao excluir a publicação: ${(e as Error).message || 'tenta de novo.'}`)
    }
  }

  const renomearECategorizar = async () => {
    if (!aberta || !draftNomeFicheiro.trim()) return
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/renomear'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({
          grupo: aberta.grupo,
          nome_atual: aberta.nome,
          nome_novo: draftNomeFicheiro.trim(),
          titulo: draftTitulo.trim(),
          serie: draftSerie.trim(),
          preco: draftPreco.trim(),
          arte_numero: draftArte.trim() ? Number(draftArte) : undefined,
          finalidade: draftFinalidade || undefined,
          valor: draftValor.trim() ? Number(draftValor.replace(',', '.')) : '',
          palacio_id: draftPalacio.trim() ? Number(draftPalacio) : undefined,
          papel: draftPapel || undefined,
        }),
      })
      const j = await resp.json().catch(() => null)
      if (!resp.ok || !j?.ok) throw new Error(j?.error || `HTTP ${resp.status}`)
      const nomeAntigo = aberta.nome
      setAberta({
        ...aberta,
        nome: j.nome,
        titulo: draftTitulo.trim() || aberta.titulo,
        serie: draftSerie.trim() || aberta.serie,
        preco: draftPreco.trim() || aberta.preco,
        arte_numero: draftArte.trim() ? Number(draftArte) : aberta.arte_numero,
        finalidade: draftFinalidade || aberta.finalidade,
        valor: draftValor.trim() ? Number(draftValor.replace(',', '.')) : aberta.valor,
        thumb: aberta.thumb?.replace(nomeAntigo, j.nome),
        full: aberta.full?.replace(nomeAntigo, j.nome),
      })
      setDraftNomeFicheiro(j.nome)
      setUnidadeMsg(
        `${j.renomeado ? `Ficheiro renomeado: ${nomeAntigo} → ${j.nome} (categoria guardada)` : `Categoria guardada em ${j.nome}`}${
          j.palacio_id != null ? ` — integrada ao #${j.palacio_id}` : ''
        }`,
      )
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setUnidadeMsg(`Falhou ao renomear: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const gerarGemini = async () => {
    if (!aberta) return
    const grátis = draftProvedor === 'pollinations'
    if (
      !window.confirm(
        grátis
          ? `Gerar imagem grátis com Pollinations no formato ${draftFormatoMontar} a partir de um prompt (não edita a arte existente)?`
          : `Gerar imagem com Gemini (Nano Banana 3, ~US$ 0,034) a partir de ${aberta.nome} no formato ${draftFormatoMontar}? A original não é alterada.`,
      )
    )
      return
    setUnidadeGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlArte('/ponte-admin/arte/gerar'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({
          grupo: aberta.grupo,
          nome: aberta.nome,
          formato: draftFormatoMontar,
          titulo: draftTitulo.trim() || aberta.titulo || aberta.nome,
          provedor: draftProvedor,
          prompt: draftPrompt.trim() || undefined,
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const dados = (await resp.json()) as { arquivo?: string; custo_usd?: number }
      setUnidadeMsg(
        `Gerada: ${dados.arquivo || ''}${dados.custo_usd ? ` (~US$ ${dados.custo_usd})` : ''}`,
      )
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setUnidadeMsg(`Falhou ao gerar: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  return (
    <section className="rounded-[12px] border border-line bg-panel p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-[13px] font-semibold text-txt">
            <Images size={15} className="text-accent" /> Debug das artes
          </h2>
          <p className="text-[11px] text-muted">
            Seleção ao vivo no Palco: grelha do acervo numerado com thumbs de 200px; clique para ver em
            grande com metadados. Fundo vermelho = matriz transparente (sem moldura); fundo escuro
            próprio = design final com moldura já incluída.
          </p>
        </div>
        <span className="rounded-full border border-line bg-bg px-2.5 py-1 text-[11.5px] text-txt tabular-nums">
          {totalGeral} peças
        </span>
      </div>

      {!dados ? (
        <p className="mt-3 text-[12px] text-muted">A carregar acervo…</p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <label className="flex items-center gap-1.5 rounded-[7px] border border-line bg-panel px-2 py-1">
              <Search size={13} className="text-muted" />
              <input
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Número, nome, série, preço…"
                className="w-[190px] bg-transparent text-[11.5px] text-txt outline-none placeholder:text-muted"
              />
            </label>
            <select
              value={grupo}
              onChange={(e) => setGrupo(e.target.value)}
              className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
              aria-label="Grupo"
            >
              <option value="">Todos os grupos</option>
              {chaves.map((c) => (
                <option key={c} value={c}>
                  {grupos[c]?.rotulo ?? c} ({grupos[c]?.total ?? 0})
                </option>
              ))}
            </select>
            <select
              value={serie}
              onChange={(e) => setSerie(e.target.value)}
              className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
              aria-label="Série"
            >
              <option value="">Todas as séries</option>
              {(dados.series ?? []).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-muted tabular-nums">
              {grupo === ''
                ? itens.filter(visivelNaGrelha).length + (acervoTodos.length ? 1 : 0)
                : itens.length}{' '}
              a mostrar
            </span>
            <button
              type="button"
              onClick={() => {
                setSoNaoPostadas((v) => !v)
                setDeckIdx(0)
              }}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                soNaoPostadas
                  ? 'border-ok/50 bg-ok/15 text-ok'
                  : 'border-line bg-panel text-muted hover:text-txt'
              }`}
              title="Esconde as artes já ligadas a publicações feitas no Palácio"
            >
              Só não postadas
            </button>
          </div>

          {dragMsg && <p className="mt-1 text-[11px] text-ok">{dragMsg}</p>}

          {!dados.drive_ok && (
            <p className="mt-2 text-[11px] text-warn">
              Drive não montado agora — grupos em Drive podem estar vazios; o acervo local (Desktop)
              continua.
            </p>
          )}

          {itens.length === 0 ? (
            <p className="mt-3 text-[12px] text-muted">Nenhuma peça com estes filtros.</p>
          ) : ehCampanhaSelecionada ? (
            <div className="mt-3 flex flex-col gap-3 lg:flex-row">
              <div className="min-w-0 flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPilhaSelecionada(null)
                    setOrigemPilha(null)
                  }}
                  className="text-[11px] font-semibold text-accent hover:underline"
                >
                  ‹ Todas as pilhas
                </button>
                <span className="text-[12px] font-semibold text-txt">
                  {pilhaAtual?.rotulo ?? pilhaSelecionada}
                </span>
                <span className="text-[11px] text-muted">
                  {filhasDaCampanha.length} pilha(s) dentro ·{' '}
                  {filhasDaCampanha.reduce((soma, sp) => soma + sp.itens.length, 0)} cartas
                </span>
              </div>
              {filhasDaCampanha.length === 0 ? (
                <p className="text-[12px] text-muted">Nenhum post/story nesta campanha.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {filhasDaCampanha.map((sp) => (
                    <button
                      key={sp.chave}
                      type="button"
                      onClick={() => {
                        setOrigemPilha(pilhaSelecionada)
                        setPilhaSelecionada(sp.chave)
                        setDeckIdx(0)
                      }}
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
                          juntarPilhasArrasto(chaveArrastada.slice('pilha:'.length), sp.chave)
                          return
                        }
                        const pidDestino = sp.palacio_ids?.[0]
                        const fonte = [...listaAvulsas, ...itens].find(
                          (x) => chaveItem(x) === chaveArrastada,
                        )
                        if (fonte && pidDestino != null)
                          void vincularItemAPublicacao(fonte, pidDestino)
                        else largarSobre(e, sp.itens[0])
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
                          {sp.itens.length} cartas
                        </span>
                      </div>
                      <div className="relative px-1 pb-1">
                        <div className="truncate text-[11px] font-medium text-white">{sp.rotulo}</div>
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
                        [
                          'Campanha #',
                          pilhaAtual?.campanha_id != null
                            ? `#${pilhaAtual.campanha_id}`
                            : filhasDaCampanha[0]?.campanha_id != null
                              ? `#${filhasDaCampanha[0].campanha_id}`
                              : '—',
                        ],
                        ['Pilhas dentro', String(filhasDaCampanha.length)],
                        [
                          'Posts/reels',
                          String(
                            filhasDaCampanha.filter((sp) => tipoDaPilha(sp) !== 'story').length,
                          ),
                        ],
                        [
                          'Stories',
                          String(
                            filhasDaCampanha.filter((sp) => tipoDaPilha(sp) === 'story').length,
                          ),
                        ],
                        [
                          'Cartas',
                          String(filhasDaCampanha.reduce((soma, sp) => soma + sp.itens.length, 0)),
                        ],
                        [
                          'Postadas',
                          String(filhasDaCampanha.reduce((soma, sp) => soma + (sp.postados ?? 0), 0)),
                        ],
                        ['Chave', String(pilhaSelecionada ?? '')],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-[10px] uppercase tracking-wide text-muted">{k}</dt>
                        <dd className="break-words text-txt">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-2 space-y-1 border-t border-line pt-2">
                    {filhasDaCampanha.map((sp) => (
                      <button
                        key={sp.chave}
                        type="button"
                        onClick={() => {
                          setOrigemPilha(pilhaSelecionada)
                          setPilhaSelecionada(sp.chave)
                          setDeckIdx(0)
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-[6px] px-1.5 py-1 text-left text-[11px] text-muted hover:bg-accent/10 hover:text-txt"
                      title={`Folhear ${sp.rotulo} — arrasta para outra pilha para juntar as duas`}
                      >
                        <span className="truncate">{sp.rotulo}</span>
                        <span className="shrink-0 tabular-nums">{sp.itens.length} cartas</span>
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[10.5px] text-muted">
                  Clica numa pilha da grelha ou desta lista para folhear as suas cartas.
                </p>
              </aside>
            </div>
          ) : (grupo === 'acervo' || pilhaSelecionada) && listaDeck.length === 0 ? (
            <div className="mt-3 rounded-[9px] border border-line bg-panel2/50 p-4 text-center">
              <p className="text-[12px] text-muted">
                Pilha vazia —{' '}
                {verUsadas
                  ? 'nada neste filtro.'
                  : 'todas as cartas foram usadas ou estão noutras pilhas.'}
              </p>
              {!verUsadas && usadas.length > 0 && (
                <button
                  type="button"
                  onClick={() => setVerUsadas(true)}
                  className="mt-2 rounded-full border border-accent/50 bg-accent/10 px-3 py-1 text-[11px] font-semibold text-accent"
                >
                  Ver usadas ({usadas.length})
                </button>
              )}
            </div>
          ) : deckItem ? (
            <div className="mt-3">
              {pilhaSelecionada && (
                <div className="mb-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const destino = origemPilha ?? pilhaAtual?.pais?.[0] ?? null
                      setPilhaSelecionada(destino)
                      if (!destino) setOrigemPilha(null)
                      setDeckIdx(0)
                    }}
                    className="text-[11px] font-semibold text-accent hover:underline"
                  >
                    {pilhaAtual?.pais?.length ? '‹ Voltar à campanha' : '‹ Todas as pilhas'}
                  </button>
                  <span className="text-[11px] text-muted">
                    {pilhaAtual?.rotulo ?? pilhaSelecionada}
                    {` · ${pilhaAtual?.itens.length ?? listaDeck.length} cartas`}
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
                        if (i === Math.min(deckIdx, listaDeck.length - 1)) abrirEditor(it)
                        else setDeckIdx(i)
                      }}
                      title="Clica para selecionar; clica outra vez na carta já aberta para ver a imagem individual"
                      draggable
                      onDragStart={(e) => iniciarArrasto(e, it)}
                      onDragEnd={() => setDragAlvo(null)}
                      onDragOver={(e) => {
                        e.preventDefault()
                        setDragAlvo(chaveItem(it))
                      }}
                      onDragLeave={() => setDragAlvo(null)}
                      onDrop={(e) => largarSobre(e, it)}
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
                  onClick={() => abrirEditor(deckItem)}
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
              <div className="mt-2 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={recuarDeck}
                  className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt"
                >
                  ‹ Anterior
                </button>
                <span className="text-[11px] text-muted tabular-nums">
                  {Math.min(deckIdx + 1, listaDeck.length)}/{listaDeck.length}
                </span>
                <button
                  type="button"
                  onClick={avancarDeck}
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
                  onClick={() => abrirGrande(deckItem)}
                  className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent"
                >
                  Ver grande
                </button>
                {usadas.includes(chaveItem(deckItem)) ? (
                  <button
                    type="button"
                    onClick={desusarEsta}
                    className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt"
                  >
                    Devolver à pilha
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => abrirEditor(deckItem)}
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
                  onClick={novaPilha}
                  className="rounded-full border border-dashed border-line bg-panel px-2.5 py-1 text-[10.5px] font-semibold text-muted hover:text-accent"
                >
                  + Nova pilha
                </button>
                <label className="rounded-full border border-accent/50 bg-accent/10 px-2.5 py-1 text-[10.5px] font-semibold text-accent hover:text-txt cursor-pointer">
                  Enviar PNG
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null
                      e.currentTarget.value = ''
                      enviarPng(f)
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
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      {pilhaAtual?.tipo === 'story' ? 'Informações do story' : 'Informações do post'}
                    </div>
                    <div className="mt-1 text-[12px] font-semibold text-txt">
                      {pilhaAtual?.rotulo || deckItem.titulo || deckItem.nome}
                    </div>
                    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
                      {(
                        [
                          ['Publicação #', pidDoDeck != null ? `#${pidDoDeck}` : ''],
                          [
                            'Estado do post',
                            rotuloEstadoPost(
                              pubDaPilha,
                              deckItem.postado ||
                                (pilhaAtual != null &&
                                  pilhaAtual.itens.length > 0 &&
                                  pilhaAtual.postados === pilhaAtual.itens.length),
                            ) ||
                              (pidDoDeck != null ? 'Planejado' : ''),
                          ],
                          [
                            'Dia do post',
                            [pubDaPilha?.dia, pubDaPilha?.hora].filter(Boolean).join(' ') ||
                              deckItem.dia_palacio ||
                              '',
                          ],
                          ['Formato', pubDaPilha?.formato || deckItem.formato || ''],
                          ['Legenda', pubDaPilha?.texto || pilhaAtual?.rotulo || ''],
                          ['Tipo da imagem', tipoDoDeck],
                          ['Processo', `${rotuloEstadoArte(estadoArteDe(deckItem))} → Final`],
                        ] as const
                      )
                        .filter(([, v]) => !!v)
                        .map(([k, v]) => (
                          <div key={k}>
                            <dt className="text-[10px] uppercase tracking-wide text-muted">{k}</dt>
                            <dd className="break-words text-txt">{v}</dd>
                          </div>
                        ))}
                    </dl>
                    <div className="mt-2 flex flex-col gap-1.5 border-t border-line pt-2">
                      <button
                        type="button"
                        disabled={unidadeGuardando}
                        onClick={() => void apagarItem(deckItem)}
                        className="touch-alvo rounded-[7px] border border-err/40 bg-err/5 px-2.5 py-1 text-[11px] font-semibold text-err hover:bg-err/10 disabled:opacity-50"
                        title="Apaga só o ficheiro desta carta da pasta; o story/post continua"
                      >
                        Excluir imagem
                      </button>
                      {pidDoDeck != null && (
                        <button
                          type="button"
                          disabled={unidadeGuardando}
                          onClick={() => void excluirPublicacao(pidDoDeck, pilhaAtual?.rotulo)}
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
                          ['Série', deckItem.serie || 'Acervo PNG'],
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
                          [
                            'Campanha',
                            deckItem.campanha_id != null ? `#${deckItem.campanha_id}` : '',
                          ],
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
                          <div key={k}>
                            <dt className="text-[10px] uppercase tracking-wide text-muted">{k}</dt>
                            <dd className="break-words text-txt">{v}</dd>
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
                            onClick={() => abrirEditor(x)}
                            className="flex w-full items-center justify-between gap-2 rounded-[6px] px-1.5 py-1 text-left text-muted hover:bg-accent/10 hover:text-txt"
                            title={`Abrir a primitiva ${x.nome} (${x.grupo})`}
                          >
                            <span className="truncate">
                              Primitiva · {x.titulo || x.nome}
                            </span>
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
                          onClick={() => abrirEditor(f)}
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
                      onClick={() =>
                        void (async () => {
                          try {
                            const copia = await copiarItem(deckItem)
                            abrirEditor(copia)
                          } catch (e) {
                            setDragMsg(
                              `Falhou ao copiar: ${(e as Error).message || 'tenta de novo.'}`,
                            )
                          }
                        })()
                      }
                      className="touch-alvo mt-2 w-full rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                      title="Copia a imagem fechada na mesma pasta para editar a cópia (renomear, categorizar, vincular) sem tocar no original"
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
          ) : !pilhaSelecionada && grupo === '' ? (
            <div className="mt-3 space-y-4">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="text-[12px] font-semibold text-txt">Pilhas por categoria</h3>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Organizar:
                  </span>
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
                  {(orgPilhas === 'secoes'
                    ? [...gruposPilha.pilhas].sort(
                        (a, b) =>
                          ordemSecaoPilha(tipoDaPilha(a)) - ordemSecaoPilha(tipoDaPilha(b)) ||
                          a.rotulo.localeCompare(b.rotulo),
                      )
                    : gruposPilha.pilhas
                  ).map((p, idx, arr) => {
                      const secaoPilha = secaoDePilha(tipoDaPilha(p))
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
                                  ? 'pilhas-mãe — dentro estão as suas subpilhas de posts, stories e reels'
                                  : secaoPilha === 'Coleções de origem'
                                    ? 'pastas do Drive de onde saem as artes — não são posts'
                                    : 'publicações e as tuas pilhas, ainda sem campanha ou fora dela'}
                              </span>
                            </div>
                          )}
                          <button
                            key={p.chave}
                      type="button"
                      onClick={() => {
                        setOrigemPilha(null)
                        setPilhaSelecionada(p.chave)
                        setDeckIdx(0)
                      }}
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
                          juntarPilhasArrasto(dadosArrasto.slice('pilha:'.length), p.chave)
                          return
                        }
                        const fontePilha = [...listaAvulsas, ...itens].find(
                          (x) => chaveItem(x) === dadosArrasto,
                        )
                        const pidPilha = p.palacio_ids?.[0]
                        if (fontePilha && pidPilha != null) {
                          e.preventDefault()
                          setDragAlvo(null)
                          void vincularItemAPublicacao(fontePilha, pidPilha)
                        } else if (
                          fontePilha &&
                          (tipoDaPilha(p) === 'colecao' || tipoDaPilha(p) === 'minha')
                        ) {
                          e.preventDefault()
                          setDragAlvo(null)
                          setPilhasNomeadas((prev) => ({ ...prev, [dadosArrasto]: p.rotulo }))
                          setDragMsg(`“${fontePilha.nome}” entrou em “${p.rotulo}”`)
                        } else largarSobre(e)
                      }}
                      className={`group relative overflow-hidden rounded-[9px] border p-2 text-left hover:border-accent/60 ${classeTipoPilha(tipoDaPilha(p))} ${dragAlvo === p.chave ? 'ring-2 ring-accent/70' : ''}`}
                      title={`Folhear ${p.rotulo} — arrasta para outra pilha para juntar as duas`}
                    >
                      <div className="absolute inset-1 rotate-[-2deg] rounded-[8px] border border-white/20 bg-[#5f1010]" />
                      <div className="absolute inset-1 rotate-[1.5deg] rounded-[8px] border border-white/15 bg-[#6d1212]" />
                      <div className="relative h-44">
                        {p.itens.slice(0, 3).map((it, idx) => (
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
                          {rotuloTipoPilha(tipoDaPilha(p))}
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
                          {p.itens.length} cartas
                        </span>
                      </div>
                      <div className="relative px-1 pb-1">
                        <div className="truncate text-[11px] font-medium text-white">{p.rotulo}</div>
                        {(p.posts != null || p.stories != null) && (
                          <div className="text-[10px] text-white/85">
                            {`${p.cartas ?? p.itens.length} cartas · ${p.posts ?? 0} post(s) · ${p.stories ?? 0} story(s)`}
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
                {gruposPilha.pilhas.map((p) => (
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
                    ? (gruposPilha.pilhas.find((p) => p.chave === filtroPilha)?.rotulo ??
                      filtroPilha)
                    : 'Avulsas — abaixo das pilhas'}
                </h3>
                {!filtroPilha && (
                  <p className="mb-2 text-[11px] text-muted">
                    Fora de pilhas, separadas por linhas: matrizes transparentes, em formação e
                    finais com moldura. Arrastar duas cartas cria uma pilha nova.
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
                        onClick={() => abrirEditor(it)}
                  draggable
                  onDragStart={(e) => iniciarArrasto(e, it)}
                  onDragEnd={() => setDragAlvo(null)}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragAlvo(chaveItem(it))
                  }}
                  onDragLeave={() => setDragAlvo(null)}
                  onDrop={(e) => largarSobre(e, it)}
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
                        <div className="space-y-0.5 px-2 pb-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(it.arte_numero ?? it.numero) != null && (
                              <span className="rounded bg-accent/15 px-1 py-0.5 font-mono text-[9.5px] font-bold text-accent">
                                #{it.arte_numero ?? it.numero}
                              </span>
                            )}
                            <span
                              className={`rounded px-1 py-0.5 text-[9px] font-bold ${
                                estadoArteDe(it) === 'final'
                                  ? 'bg-amber-300/20 text-amber-200'
                                  : estadoArteDe(it) === 'formacao'
                                    ? 'bg-sky-300/20 text-sky-200'
                                    : 'bg-white/10 text-white/80'
                              }`}
                            >
                              {rotuloEstadoArte(estadoArteDe(it))}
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
                            {it.agente && (
                              <span className="rounded bg-panel px-1 py-0.5 text-[9px] font-semibold uppercase text-muted">
                                {it.agente}
                              </span>
                            )}
                            {it.correcao && (
                              <span className="rounded-full border border-warn/50 bg-warn/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-warn">
                                Correção
                              </span>
                            )}
                            {it.papel && (
                              <span className="rounded bg-panel px-1 py-0.5 text-[9px] font-semibold uppercase text-muted">
                                {it.papel}
                              </span>
                            )}
                          </div>
                          <div className="truncar text-[11px] font-medium text-txt" title={it.nome}>
                            {it.titulo || it.nome}
                          </div>
                          <div className="text-[10px] text-muted tabular-nums">
                            {it.valor != null ? `R$ ${it.valor}` : it.preco || grupos[it.grupo]?.rotulo || it.grupo}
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
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {grupo === '' && acervoTodos.length > 0 && (
                <button
                  type="button"
                  onClick={() => setGrupo('acervo')}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragAlvo('tile-acervo')
                  }}
                  onDragLeave={() => setDragAlvo(null)}
                  onDrop={(e) => largarSobre(e)}
                  className={`group relative overflow-hidden rounded-[9px] border bg-[#7a1414] p-2 text-left hover:border-accent/60 ${dragAlvo === 'tile-acervo' ? 'border-accent ring-2 ring-accent/60' : 'border-line'}`}
                  title="Folhear a pilha de transparentes"
                >
                  <div className="absolute inset-1 rotate-[-2deg] rounded-[8px] border border-white/20 bg-[#5f1010]" />
                  <div className="absolute inset-1 rotate-[1.5deg] rounded-[8px] border border-white/15 bg-[#6d1212]" />
                  <div className="relative h-44">
                    {acervoRestantes.slice(0, 3).map((it, idx) => (
                      <span
                        key={it.nome}
                        className="absolute left-1/2 top-1/2 shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        style={{
                          transform: `translate(-50%,-55%) rotate(${(idx - 1) * 5}deg) translateX(${(idx - 1) * 30}px)`,
                        }}
                      >
                        <ThumbImg
                          rel={it.thumb}
                          alt={it.nome}
                          className={`h-32 w-28 rounded-[6px] border border-white/30 ${fundoArte(it)} object-contain ${estadoArteDe(it) === 'final' ? 'p-0' : 'p-1'}`}
                        />
                      </span>
                    ))}
                    <span className="absolute bottom-1 right-1 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[#7a1414] tabular-nums">
                      {acervoRestantes.length} na pilha
                    </span>
                  </div>
                  <div className="relative px-1 pb-1">
                    <div className="text-[11px] font-medium text-white">
                      Acervo PNG (transparentes)
                    </div>
                    <div className="text-[10px] text-white/70">
                      {usadas.length} usada(s) · {acervoPostadas} postada(s) · clica para folhear
                    </div>
                  </div>
                </button>
              )}
              {itens
                .filter(visivelNaGrelha)
                .map((it) => (
                <button
                  key={`${it.grupo}:${it.nome}`}
                  type="button"
                  onClick={() => abrirEditor(it)}
                  draggable
                  onDragStart={(e) => iniciarArrasto(e, it)}
                  onDragEnd={() => setDragAlvo(null)}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragAlvo(chaveItem(it))
                  }}
                  onDragLeave={() => setDragAlvo(null)}
                  onDrop={(e) => largarSobre(e, it)}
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
                  <div className="space-y-0.5 px-2 pb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(it.arte_numero ?? it.numero) != null && (
                        <span className="rounded bg-accent/15 px-1 py-0.5 font-mono text-[9.5px] font-bold text-accent">
                          #{it.arte_numero ?? it.numero}
                        </span>
                      )}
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
                    </div>
                    <div className="truncar text-[11px] font-medium text-txt" title={it.nome}>
                      {it.titulo || it.nome}
                    </div>
                    <div className="text-[10px] text-muted tabular-nums">
                      {it.valor != null ? `R$ ${it.valor}` : it.preco || grupos[it.grupo]?.rotulo || it.grupo}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {aberta && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => fecharAberta()}
        >
          <div
            className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-[12px] border border-line bg-panel p-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold text-txt">
                  {aberta.titulo || aberta.nome}
                </div>
                <div className="text-[11px] text-muted">
                  {grupos[aberta.grupo]?.rotulo ?? aberta.grupo}
                  {(aberta.arte_numero ?? aberta.numero) != null
                    ? ` · #${aberta.arte_numero ?? aberta.numero}`
                    : ''}
                  {idxModal >= 0 ? ` · ${idxModal + 1}/${listaModal.length}` : ''}
                  {aberta.post_ref ? ` · ${aberta.post_ref.rotulo}` : ''}
                  {aberta.postado ? ' · postado' : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => fecharAberta()}
                className="rounded-[7px] border border-line bg-panel p-1.5 text-muted hover:text-txt"
                aria-label="Fechar"
              >
                <X size={14} />
              </button>
            </div>
            <div className="flex flex-col gap-3 lg:flex-row">
              <div className="relative min-w-0 flex-1">
              {aberta.full ? (
                <ThumbImg
                  rel={aberta.full}
                  alt={aberta.nome}
                  className={`${abertaGrande ? 'max-h-[74vh]' : 'max-h-[58vh]'} w-full rounded-[8px] ${fundoArte(aberta)} object-contain`}
                />
              ) : (
                <div className="flex h-40 items-center justify-center rounded-[8px] bg-[#7a1414] text-[12px] text-white/85">
                  Sem arquivo local para esta peça (recorte do PDF ainda não sincronizado).
                </div>
              )}
              {listaModal.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => navegarModal(-1)}
                    aria-label="Anterior"
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-black/50 p-1.5 text-white backdrop-blur transition hover:bg-black/70"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => navegarModal(1)}
                    aria-label="Próxima"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-black/50 p-1.5 text-white backdrop-blur transition hover:bg-black/70"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}
            </div>
              <div className="w-full shrink-0 space-y-3 lg:w-80">
            <div className="rounded-[8px] border border-line bg-panel2/50 p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                  Estado
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                    estadoArteDe(aberta) === 'final'
                      ? 'bg-amber-300/20 text-amber-200'
                      : estadoArteDe(aberta) === 'formacao'
                        ? 'bg-sky-300/20 text-sky-200'
                        : 'bg-white/10 text-white/85'
                  }`}
                >
                  {rotuloEstadoArte(estadoArteDe(aberta))}
                </span>
                {aberta.estado_arte === 'matriz' && aberta.transparente_pct != null && (
                  <span className="text-[10px] text-muted">{aberta.transparente_pct}% transp.</span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px]">
                {(
                  [
                    ['matriz', '1 Matriz'],
                    ['formacao', '2 Em formação'],
                    ['final', '3 Final'],
                  ] as const
                ).map(([valor, texto], idx, arr) => (
                  <span key={valor} className="flex items-center gap-1">
                    <span
                      className={
                        estadoArteDe(aberta) === valor
                          ? 'font-bold text-accent'
                          : 'text-muted'
                      }
                    >
                      {texto}
                    </span>
                    {idx < arr.length - 1 && <span className="text-muted">›</span>}
                  </span>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-muted">
                {estadoArteDe(aberta) === 'final'
                  ? 'Design final com moldura/fundo embutido — usar só como frame do post, não como matriz.'
                  : estadoArteDe(aberta) === 'formacao'
                    ? 'Matriz já ligada a uma publicação, ainda sem fundo — montar a moldura em baixo para finalizar.'
                    : 'Matriz transparente — ligar a uma publicação e montar a moldura em baixo.'}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAbertaGrande(false)
                    window.setTimeout(
                      () => document.getElementById('unidade-nome-ficheiro')?.focus(),
                      80,
                    )
                  }}
                  className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent"
                  title="Renomeia o ficheiro físico na pasta de origem e guarda a categoria"
                >
                  Renomear…
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAbertaGrande(false)
                    window.setTimeout(
                      () => document.getElementById('unidade-palacio-id')?.focus(),
                      80,
                    )
                  }}
                  className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-txt hover:border-accent"
                  title="Escreve o #ID do post e Adicionar a esta publicação"
                >
                  Vincular a post…
                </button>
                {(aberta.publicacoes ?? []).map((v) => (
                  <button
                    key={v.palacio_id}
                    type="button"
                    disabled={unidadeGuardando}
                    onClick={() => void acaoPublicacao('remover', v.palacio_id)}
                    className="touch-alvo rounded-[7px] border border-err/40 bg-err/10 px-2.5 py-1 text-[11px] font-semibold text-err hover:bg-err/20 disabled:opacity-50"
                    title={`Desvincular do post #${v.palacio_id} (o ficheiro fica na pasta de origem)`}
                  >
                    Desvincular #{v.palacio_id}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={unidadeGuardando}
                  onClick={() => void apagarAberta()}
                  className="touch-alvo rounded-[7px] border border-err/50 bg-err/10 px-2.5 py-1 text-[11px] font-semibold text-err hover:bg-err/20 disabled:opacity-50"
                  title="Apaga o ficheiro da pasta de origem (bloqueado se ligada a uma publicação)"
                >
                  Apagar imagem
                </button>
                {aberta.palacio_id != null && (
                  <button
                    type="button"
                    disabled={unidadeGuardando}
                    onClick={() =>
                      void excluirPublicacao(aberta.palacio_id as number, aberta.titulo || aberta.nome)
                    }
                    className="touch-alvo rounded-[7px] border border-err/60 bg-err/15 px-2.5 py-1 text-[11px] font-semibold text-err hover:bg-err/25 disabled:opacity-50"
                    title="Remove o registo do story/post no Palácio; os ficheiros ficam nas pastas"
                  >
                    Excluir story/post #{aberta.palacio_id}
                  </button>
                )}
                <button
                  type="button"
                  disabled={unidadeGuardando}
                  onClick={() => void copiarAberta()}
                  className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                  title="Copia o ficheiro na mesma pasta; renomeia, categoriza e vincula a cópia sem tocar no original"
                >
                  Copiar imagem
                </button>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11.5px]">
              {(
                [
                  ['Pasta de origem', aberta.pasta],
                  ['Ficheiro', aberta.nome],
                  ['Valor', aberta.valor != null ? `R$ ${aberta.valor}` : ''],
                  ['Finalidade', aberta.finalidade],
                  ['Campanha', aberta.campanha_id != null ? `#${aberta.campanha_id}` : ''],
                  ['Série', aberta.serie],
                  ['Preço', aberta.preco],
                  ['Dimensões', aberta.dimensoes],
                  ['Proporção', aberta.proporcao],
                  ['Uso', aberta.uso],
                  ['PNG original', aberta.png],
                ] as const
              )
                .filter(([, v]) => !!v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[10px] uppercase tracking-wide text-muted">{k}</dt>
                    <dd className="text-txt">{v}</dd>
                  </div>
                ))}
            </dl>
            {!abertaGrande && (
                <div className="mt-3 rounded-[8px] border border-line bg-panel2/50 p-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Unidade
                    </span>
                    {aberta.palacio_id != null && (
                      <span className="rounded-full border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[9.5px] font-bold text-accent">
                        Publicação #{aberta.palacio_id}
                      </span>
                    )}
                    {aberta.papel && (
                      <span className="rounded-full border border-line bg-panel px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-muted">
                        {aberta.papel}
                      </span>
                    )}
                  </div>
                  {(aberta.publicacoes ?? []).length > 0 && (
                    <div className="mt-2 space-y-1">
                      {(aberta.publicacoes ?? []).map((v) => (
                        <div
                          key={v.palacio_id}
                          className="flex flex-wrap items-center gap-1.5 text-[11px]"
                        >
                          <span className="rounded bg-accent/15 px-1 py-0.5 font-bold text-accent">
                            #{v.palacio_id}
                          </span>
                          <span className="text-muted">
                            {v.papel || '—'} · {v.ordem}ª imagem
                          </span>
                          <button
                            type="button"
                            disabled={unidadeGuardando}
                            onClick={() => void acaoPublicacao('mover', v.palacio_id, -1)}
                            className="rounded border border-line bg-panel px-1.5 py-0.5 text-muted hover:text-txt disabled:opacity-50"
                            title="Subir na ordem"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={unidadeGuardando}
                            onClick={() => void acaoPublicacao('mover', v.palacio_id, 1)}
                            className="rounded border border-line bg-panel px-1.5 py-0.5 text-muted hover:text-txt disabled:opacity-50"
                            title="Descer na ordem"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            disabled={unidadeGuardando}
                            onClick={() => void acaoPublicacao('remover', v.palacio_id)}
                            className="rounded border border-err/40 bg-err/10 px-1.5 py-0.5 text-err hover:bg-err/20 disabled:opacity-50"
                            title="Remover desta publicação"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={draftTitulo}
                      onChange={(e) => setDraftTitulo(e.target.value)}
                      placeholder="Nome/título da imagem…"
                      className="input min-w-[170px] flex-1"
                    />
                    <select
                      value={draftPapel}
                      onChange={(e) => setDraftPapel(e.target.value)}
                      className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
                      aria-label="Papel"
                    >
                      <option value="">Sem papel</option>
                      <option value="capa">Capa</option>
                      <option value="post">Post</option>
                      <option value="story">Story</option>
                      <option value="reel">Reel</option>
                      <option value="lamina">Lâmina</option>
                    </select>
                    <input
                      id="unidade-palacio-id"
                      type="text"
                      value={draftPalacio}
                      onChange={(e) => setDraftPalacio(e.target.value.replace(/^\D+/, ''))}
                      placeholder="#ID publicação"
                      list="publicacoes-sugestoes"
                      className="input w-[110px]"
                      inputMode="numeric"
                    />
                    <input
                      type="date"
                      value={draftDia}
                      onChange={(e) => setDraftDia(e.target.value)}
                      className="input w-[135px]"
                      title="Dia da publicação (usado ao criar nova)"
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <input
                      id="unidade-nome-ficheiro"
                      type="text"
                      value={draftNomeFicheiro}
                      onChange={(e) => setDraftNomeFicheiro(e.target.value)}
                      placeholder="nome do ficheiro (ex.: 52_demonio_capela_cruzes.png)"
                      className="input min-w-[220px] flex-1"
                      title="Nome físico do ficheiro na pasta do grupo — a extensão fica a mesma"
                    />
                    <button
                      type="button"
                      disabled={unidadeGuardando || !draftNomeFicheiro.trim()}
                      onClick={() => void renomearECategorizar()}
                      className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                      title="Renomeia o ficheiro na pasta, guarda título/série/preço/finalidade e, com #ID preenchido, integra a carta ao post"
                    >
                      Renomear e salvar
                    </button>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        value={draftSerie}
                        onChange={(e) => setDraftSerie(e.target.value)}
                        placeholder="Série…"
                        list="series-sugestoes"
                        className="input w-[130px]"
                      />
                      <input
                        type="text"
                        value={draftPreco}
                        onChange={(e) => setDraftPreco(e.target.value)}
                        placeholder="Preço…"
                        list="precos-sugestoes"
                        className="input w-[110px]"
                      />
                      <input
                        type="text"
                        value={draftArte}
                        onChange={(e) => setDraftArte(e.target.value.replace(/^\D+/, ''))}
                        placeholder="Arte #"
                        className="input w-[80px]"
                        inputMode="numeric"
                      />
                    </div>
                    <datalist id="series-sugestoes">
                      {(dados?.series ?? []).map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                    <datalist id="precos-sugestoes">
                      {['R$ 300', 'R$ 500', 'R$ 700', '2 por R$ 300', '2× R$ 350'].map((p) => (
                        <option key={p} value={p} />
                      ))}
                    </datalist>
                    <datalist id="publicacoes-sugestoes">
                      {sugestoesPublicacoes.map(([pid, rotulo]) => (
                        <option key={pid} value={pid} label={rotulo}>
                          {rotulo}
                        </option>
                      ))}
                    </datalist>
                    <datalist id="campanhas-sugestoes">
                      {(dados?.pilhas ?? [])
                        .filter((p) => p.campanha_id != null)
                        .map((p) => (
                          <option key={p.chave} value={String(p.campanha_id ?? '')} label={p.rotulo} />
                        ))}
                    </datalist>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={draftValor}
                      onChange={(e) => setDraftValor(e.target.value.replace(/[^\d.,]/g, ''))}
                      placeholder="Valor R$"
                      className="input w-[90px]"
                      inputMode="decimal"
                    />
                    <select
                      value={draftFinalidade}
                      onChange={(e) => setDraftFinalidade(e.target.value)}
                      className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
                      aria-label="Finalidade"
                    >
                      <option value="">Sem finalidade</option>
                      <option value="fotografia">Fotografia</option>
                      <option value="desenho">Desenho</option>
                      <option value="post">Post</option>
                      <option value="composicao">Composição</option>
                      <option value="textura">Textura (papel)</option>
                      <option value="fundo">Fundo</option>
                      <option value="frame">Frame final</option>
                    </select>
                    <input
                      type="text"
                      value={draftCampanha}
                      onChange={(e) => setDraftCampanha(e.target.value.replace(/^\D+/, ''))}
                      placeholder="Campanha #"
                      list="campanhas-sugestoes"
                      className="input w-[100px]"
                      inputMode="numeric"
                    />
                    <button
                      type="button"
                      disabled={unidadeGuardando}
                      onClick={() => void criarCampanha()}
                      className="touch-alvo rounded-[7px] border border-dashed border-line bg-panel px-2 py-1 text-[11px] text-muted hover:text-accent disabled:opacity-50"
                    >
                      Nova campanha 30 dias
                    </button>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <select
                      value={draftAgente}
                      onChange={(e) => setDraftAgente(e.target.value)}
                      className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
                      aria-label="Agente responsável"
                    >
                      <option value="">Agente —</option>
                      <option value="Raven">Raven</option>
                      <option value="Mercurio">Mercúrio</option>
                      <option value="Marcus">Marcus</option>
                    </select>
                    <select
                      value={draftPrioChamado}
                      onChange={(e) => setDraftPrioChamado(e.target.value)}
                      className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
                      aria-label="Prioridade do chamado"
                    >
                      <option value="normal">Normal</option>
                      <option value="urgente">Urgente</option>
                    </select>
                    <textarea
                      value={draftCorrecao}
                      onChange={(e) => setDraftCorrecao(e.target.value)}
                      placeholder="Correção pedida (ex.: valor errado, trocar imagem, corrigir nome…)"
                      rows={2}
                      className="input mt-1.5 w-full"
                    />
                    <input
                      type="text"
                      value={draftPrompt}
                      onChange={(e) => setDraftPrompt(e.target.value)}
                      placeholder="Prompt: Pollinations = prompt principal; Gemini = instrução extra…"
                      className="input mt-1.5 w-full"
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={unidadeGuardando}
                      onClick={() => void guardarUnidade(false)}
                      className="touch-alvo rounded-[7px] bg-accent px-2.5 py-1 text-[11px] font-semibold text-bg disabled:opacity-50"
                    >
                      Guardar unidade
                    </button>
                    <button
                      type="button"
                      disabled={unidadeGuardando}
                      onClick={() => void guardarUnidade(true)}
                      className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                    >
                      Nova publicação com esta imagem
                    </button>
                    <button
                      type="button"
                      disabled={unidadeGuardando || !draftCorrecao.trim() || !draftAgente}
                      onClick={() => void enviarCorrecao()}
                      className="touch-alvo rounded-[7px] border border-warn/50 bg-warn/10 px-2.5 py-1 text-[11px] font-semibold text-warn disabled:opacity-50"
                    >
                      Enviar correção como chamado
                    </button>
                    <button
                      type="button"
                      disabled={unidadeGuardando || !draftPalacio.trim()}
                      onClick={() => void acaoPublicacao('adicionar', Number(draftPalacio))}
                      className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt disabled:opacity-50"
                    >
                      Adicionar a esta publicação
                    </button>
                    <select
                      value={draftFormatoMontar}
                      onChange={(e) => setDraftFormatoMontar(e.target.value)}
                      className="rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[11px] text-txt"
                      aria-label="Formato da montagem"
                    >
                      <option value="post">Post 4:5</option>
                      <option value="story">Story 9:16</option>
                      <option value="reel">Reel pôster 9:16</option>
                    </select>
                    <button
                      type="button"
                      disabled={unidadeGuardando}
                      onClick={() => void montarMoldura()}
                      className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                    >
                      Montar moldura
                    </button>
                    <label className="touch-alvo rounded-[7px] border border-dashed border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt cursor-pointer">
                      Enviar fundo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        disabled={unidadeGuardando}
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null
                          e.currentTarget.value = ''
                          enviarFundo(f)
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={unidadeGuardando || !draftFundoNome}
                      onClick={() => void combinarFundo()}
                      className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                      title="Combina a matriz aberta sobre o fundo enviado, com a moldura oficial; com #ID preenchido, o final fica ligado à publicação"
                    >
                      Combinar com o fundo
                    </button>
                    {draftFundoNome && (
                      <span className="text-[11px] text-muted">fundo: {draftFundoNome}</span>
                    )}
                    <div className="flex w-full flex-wrap items-center gap-1.5 border-t border-line pt-1.5">
                      <span className="text-[11px] font-semibold text-muted">Camadas:</span>
                      <input
                        value={novaCamadaTexto}
                        onChange={(e) => setNovaCamadaTexto(e.target.value)}
                        placeholder="Texto da camada"
                        className="rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[11px] text-txt"
                      />
                      <button
                        type="button"
                        disabled={unidadeGuardando || !novaCamadaTexto.trim()}
                        onClick={() => {
                          setCamadas((prev) => [
                            ...prev,
                            { tipo: 'texto', texto: novaCamadaTexto.trim(), x: 0.5, y: 0.85, tamanho: 54, cor: 'tinta' },
                          ])
                          setNovaCamadaTexto('')
                        }}
                        className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt disabled:opacity-50"
                      >
                        Adicionar texto
                      </button>
                      <label className="touch-alvo rounded-[7px] border border-dashed border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt cursor-pointer">
                        Enviar sobreposição
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          disabled={unidadeGuardando}
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null
                            e.currentTarget.value = ''
                            enviarFundo(f, true)
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={unidadeGuardando || !camadas.length}
                        onClick={() => void ensaiarCamadas()}
                        className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt disabled:opacity-50"
                        title="Ensaia as camadas sem gravar nada"
                      >
                        Ensaio
                      </button>
                      <button
                        type="button"
                        disabled={unidadeGuardando || !camadas.length}
                        onClick={() => void salvarCamadas()}
                        className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                        title="Salva o final por camadas como ficheiro novo, com versão registada; a matriz nunca é alterada"
                      >
                        Salvar camadas
                      </button>
                      <button
                        type="button"
                        disabled={unidadeGuardando}
                        onClick={() => void verVersoes()}
                        className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt disabled:opacity-50"
                        title="Lista as últimas composições por camadas guardadas (com #ID preenchido, só as dessa publicação)"
                      >
                        Versões
                      </button>
                      {camadas.map((c, i) => (
                        <span key={i} className="flex flex-wrap items-center gap-1 rounded-[7px] border border-line bg-panel2 px-1.5 py-1">
                          <span className="text-[11px] text-muted">
                            {c.tipo === 'imagem' ? `🖼 ${c.nome || ''}` : `T “${(c.texto || '').slice(0, 18)}”`}
                          </span>
                          <label className="text-[10px] text-muted">
                            x{' '}
                            <input
                              type="number" step="0.05" min="0" max="1" value={c.x}
                              onChange={(e) => setCamadas((prev) => prev.map((cc, ci) => (ci === i ? { ...cc, x: Number(e.target.value) } : cc)))}
                              className="w-14 rounded border border-line bg-panel px-1 py-0.5 text-[11px] text-txt"
                            />
                          </label>
                          <label className="text-[10px] text-muted">
                            y{' '}
                            <input
                              type="number" step="0.05" min="0" max="1" value={c.y}
                              onChange={(e) => setCamadas((prev) => prev.map((cc, ci) => (ci === i ? { ...cc, y: Number(e.target.value) } : cc)))}
                              className="w-14 rounded border border-line bg-panel px-1 py-0.5 text-[11px] text-txt"
                            />
                          </label>
                          {c.tipo === 'imagem' ? (
                            <>
                              <label className="text-[10px] text-muted">
                                larg{' '}
                                <input
                                  type="number" step="0.05" min="0.05" max="1" value={c.largura ?? 0.3}
                                  onChange={(e) => setCamadas((prev) => prev.map((cc, ci) => (ci === i ? { ...cc, largura: Number(e.target.value) } : cc)))}
                                  className="w-14 rounded border border-line bg-panel px-1 py-0.5 text-[11px] text-txt"
                                />
                              </label>
                              <label className="text-[10px] text-muted">
                                opac{' '}
                                <input
                                  type="number" step="0.1" min="0" max="1" value={c.opacidade ?? 1}
                                  onChange={(e) => setCamadas((prev) => prev.map((cc, ci) => (ci === i ? { ...cc, opacidade: Number(e.target.value) } : cc)))}
                                  className="w-14 rounded border border-line bg-panel px-1 py-0.5 text-[11px] text-txt"
                                />
                              </label>
                            </>
                          ) : (
                            <>
                              <label className="text-[10px] text-muted">
                                tam{' '}
                                <input
                                  type="number" step="2" min="12" max="220" value={c.tamanho ?? 54}
                                  onChange={(e) => setCamadas((prev) => prev.map((cc, ci) => (ci === i ? { ...cc, tamanho: Number(e.target.value) } : cc)))}
                                  className="w-14 rounded border border-line bg-panel px-1 py-0.5 text-[11px] text-txt"
                                />
                              </label>
                              <select
                                value={c.cor || 'tinta'}
                                onChange={(e) => setCamadas((prev) => prev.map((cc, ci) => (ci === i ? { ...cc, cor: e.target.value } : cc)))}
                                className="rounded border border-line bg-panel px-1 py-0.5 text-[11px] text-txt"
                                aria-label="Cor do texto da camada"
                              >
                                <option value="tinta">tinta</option>
                                <option value="papel">papel</option>
                                <option value="osso">osso</option>
                              </select>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setCamadas((prev) => prev.filter((_, ci) => ci !== i))}
                            className="rounded border border-line bg-panel px-1.5 py-0.5 text-[11px] text-muted hover:text-txt"
                            title="Remover camada"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      {previewCamadasSrc && (
                        <img
                          src={previewCamadasSrc}
                          alt="Ensaio de camadas (nada gravado)"
                          className="mt-1 max-h-72 w-full rounded-[7px] border border-line object-contain"
                        />
                      )}
                      {versoesCamadas.length > 0 && (
                        <ul className="w-full space-y-0.5 text-[11px] text-muted">
                          {versoesCamadas.map((v) => (
                            <li key={v.id} className="flex flex-wrap gap-x-2">
                              <span className="text-txt">{v.arquivo}</span>
                              {v.palacio_id != null && <span>#{v.palacio_id}</span>}
                              <span>{v.autor}</span>
                              <span>{v.criado_em}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <select
                      value={draftProvedor}
                      onChange={(e) => setDraftProvedor(e.target.value)}
                      className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[11px] text-txt"
                      aria-label="Provedor de geração"
                    >
                      <option value="gemini">Gemini (pago)</option>
                      <option value="pollinations">Pollinations (grátis)</option>
                    </select>
                    <button
                      type="button"
                      disabled={unidadeGuardando}
                      onClick={() => void gerarGemini()}
                      className="touch-alvo rounded-[7px] border border-dashed border-accent/50 bg-panel px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                      title="Gera variação editada com Gemini (Nano Banana 3, ~US$ 0,034/imagem) — a original não é alterada"
                    >
                      {draftProvedor === 'pollinations' ? 'Gerar grátis (Pollinations)' : 'Gerar com Gemini'}
                    </button>
                    <button
                      type="button"
                      disabled={unidadeGuardando}
                      onClick={() => void apagarAberta()}
                      className="touch-alvo rounded-[7px] border border-dashed border-err/50 bg-panel px-2.5 py-1 text-[11px] font-semibold text-err hover:bg-err/10 disabled:opacity-50"
                      title="Remove o ficheiro da pasta do grupo (bloqueado se estiver ligada a uma publicação)"
                    >
                      Apagar imagem
                    </button>
                    {unidadeMsg && <span className="text-[11px] text-ok">{unidadeMsg}</span>}
                  </div>
                  <p className="mt-1 text-[10px] text-muted">
                    Renomear, ligar à publicação #ID ou criar uma nova — define o papel (capa, post ou
                    story).
                  </p>
                </div>
              )}
            {abertaGrande && (
              <button
                type="button"
                onClick={() => setAbertaGrande(false)}
                className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent"
              >
                Usar esta… — editar unidade
              </button>
            )}
            {aberta.observacao && (
              <p className="whitespace-pre-wrap text-[11.5px] text-muted">{aberta.observacao}</p>
            )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
