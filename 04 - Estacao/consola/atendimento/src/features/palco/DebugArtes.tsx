import { ChevronLeft, ChevronRight, Images, Pause, Play, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { tokenDoPainel } from '../../lib/api'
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
  return 'POST'
}

function classeTipoPilha(tipo: string): string {
  if (tipo === 'campanha') return 'border-amber-300/70 bg-[#3a2a0a] ring-1 ring-amber-300/50'
  if (tipo === 'story') return 'border-fuchsia-300/60 bg-[#2b0f30] ring-1 ring-fuchsia-300/40'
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
  return <img src={src} alt={alt} loading="lazy" className={className} />
}

export function DebugArtes({ dados }: { dados?: DebugArtesDados }) {
  const [texto, setTexto] = useState('')
  const [serie, setSerie] = useState('')
  const [grupo, setGrupo] = useState('acervo')
  const [aberta, setAberta] = useState<DebugArteItem | null>(null)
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
  const [draftTitulo, setDraftTitulo] = useState('')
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
        if (pilhas.some((x) => x.rotulo === nomePilha)) continue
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
    base = base.filter((it) => verUsadas || !usadas.includes(chaveItem(it)))
    if (pilhaAtiva !== 'todas')
      base = base.filter((it) => pilhasNomeadas[chaveItem(it)] === pilhaAtiva)
    return base
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itens, grupo, verUsadas, usadas, pilhaAtiva, pilhasNomeadas, pilhaSelecionada, gruposPilha])

  const deckItem = listaDeck.length ? listaDeck[Math.min(deckIdx, listaDeck.length - 1)] : null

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
      else if (e.key === 'Escape') setAberta(null)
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
    if (file.size > 2500000) {
      window.alert('Imagem acima de 2,5 MB.')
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
    if (!porNome && !aberta.numero) return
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
            <div className="mt-3 space-y-4">
              <div className="flex items-center justify-center gap-2">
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
                <span className="text-[11px] text-muted">
                  {pilhaAtual?.rotulo ?? pilhaSelecionada} · {filhasDaCampanha.length} pilha(s) dentro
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
                      className={`group relative overflow-hidden rounded-[9px] border p-2 text-left hover:border-accent/60 ${classeTipoPilha(tipoDaPilha(sp))}`}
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
                      onClick={() => setDeckIdx(i)}
                      draggable
                      onDragStart={(e) => iniciarArrasto(e, it)}
                      onDragEnd={() => setDragAlvo(null)}
                      onDragOver={(e) => {
                        e.preventDefault()
                        setDragAlvo(chaveItem(it))
                      }}
                      onDragLeave={() => setDragAlvo(null)}
                      onDrop={(e) => largarSobre(e, it)}
                      title={it.titulo || it.nome}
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
                  onClick={avancarDeck}
                  className="relative block w-full overflow-hidden rounded-[10px] border border-line bg-panel2/50"
                  title="Próxima carta"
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
                <div className="text-[11px] text-muted">
                  {(deckItem.arte_numero ?? deckItem.numero) != null
                    ? `#${deckItem.arte_numero ?? deckItem.numero} · `
                    : ''}
                  {deckItem.serie || 'Acervo PNG'}
                  {deckItem.preco ? ` · ${deckItem.preco}` : ''}
                  {deckItem.uso ? ` · ${deckItem.uso}` : ''}
                  {deckItem.valor != null && !deckItem.preco ? ` · R$ ${deckItem.valor}` : ''}
                  {deckItem.finalidade ? ` · ${deckItem.finalidade}` : ''}
                  {deckItem.campanha_id != null ? ` · campanha #${deckItem.campanha_id}` : ''}
                  {deckItem.agente ? ` · ${deckItem.agente}` : ''}
                  {` · ${rotuloEstadoArte(estadoArteDe(deckItem))}${deckItem.estado_arte === 'matriz' && deckItem.transparente_pct != null ? ` (${deckItem.transparente_pct}% transp.)` : ''}`}
                  {deckItem.correcao ? ` · ${deckItem.correcao}` : ''}
                  {deckItem.post_ref ? ` · ${deckItem.post_ref.rotulo}` : ''}
                  {deckItem.palacio_id != null ? ` · #${deckItem.palacio_id}` : ''}
                  {deckItem.papel ? ` · ${deckItem.papel}` : ''}
                  {deckItem.publicacoes && deckItem.publicacoes.length > 1
                    ? ` · carrossel ×${deckItem.publicacoes.length}`
                    : ''}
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
                  onClick={() => setAberta(deckItem)}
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
                    onClick={() => setAberta(deckItem)}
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
              </div>
            </div>
          ) : !pilhaSelecionada && grupo === '' ? (
            <div className="mt-3 space-y-4">
              <div>
                <h3 className="mb-2 text-[12px] font-semibold text-txt">Pilhas por categoria</h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {gruposPilha.pilhas.map((p) => (
                    <button
                      key={p.chave}
                      type="button"
                      onClick={() => {
                        setOrigemPilha(null)
                        setPilhaSelecionada(p.chave)
                        setDeckIdx(0)
                      }}
                      onDragOver={(e) => {
                        e.preventDefault()
                        setDragAlvo(p.chave)
                      }}
                      onDragLeave={() => setDragAlvo(null)}
                      onDrop={(e) => largarSobre(e)}
                      className={`group relative overflow-hidden rounded-[9px] border p-2 text-left hover:border-accent/60 ${classeTipoPilha(tipoDaPilha(p))} ${dragAlvo === p.chave ? 'ring-2 ring-accent/70' : ''}`}
                      title={`Folhear ${p.rotulo}`}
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
                  ))}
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
              <div>
                <h3 className="mb-2 text-[12px] font-semibold text-txt">
                  {filtroPilha
                    ? (gruposPilha.pilhas.find((p) => p.chave === filtroPilha)?.rotulo ??
                      filtroPilha)
                    : 'Avulsas'}
                </h3>
                {listaAvulsas.length === 0 ? (
                  <p className="text-[12px] text-muted">
                    {filtroPilha
                      ? 'Nenhuma imagem nesta pilha com estes filtros.'
                      : 'Nenhuma imagem avulsa.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {listaAvulsas.map((it) => (
                      <button
                        key={`${it.grupo}:${it.nome}`}
                        type="button"
                        onClick={() => setAberta(it)}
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
                    ))}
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
                  onClick={() => setAberta(it)}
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
          onClick={() => setAberta(null)}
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
                onClick={() => setAberta(null)}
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
                  className={`max-h-[58vh] w-full rounded-[8px] ${fundoArte(aberta)} object-contain`}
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
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11.5px]">
              {(
                [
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
            {((aberta.numero != null &&
              ['acervo', 'previas', 'recortes'].includes(aberta.grupo)) ||
              ['flash', 'curadoria', 'posts'].includes(aberta.grupo)) && (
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
                    </select>
                    <input
                      type="text"
                      value={draftPalacio}
                      onChange={(e) => setDraftPalacio(e.target.value.replace(/^\D+/, ''))}
                      placeholder="#ID publicação"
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
                  {!['acervo', 'previas', 'recortes'].includes(aberta.grupo) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        value={draftSerie}
                        onChange={(e) => setDraftSerie(e.target.value)}
                        placeholder="Série…"
                        className="input w-[130px]"
                      />
                      <input
                        type="text"
                        value={draftPreco}
                        onChange={(e) => setDraftPreco(e.target.value)}
                        placeholder="Preço…"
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
                  )}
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
                    </select>
                    <input
                      type="text"
                      value={draftCampanha}
                      onChange={(e) => setDraftCampanha(e.target.value.replace(/^\D+/, ''))}
                      placeholder="Campanha #"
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
                    {unidadeMsg && <span className="text-[11px] text-ok">{unidadeMsg}</span>}
                  </div>
                  <p className="mt-1 text-[10px] text-muted">
                    Renomear, ligar à publicação #ID ou criar uma nova — define o papel (capa, post ou
                    story).
                  </p>
                </div>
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
