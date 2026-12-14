import { Images, Search , Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { post, tokenDoPainel } from '../../lib/api'
import type { DebugArteItem, DebugArtesDados } from '../mercurio/ponteMercurio'
import { ArteModal, type AbaModalArte } from './ArteModal'
import {
  chaveItem,
  estadoArteDe,
  fundoArte,
  tipoDaPilha,
  urlArte,
  type CamadaDraft,
  type PilhaView,
  type VersaoCamadaItem,
} from './arteUtils'
import { CampanhaSubpilhasView, DeckLeitor } from './DeckLeitor'
import { PilhasView } from './PilhasView'
import { invalidarCacheThumb, ThumbImg } from './ThumbImg'

export interface AlvoDebugPalco {
  campanhaId?: number
  palacioId?: number
  nonce: number
}

export function DebugArtes({
  dados,
  alvoInicial,
  onConsumirAlvo,
}: {
  dados?: DebugArtesDados
  alvoInicial?: AlvoDebugPalco | null
  onConsumirAlvo?: () => void
}) {
  const [texto, setTexto] = useState('')
  const [serie, setSerie] = useState('')
  const [grupo, setGrupo] = useState('')
  const [aberta, setAberta] = useState<DebugArteItem | null>(null)
  const [abertaGrande, setAbertaGrande] = useState(false)
  const [abaModal, setAbaModal] = useState<AbaModalArte>('vincular')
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
  const pilhasDirtyRef = useRef(false)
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
  const [camadas, setCamadas] = useState<CamadaDraft[]>([])
  const [novaCamadaTexto, setNovaCamadaTexto] = useState('')
  const [previewCamadasSrc, setPreviewCamadasSrc] = useState('')
  const [versoesCamadas, setVersoesCamadas] = useState<VersaoCamadaItem[]>([])
  const [draftDia, setDraftDia] = useState(() => new Date().toLocaleDateString('en-CA'))
  const [unidadeMsg, setUnidadeMsg] = useState('')
  const [unidadeGuardando, setUnidadeGuardando] = useState(false)
  const qc = useQueryClient()
  const [pilhaSelecionada, setPilhaSelecionada] = useState<string | null>(null)
  const [origemPilha, setOrigemPilha] = useState<string | null>(null)
  const [dragAlvo, setDragAlvo] = useState<string | null>(null)
  const [dragMsg, setDragMsg] = useState('')
  const [tocando, setTocando] = useState(false)

  const atualizarPilhasNomeadas = (
    updater:
      | Record<string, string>
      | ((prev: Record<string, string>) => Record<string, string>),
  ) => {
    pilhasDirtyRef.current = true
    setPilhasNomeadas(updater)
  }

  const abrirEditor = (it: DebugArteItem | null, aba: AbaModalArte = 'vincular', fundo = '') => {
    setAbertaGrande(false)
    setAbaModal(aba)
    setAberta(it)
    if (fundo) setDraftFundoNome(fundo)
  }

  const abrirGrande = (it: DebugArteItem | null) => {
    setAbertaGrande(true)
    setAberta(it)
  }

  const fecharAberta = () => {
    setAberta(null)
    setAbertaGrande(false)
    setPreviewCamadasSrc('')
  }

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
    if (!pilhasDirtyRef.current) return
    const t = window.setTimeout(() => {
      pilhasDirtyRef.current = false
      const tok = tokenDoPainel()
      fetch(urlArte('/ponte-admin/arte/pilhas-sync'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({ pilhas: pilhasNomeadas }),
      }).catch(() => {})
    }, 600)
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

  const nomesPilhas = useMemo(
    () => [...new Set(Object.values(pilhasNomeadas))].sort(),
    [pilhasNomeadas],
  )
  const acervoTodos = dados?.grupos?.acervo?.itens ?? []
  const acervoRestantes = acervoTodos.filter((it) => !usadas.includes(chaveItem(it)))
  const acervoPostadas = acervoTodos.filter((it) => it.postado).length
  void acervoRestantes
  void acervoPostadas

  const visivelNaGrelha = (it: DebugArteItem) => {
    if (grupo !== '') return true
    if (it.grupo === 'acervo') return false
    return true
  }

  const gruposPilha = useMemo(() => {
    const canonico = new Map<string, DebugArteItem>()
    for (const c of Object.keys(grupos)) {
      for (const it of grupos[c]?.itens ?? []) canonico.set(chaveItem(it), it)
    }
    const q = texto.trim().toLowerCase()
    const passaFiltro = (it: DebugArteItem) => {
      if (serie && it.serie !== serie) return false
      if (soNaoPostadas && it.postado) return false
      if (!q) return true
      return `${it.numero ?? ''} ${it.nome} ${it.titulo ?? ''} ${it.serie ?? ''} ${it.preco ?? ''} ${it.uso ?? ''}`
        .toLowerCase()
        .includes(q)
    }
    const resolver = (it: DebugArteItem) => canonico.get(chaveItem(it)) ?? it
    const resolveLista = (lst?: DebugArteItem[]) =>
      (lst ?? []).map(resolver).filter(passaFiltro).sort((a, b) => a.nome.localeCompare(b.nome))

    if (dados?.pilhas?.length) {
      const pilhas: PilhaView[] = (dados.pilhas ?? [])
        .map((p) => {
          const itensP = resolveLista(p.itens)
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
            itens: itensP,
            postados: p.postados ?? itensP.filter((i) => i.postado).length,
          }
        })
        .filter((p) => !q && !serie && !soNaoPostadas ? true : p.itens.length > 0)

      const subpilhas: PilhaView[] = (dados.subpilhas ?? []).map((p) => {
        const itensSp = resolveLista(p.itens)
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
          itens: itensSp,
          postados: p.postados ?? itensSp.filter((i) => i.postado).length,
        }
      })

      const porNomeSrv = new Map<string, DebugArteItem[]>()
      for (const [k, nomePilha] of Object.entries(pilhasNomeadas)) {
        const encontrado = canonico.get(k)
        if (!encontrado || !passaFiltro(encontrado)) continue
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
          itens: [...lst].sort((a, b) => a.nome.localeCompare(b.nome)),
          postados: lst.filter((i) => i.postado).length,
        })
      }
      pilhas.sort((a, b) => a.rotulo.localeCompare(b.rotulo))
      return {
        pilhas,
        subpilhas,
        avulsas: (dados.avulsas ?? []).map(resolver).filter(passaFiltro),
      }
    }

    return {
      pilhas: [] as PilhaView[],
      subpilhas: [] as PilhaView[],
      avulsas: itens,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dados, pilhasNomeadas, texto, serie, soNaoPostadas])

  const pilhaAtual = pilhaSelecionada
    ? [...gruposPilha.pilhas, ...gruposPilha.subpilhas].find((p) => p.chave === pilhaSelecionada)
    : undefined

  useEffect(() => {
    if (!alvoInicial || !dados) return
    const todas = [...gruposPilha.pilhas, ...gruposPilha.subpilhas]
    if (!todas.length) return
    let encontrada: PilhaView | undefined
    if (alvoInicial.palacioId != null) {
      encontrada = todas.find((p) => p.palacio_ids?.includes(alvoInicial.palacioId as number))
    }
    if (!encontrada && alvoInicial.campanhaId != null) {
      encontrada = gruposPilha.pilhas.find(
        (p) => tipoDaPilha(p) === 'campanha' && p.campanha_id === alvoInicial.campanhaId,
      )
    }
    if (encontrada) {
      setGrupo('')
      setOrigemPilha(encontrada.pais?.[0] ?? null)
      setPilhaSelecionada(encontrada.chave)
      setDeckIdx(0)
    }
    onConsumirAlvo?.()
  }, [alvoInicial, dados, gruposPilha.pilhas, gruposPilha.subpilhas, onConsumirAlvo])
  const ehCampanhaSelecionada = !!pilhaAtual && tipoDaPilha(pilhaAtual) === 'campanha'
  const filhasDaCampanha = ehCampanhaSelecionada
    ? gruposPilha.subpilhas.filter((sp) => sp.pais?.includes(pilhaSelecionada as string))
    : []

  const chavesItens = useMemo(() => new Set(itens.map(chaveItem)), [itens])
  const pilhaFiltrada = filtroPilha
    ? ((gruposPilha.pilhas.find((p) => p.chave === filtroPilha)?.itens ?? []).filter((it) =>
        chavesItens.has(chaveItem(it)),
      ) as DebugArteItem[])
    : null
  const listaAvulsas = filtroPilha ? (pilhaFiltrada ?? []) : gruposPilha.avulsas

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
        mapa.set(
          pid,
          camp ? `${tipoDe(it?.formato, sp.tipo)} — ${base} · ${camp}` : `${tipoDe(it?.formato, sp.tipo)} — ${base}`,
        )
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

  const listaDeck = useMemo(() => {
    let base: DebugArteItem[]
    if (pilhaSelecionada) {
      base =
        [...gruposPilha.pilhas, ...gruposPilha.subpilhas].find((p) => p.chave === pilhaSelecionada)
          ?.itens ?? []
    } else if (grupo === 'acervo') {
      base = itens
    } else {
      return []
    }
    if (!pilhaSelecionada) {
      base = base.filter((it) => verUsadas || !usadas.includes(chaveItem(it)))
      if (pilhaAtiva !== 'todas') {
        base = base.filter((it) => pilhasNomeadas[chaveItem(it)] === pilhaAtiva)
      }
    }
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

  const listaModal =
    grupo === 'acervo' || pilhaSelecionada ? listaDeck : itens.filter(visivelNaGrelha)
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
    setPreviewCamadasSrc('')
  }, [aberta?.grupo, aberta?.nome])

  const chamarArte = async <T,>(rota: string, body: Record<string, unknown>): Promise<T> => {
    const tok = tokenDoPainel()
    const resp = await fetch(urlArte(rota), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(tok ? { 'X-Panel-Token': tok } : {}),
      },
      body: JSON.stringify(body),
    })
    const j = (await resp.json().catch(() => null)) as (T & { ok?: boolean; error?: string }) | null
    if (!resp.ok) throw new Error(j?.error || `HTTP ${resp.status}`)
    return (j ?? {}) as T
  }

  const guardarUnidade = async (criarPublicacao: boolean) => {
    if (!aberta) return
    const porNome = !['acervo', 'previas', 'recortes'].includes(aberta.grupo)
    if (!porNome && !aberta.numero && !aberta.nome) return
    setUnidadeGuardando(true)
    try {
      const res = await chamarArte<{ palacio_id?: number | null }>('/ponte-admin/arte/unidade', {
        ...(porNome ? {} : { numero: aberta.numero }),
        grupo: aberta.grupo,
        nome: aberta.nome,
        dia: draftDia || undefined,
        titulo: draftTitulo.trim(),
        serie: draftSerie.trim(),
        preco: draftPreco.trim(),
        arte_numero: draftArte.trim() ? Number(draftArte) : undefined,
        agente: draftAgente || undefined,
        correcao: draftCorrecao.trim(),
        valor: draftValor.trim() ? Number(draftValor.replace(',', '.')) : '',
        finalidade: draftFinalidade,
        campanha_id: draftCampanha.trim() ? Number(draftCampanha) : undefined,
        papel: draftPapel,
        palacio_id: draftPalacio.trim() ? Number(draftPalacio) : undefined,
        criar_publicacao: criarPublicacao,
      })
      setUnidadeMsg(
        criarPublicacao && res.palacio_id != null
          ? `Ligada à publicação #${res.palacio_id}`
          : 'Unidade guardada',
      )
      if (res.palacio_id != null) {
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
      const porNome = !['acervo', 'previas', 'recortes'].includes(aberta.grupo)
      await chamarArte('/ponte-admin/arte/unidade', {
        acao,
        palacio_id: palacioId,
        numero: porNome ? undefined : (aberta.numero ?? undefined),
        arte_numero: aberta.arte_numero ?? (draftArte.trim() ? Number(draftArte) : undefined),
        grupo: aberta.grupo,
        nome: aberta.nome,
        papel: draftPapel,
        direcao,
      })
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
      await chamarArte('/ponte-admin/arte/unidade', {
        acao: 'adicionar',
        palacio_id: palacioId,
        numero: it.numero ?? undefined,
        arte_numero: it.arte_numero ?? it.numero ?? undefined,
        grupo: it.grupo,
        nome: it.nome,
      })
      setDragMsg(`Ligada ao #${palacioId}: ${it.nome}`)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setDragMsg(`Falhou ao ligar ao #${palacioId}: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const vincularPilhaACampanha = async (origem: PilhaView, campanhaId: number) => {
    if (!origem.palacio_ids.length) return
    setUnidadeGuardando(true)
    try {
      await chamarArte('/ponte-admin/arte/unidade', {
        acao: 'vincular_campanha',
        campanha_id: campanhaId,
        palacio_ids: origem.palacio_ids,
      })
      setDragMsg(`“${origem.rotulo}” adicionada à campanha #${campanhaId}`)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      setDragMsg(
        `Falhou ao vincular à campanha #${campanhaId}: ${(e as Error).message || 'tenta de novo.'}`,
      )
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const criarCampanha = async () => {
    setUnidadeGuardando(true)
    try {
      const res = await chamarArte<{ campanha_id?: number }>('/ponte-admin/arte/unidade', {
        acao: 'criar_campanha',
        titulo: draftTitulo.trim() || 'Campanha',
      })
      if (res.campanha_id != null) setDraftCampanha(String(res.campanha_id))
      setUnidadeMsg(
        res.campanha_id != null
          ? `Campanha #${res.campanha_id} criada (30 dias)`
          : 'Campanha criada',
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
    atualizarPilhasNomeadas((p) => {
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
      !gruposPilha.subpilhas.some((x) => x.rotulo === limpo)
    ) {
      setOrigemPilha(null)
      setPilhaSelecionada(`minha:${limpo}`)
      setDeckIdx(0)
    }
  }

  const juntarPilhasArrasto = (chaveOrigem: string, chaveDestino: string) => {
    const todas = [...gruposPilha.pilhas, ...gruposPilha.subpilhas]
    const origem = todas.find((x) => x.chave === chaveOrigem)
    const destino = todas.find((x) => x.chave === chaveDestino)
    if (!origem || !destino || origem.chave === destino.chave) return
    const nomePilha = window.prompt(
      'Nome da nova pilha para estas duas pilhas:',
      `${destino.rotulo} + ${origem.rotulo}`,
    )
    const limpo = (nomePilha || '').trim()
    if (!limpo) return
    atualizarPilhasNomeadas((prev) => {
      const novo = { ...prev }
      for (const it of [...origem.itens, ...destino.itens]) novo[chaveItem(it)] = limpo
      return novo
    })
    setDragMsg(`Pilhas juntas em “${limpo}”`)
    if (
      !gruposPilha.pilhas.some((x) => x.rotulo === limpo) &&
      !gruposPilha.subpilhas.some((x) => x.rotulo === limpo)
    ) {
      setOrigemPilha(null)
      setPilhaSelecionada(`minha:${limpo}`)
      setDeckIdx(0)
    }
  }

  const lerArquivoB64 = (
    file: File | null,
    onRead: (b64: string, file: File) => Promise<void>,
  ) => {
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
      await onRead(b64, file)
    }
    leitor.readAsDataURL(file)
  }

  const enviarPng = (file: File | null) =>
    lerArquivoB64(file, async (b64, f) => {
      try {
        const j = await chamarArte<{ nome: string }>('/ponte-admin/arte/upload', {
          nome: f.name,
          base64: b64,
        })
        setDragMsg(`PNG enviado: ${j.nome}`)
        void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Erro no upload')
      }
    })

  const enviarFundo = (file: File | null, comoSobreposicao = false) =>
    lerArquivoB64(file, async (b64, f) => {
      try {
        const j = await chamarArte<{ nome: string }>('/ponte-admin/arte/fundo/upload', {
          nome: f.name,
          base64: b64,
        })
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
        void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Erro no upload do fundo')
      }
    })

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

  const apagarItem = async (it: DebugArteItem): Promise<boolean> => {
    if (
      !window.confirm(
        `Apagar o ficheiro ${it.nome} da pasta ${it.grupo}? Se estiver ligada a uma publicação, o apagar fica bloqueado.`,
      )
    ) {
      return false
    }
    setUnidadeGuardando(true)
    try {
      await chamarArte('/ponte-admin/arte/apagar', { grupo: it.grupo, nome: it.nome })
      invalidarCacheThumb(encodeURIComponent(it.nome))
      setDragMsg(`Imagem apagada: ${it.nome}`)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      return true
    } catch (e) {
      const msgErro = (e as Error).message || 'tenta de novo.'
      setUnidadeMsg(`Falhou ao apagar a imagem: ${msgErro}`)
      return false
    } finally {
      setUnidadeGuardando(false)
    }
  }

  const copiarItem = async (it: DebugArteItem): Promise<DebugArteItem> => {
    const j = await chamarArte<{ nome: string }>('/ponte-admin/arte/copiar', {
      grupo: it.grupo,
      nome: it.nome,
    })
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

  const excluirPublicacao = async (pid: number, rotuloHint?: string) => {
    const rotuloPub =
      rotuloHint || pilhaAtual?.rotulo || deckItem?.titulo || aberta?.titulo || `#${pid}`
    if (
      !window.confirm(
        `Excluir o story/post #${pid} (${rotuloPub}) do Palácio? Os ficheiros ficam nas pastas.`,
      )
    ) {
      return
    }
    try {
      await post('/palacio/delete', { id: pid })
      fecharAberta()
      setPilhaSelecionada(null)
      setOrigemPilha(null)
      setDeckIdx(0)
      setDragMsg(`Publicação #${pid} excluída do Palácio.`)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      window.alert(`Falhou ao excluir a publicação: ${(e as Error).message || 'tenta de novo.'}`)
    }
  }

  const excluirPilha = async (p: PilhaView) => {
    if ((p.postados ?? 0) > 0) {
      window.alert('Pilhas com itens já publicados não podem ser excluídas.')
      return
    }
    const pids = p.palacio_ids ?? []
    const tp = tipoDaPilha(p)
    const alvoTxt = pids.length > 0 ? `${p.rotulo} (${pids.map((x) => `#${x}`).join(', ')})` : p.rotulo
    if (
      !window.confirm(
        `Excluir a pilha planejada “${alvoTxt}”? Os arquivos e matrizes permanecem intactos nas pastas.`,
      )
    ) {
      return
    }
    try {
      for (const pid of pids) {
        await post('/palacio/delete', { id: pid })
      }
      if (tp === 'minha' || p.chave.startsWith('pilha-') || p.chave.startsWith('manual:')) {
        atualizarPilhasNomeadas((prev) => {
          const next: Record<string, string> = {}
          for (const [k, v] of Object.entries(prev)) {
            if (v !== p.rotulo) next[k] = v
          }
          return next
        })
        await chamarArte('/ponte-admin/arte/pilha-apagar', { chave: p.chave, rotulo: p.rotulo })
      }
      setDragMsg(`Pilha excluída: ${p.rotulo}`)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      window.alert(`Falhou ao excluir a pilha: ${(e as Error).message || 'tenta de novo.'}`)
    }
  }

  const limparPilhasPlanejadas = async (alvos: PilhaView[]) => {
    const elegiveis = alvos.filter((p) => (p.postados ?? 0) === 0)
    if (elegiveis.length === 0) return
    if (
      !window.confirm(
        `Excluir ${elegiveis.length} pilha(s) planejada(s)? Apenas registros planejados e pilhas manuais serão removidos — publicadas, campanhas, coleções e matrizes permanecem intactos.`,
      )
    ) {
      return
    }
    try {
      let removidas = 0
      const rotulosManuais = new Set<string>()
      for (const p of elegiveis) {
        const pids = p.palacio_ids ?? []
        for (const pid of pids) {
          await post('/palacio/delete', { id: pid })
        }
        const tp = tipoDaPilha(p)
        if (tp === 'minha' || p.chave.startsWith('pilha-') || p.chave.startsWith('manual:')) {
          rotulosManuais.add(p.rotulo)
          await chamarArte('/ponte-admin/arte/pilha-apagar', { chave: p.chave, rotulo: p.rotulo })
        }
        removidas += 1
      }
      if (rotulosManuais.size > 0) {
        atualizarPilhasNomeadas((prev) => {
          const next: Record<string, string> = {}
          for (const [k, v] of Object.entries(prev)) {
            if (!rotulosManuais.has(v)) next[k] = v
          }
          return next
        })
      }
      setDragMsg(`${removidas} pilha(s) planejada(s) excluída(s).`)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    } catch (e) {
      window.alert(`Falhou ao limpar pilhas planejadas: ${(e as Error).message || 'tenta de novo.'}`)
    }
  }

  const contagemVisivel = ehCampanhaSelecionada
    ? `${filhasDaCampanha.length} pilha(s)`
    : deckItem
      ? `${listaDeck.length} carta(s)`
      : !pilhaSelecionada && grupo === ''
        ? `${gruposPilha.pilhas.length} pilhas · ${listaAvulsas.length} avulsas`
        : `${itens.filter(visivelNaGrelha).length} peça(s)`

  return (
    <section className="rounded-[12px] border border-line bg-panel p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-[13px] font-semibold text-txt">
            <Images size={15} className="text-accent" /> Debug das artes
          </h2>
          <p className="text-[11px] text-muted">
            Hierarquia do Palco: arquivos crus (matrizes + fundos) → posts/stories → campanhas.
            Fundo vermelho = matriz transparente; fundo escuro = design final ou fundo.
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
              onChange={(e) => {
                setGrupo(e.target.value)
                setPilhaSelecionada(null)
              }}
              className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[11.5px] text-txt"
              aria-label="Grupo"
            >
              <option value="">Pilhas &amp; avulsas (todos)</option>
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
            <span className="text-[11px] text-muted tabular-nums">{contagemVisivel}</span>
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

          {ehCampanhaSelecionada ? (
            <CampanhaSubpilhasView
              pilhaSelecionada={pilhaSelecionada as string}
              pilhaAtual={pilhaAtual}
              filhasDaCampanha={filhasDaCampanha}
              todosItens={[...listaAvulsas, ...itens]}
              dragAlvo={dragAlvo}
              setDragAlvo={setDragAlvo}
              onVoltarTodas={() => {
                setPilhaSelecionada(null)
                setOrigemPilha(null)
              }}
              onEntrarSubpilha={(chave) => {
                setOrigemPilha(pilhaSelecionada)
                setPilhaSelecionada(chave)
                setDeckIdx(0)
              }}
              onJuntarPilhas={juntarPilhasArrasto}
              onVincularItemAPublicacao={(it, pid) => void vincularItemAPublicacao(it, pid)}
              onLargarSobre={largarSobre}
              onExcluirPilha={(p) => void excluirPilha(p)}
              onLimparPlanejadas={(alvos) => void limparPilhasPlanejadas(alvos)}
            />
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
            <DeckLeitor
              dados={dados}
              pilhaSelecionada={pilhaSelecionada}
              pilhaAtual={pilhaAtual}
              listaDeck={listaDeck}
              deckItem={deckItem}
              deckIdx={deckIdx}
              setDeckIdx={setDeckIdx}
              tocando={tocando}
              setTocando={setTocando}
              nomesPilhas={nomesPilhas}
              pilhaAtiva={pilhaAtiva}
              setPilhaAtiva={setPilhaAtiva}
              usadas={usadas}
              verUsadas={verUsadas}
              setVerUsadas={setVerUsadas}
              unidadeGuardando={unidadeGuardando}
              dragAlvo={dragAlvo}
              setDragAlvo={setDragAlvo}
              onVoltarPilha={() => {
                const destino = origemPilha ?? pilhaAtual?.pais?.[0] ?? null
                setPilhaSelecionada(destino)
                if (!destino) setOrigemPilha(null)
                setDeckIdx(0)
              }}
              onAbrirEditor={(it) => abrirEditor(it)}
              onAbrirGrande={abrirGrande}
              onAvancarDeck={() => setDeckIdx((i) => (i + 1) % listaDeck.length)}
              onRecuarDeck={() => setDeckIdx((i) => (i - 1 + listaDeck.length) % listaDeck.length)}
              onDesusarEsta={() => setUsadas((u) => u.filter((x) => x !== chaveItem(deckItem)))}
              onNovaPilha={() => {
                const nome = window.prompt('Nome da nova pilha para esta carta:')
                const limpo = (nome || '').trim()
                if (!limpo) return
                atualizarPilhasNomeadas((p) => ({ ...p, [chaveItem(deckItem)]: limpo }))
                setPilhaAtiva(limpo)
                setDeckIdx(0)
              }}
              onEnviarPng={enviarPng}
              onApagarItem={apagarItem}
              onExcluirPublicacao={excluirPublicacao}
              onCopiarParaEditar={async (it) => {
                try {
                  const copia = await copiarItem(it)
                  abrirEditor(copia)
                } catch (e) {
                  setDragMsg(`Falhou ao copiar: ${(e as Error).message || 'tenta de novo.'}`)
                }
              }}
              onIniciarArrasto={iniciarArrasto}
              onLargarSobre={largarSobre}
              onEditarPost={async (pid, campos) => {
                await chamarArte('/ponte-admin/arte/unidade', {
                  nome: deckItem.nome,
                  grupo: deckItem.grupo,
                  acao_pub: 'editar_post',
                  palacio_id: pid,
                  ...campos,
                })
                setDragMsg(`Post #${pid} atualizado.`)
                void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
                void qc.invalidateQueries({ queryKey: ['palacio'] })
              }}
              onDefinirPapelCarta={async (it, papel, pid) => {
                await chamarArte('/ponte-admin/arte/unidade', {
                  nome: it.nome,
                  grupo: it.grupo,
                  finalidade: papel,
                  papel,
                  ...(pid != null ? { palacio_id: pid } : {}),
                })
                setDragMsg(`Papel de “${it.nome}” definido como ${papel}.`)
                void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
              }}
            />
          ) : !pilhaSelecionada && grupo === '' ? (
            <PilhasView
              pilhas={gruposPilha.pilhas}
              subpilhas={gruposPilha.subpilhas}
              listaAvulsas={listaAvulsas}
              itens={itens}
              grupos={grupos}
              orgPilhas={orgPilhas}
              setOrgPilhas={setOrgPilhas}
              filtroPilha={filtroPilha}
              setFiltroPilha={setFiltroPilha}
              dragAlvo={dragAlvo}
              setDragAlvo={setDragAlvo}
              onSelecionarPilha={(chave) => {
                setOrigemPilha(null)
                setPilhaSelecionada(chave)
                setDeckIdx(0)
              }}
              onAbrirEditor={(it) => abrirEditor(it)}
              onCombinarMatrizComFundo={(matriz, fundo) => {
                abrirEditor(matriz, 'compor', fundo.nome)
                setUnidadeMsg(`Fundo selecionado: ${fundo.nome} — escolha o formato e combine.`)
              }}
              onVincularItemAPublicacao={(it, pid) => void vincularItemAPublicacao(it, pid)}
              onVincularPilhaACampanha={(orig, cid) => void vincularPilhaACampanha(orig, cid)}
              onJuntarPilhas={juntarPilhasArrasto}
              onAdicionarCardAPilhaManual={(chaveCard, rotuloPilha, nomeCard) => {
                atualizarPilhasNomeadas((prev) => ({ ...prev, [chaveCard]: rotuloPilha }))
                setDragMsg(`“${nomeCard}” entrou em “${rotuloPilha}”`)
              }}
              onLargarSobre={largarSobre}
              onIniciarArrasto={iniciarArrasto}
              onExcluirPilha={(p) => void excluirPilha(p)}
              onLimparPlanejadas={(alvos) => void limparPilhasPlanejadas(alvos)}
              onApagarItem={apagarItem}
            />
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {itens.length === 0 ? (
                <p className="col-span-full text-[12px] text-muted">Nenhuma peça com estes filtros.</p>
              ) : (
                itens.filter(visivelNaGrelha).map((it) => (
                  <button
                    key={chaveItem(it)}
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
                    <div className="space-y-0.5 px-2 pb-2 pt-1.5">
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
                      <div className="flex items-center justify-between gap-1">
                        <div className="min-w-0 truncate text-[10px] text-muted tabular-nums">
                          {it.valor != null
                            ? `R$ ${it.valor}`
                            : it.preco || grupos[it.grupo]?.rotulo || it.grupo}
                        </div>
                        {!it.postado && it.grupo !== 'acervo' && (
                          <span
                            role="button"
                            tabIndex={0}
                            aria-label={`Excluir arquivo ${it.nome}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              void apagarItem(it)
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                e.stopPropagation()
                                void apagarItem(it)
                              }
                            }}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-err/40 bg-err/10 text-err transition hover:border-err hover:bg-err/25 hover:text-red-100"
                            title="Excluir este arquivo da pasta (matrizes do acervo ficam protegidas)"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </>
      )}

      {aberta && (
        <ArteModal
          dados={dados}
          aberta={aberta}
          abertaGrande={abertaGrande}
          setAbertaGrande={setAbertaGrande}
          abaModal={abaModal}
          setAbaModal={setAbaModal}
          idxModal={idxModal}
          listaModalLen={listaModal.length}
          sugestoesPublicacoes={sugestoesPublicacoes}
          unidadeGuardando={unidadeGuardando}
          unidadeMsg={unidadeMsg}
          draftTitulo={draftTitulo}
          setDraftTitulo={setDraftTitulo}
          draftNomeFicheiro={draftNomeFicheiro}
          setDraftNomeFicheiro={setDraftNomeFicheiro}
          draftPapel={draftPapel}
          setDraftPapel={setDraftPapel}
          draftPalacio={draftPalacio}
          setDraftPalacio={setDraftPalacio}
          draftDia={draftDia}
          setDraftDia={setDraftDia}
          draftSerie={draftSerie}
          setDraftSerie={setDraftSerie}
          draftPreco={draftPreco}
          setDraftPreco={setDraftPreco}
          draftArte={draftArte}
          setDraftArte={setDraftArte}
          draftValor={draftValor}
          setDraftValor={setDraftValor}
          draftFinalidade={draftFinalidade}
          setDraftFinalidade={setDraftFinalidade}
          draftCampanha={draftCampanha}
          setDraftCampanha={setDraftCampanha}
          draftAgente={draftAgente}
          setDraftAgente={setDraftAgente}
          draftPrioChamado={draftPrioChamado}
          setDraftPrioChamado={setDraftPrioChamado}
          draftCorrecao={draftCorrecao}
          setDraftCorrecao={setDraftCorrecao}
          draftProvedor={draftProvedor}
          setDraftProvedor={setDraftProvedor}
          draftPrompt={draftPrompt}
          setDraftPrompt={setDraftPrompt}
          draftFormatoMontar={draftFormatoMontar}
          setDraftFormatoMontar={setDraftFormatoMontar}
          draftFundoNome={draftFundoNome}
          setDraftFundoNome={setDraftFundoNome}
          camadas={camadas}
          setCamadas={setCamadas}
          novaCamadaTexto={novaCamadaTexto}
          setNovaCamadaTexto={setNovaCamadaTexto}
          previewCamadasSrc={previewCamadasSrc}
          versoesCamadas={versoesCamadas}
          onFechar={fecharAberta}
          onNavegar={navegarModal}
          onGuardarUnidade={guardarUnidade}
          onAcaoPublicacao={acaoPublicacao}
          onCriarCampanha={criarCampanha}
          onRenomearECategorizar={async () => {
            if (!draftNomeFicheiro.trim()) return
            setUnidadeGuardando(true)
            try {
              const j = await chamarArte<{
                nome: string
                renomeado?: boolean
                palacio_id?: number | null
              }>('/ponte-admin/arte/renomear', {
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
              })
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
                `${j.renomeado ? `Ficheiro renomeado: ${nomeAntigo} → ${j.nome}` : `Categoria guardada em ${j.nome}`}${
                  j.palacio_id != null ? ` — integrada ao #${j.palacio_id}` : ''
                }`,
              )
              void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
            } catch (e) {
              setUnidadeMsg(`Falhou ao renomear: ${(e as Error).message || 'tenta de novo.'}`)
            } finally {
              setUnidadeGuardando(false)
            }
          }}
          onCopiarAberta={async () => {
            const nomeAntigo = aberta.nome
            setUnidadeGuardando(true)
            try {
              const copia = await copiarItem(aberta)
              setAberta(copia)
              setDraftNomeFicheiro(copia.nome)
              setUnidadeMsg(`Cópia criada: ${copia.nome} (de ${nomeAntigo})`)
              void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
            } catch (e) {
              setUnidadeMsg(`Falhou ao copiar: ${(e as Error).message || 'tenta de novo.'}`)
            } finally {
              setUnidadeGuardando(false)
            }
          }}
          onApagarAberta={async () => {
            if (await apagarItem(aberta)) fecharAberta()
          }}
          onExcluirPublicacao={excluirPublicacao}
          onEnviarCorrecao={async () => {
            if (!draftCorrecao.trim() || !draftAgente) return
            setUnidadeGuardando(true)
            try {
              const res = await chamarArte<{ chamado?: { id?: string } }>(
                '/ponte-admin/arte/correcao',
                {
                  numero: aberta.numero ?? undefined,
                  arte_numero: aberta.arte_numero ?? undefined,
                  grupo: aberta.grupo,
                  nome: aberta.nome,
                  titulo: draftTitulo.trim() || aberta.titulo || aberta.nome,
                  agente: draftAgente,
                  correcao: draftCorrecao.trim(),
                  prioridade: draftPrioChamado,
                },
              )
              setUnidadeMsg(
                `Correção enviada a ${draftAgente}${res.chamado?.id ? ` (${res.chamado.id})` : ''}`,
              )
              void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
            } catch (e) {
              setUnidadeMsg(`Falhou ao enviar: ${(e as Error).message || 'tenta de novo.'}`)
            } finally {
              setUnidadeGuardando(false)
            }
          }}
          onMontarMoldura={async () => {
            setUnidadeGuardando(true)
            try {
              const res = await chamarArte<{ arquivo?: string }>('/ponte-admin/arte/montar', {
                grupo: aberta.grupo,
                nome: aberta.nome,
                formato: draftFormatoMontar,
                titulo: draftTitulo.trim() || aberta.titulo || aberta.nome,
                serie: draftSerie.trim() || aberta.serie || '',
                preco: draftPreco.trim() || aberta.preco || '',
              })
              setUnidadeMsg(`Moldura montada (${draftFormatoMontar}): ${res.arquivo || ''}`)
              void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
            } catch (e) {
              setUnidadeMsg(`Falhou ao montar: ${(e as Error).message || 'tenta de novo.'}`)
            } finally {
              setUnidadeGuardando(false)
            }
          }}
          onEnviarFundo={enviarFundo}
          onCombinarFundo={async () => {
            if (!draftFundoNome) return
            setUnidadeGuardando(true)
            try {
              const res = await chamarArte<{ arquivo?: string; palacio_id?: number | null }>(
                '/ponte-admin/arte/montar',
                {
                  grupo: aberta.grupo,
                  nome: aberta.nome,
                  formato: draftFormatoMontar,
                  titulo: draftTitulo.trim() || aberta.titulo || aberta.nome,
                  serie: draftSerie.trim() || aberta.serie || '',
                  preco: draftPreco.trim() || aberta.preco || '',
                  fundo: draftFundoNome,
                  palacio_id: draftPalacio.trim() ? Number(draftPalacio) : undefined,
                  papel: draftPapel || undefined,
                },
              )
              setUnidadeMsg(
                `Combinada com o fundo (${draftFormatoMontar}): ${res.arquivo || ''}${
                  res.palacio_id != null ? ` — ligada ao #${res.palacio_id}` : ''
                }`,
              )
              void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
            } catch (e) {
              setUnidadeMsg(`Falhou ao combinar: ${(e as Error).message || 'tenta de novo.'}`)
            } finally {
              setUnidadeGuardando(false)
            }
          }}
          onEnsaiarCamadas={async () => {
            if (!camadas.length) return
            setUnidadeGuardando(true)
            try {
              const res = await chamarArte<{ imagem_base64?: string }>(
                '/ponte-admin/arte/preview',
                payloadCamadas(),
              )
              if (!res.imagem_base64) throw new Error('resposta sem imagem')
              setPreviewCamadasSrc(`data:image/png;base64,${res.imagem_base64}`)
              setUnidadeMsg('Ensaio pronto — nada foi gravado.')
            } catch (e) {
              setUnidadeMsg(`Falhou ao ensaiar: ${(e as Error).message || 'tenta de novo.'}`)
            } finally {
              setUnidadeGuardando(false)
            }
          }}
          onSalvarCamadas={async () => {
            if (!camadas.length) return
            setUnidadeGuardando(true)
            try {
              const res = await chamarArte<{
                arquivo?: string
                versao?: number
                palacio_id?: number | null
              }>('/ponte-admin/arte/montar', payloadCamadas())
              setUnidadeMsg(
                `Camadas salvas: ${res.arquivo || ''} (versão ${res.versao ?? '?'})${
                  res.palacio_id != null ? ` — ligadas ao #${res.palacio_id}` : ''
                }.`,
              )
              void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
            } catch (e) {
              setUnidadeMsg(
                `Falhou ao salvar camadas: ${(e as Error).message || 'tenta de novo.'}`,
              )
            } finally {
              setUnidadeGuardando(false)
            }
          }}
          onVerVersoes={async () => {
            setUnidadeGuardando(true)
            try {
              const res = await chamarArte<{ versoes?: VersaoCamadaItem[] }>(
                '/ponte-admin/arte/versoes',
                { palacio_id: draftPalacio.trim() ? Number(draftPalacio) : undefined },
              )
              const lista = res.versoes || []
              setVersoesCamadas(lista)
              setUnidadeMsg(
                lista.length
                  ? `${lista.length} versão(ões) registada(s).`
                  : 'Nenhuma versão de camadas registada ainda.',
              )
            } catch (e) {
              setUnidadeMsg(
                `Falhou ao listar versões: ${(e as Error).message || 'tenta de novo.'}`,
              )
            } finally {
              setUnidadeGuardando(false)
            }
          }}
          onGerarIa={async () => {
            const gratis = draftProvedor === 'pollinations'
            if (
              !window.confirm(
                gratis
                  ? `Gerar imagem grátis com Pollinations (${draftFormatoMontar})?`
                  : `Gerar imagem com Gemini (~US$ 0,034) a partir de ${aberta.nome} (${draftFormatoMontar})?`,
              )
            ) {
              return
            }
            setUnidadeGuardando(true)
            try {
              const res = await chamarArte<{ arquivo?: string; custo_usd?: number }>(
                '/ponte-admin/arte/gerar',
                {
                  grupo: aberta.grupo,
                  nome: aberta.nome,
                  formato: draftFormatoMontar,
                  titulo: draftTitulo.trim() || aberta.titulo || aberta.nome,
                  provedor: draftProvedor,
                  prompt: draftPrompt.trim() || undefined,
                },
              )
              setUnidadeMsg(
                `Gerada: ${res.arquivo || ''}${res.custo_usd ? ` (~US$ ${res.custo_usd})` : ''}`,
              )
              void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
            } catch (e) {
              setUnidadeMsg(`Falhou ao gerar: ${(e as Error).message || 'tenta de novo.'}`)
            } finally {
              setUnidadeGuardando(false)
            }
          }}
        />
      )}
    </section>
  )
}
