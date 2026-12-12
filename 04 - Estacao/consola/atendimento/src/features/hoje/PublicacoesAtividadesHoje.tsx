import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Layers, Plus, Sparkles, Users } from 'lucide-react'
import { post, tokenDoPainel } from '../../lib/api'
import { hoje } from '../../lib/format'
import { navegar } from '../../shell/useRota'
import {
  useEditarChamado,
  type AtividadeHojeItem,
  type MensagemPonte,
  type PainelMercurioDados,
  type PublicacaoHojeItem,
} from '../mercurio/ponteMercurio'
import { basePonteFotoUrl, ModalFotoChamado } from '../mercurio/ModalFotoChamado'
import { ESTADO_COR, PublicacaoCard, type PilarInstagram } from './PublicacaoCard'

type FiltroPublicacao = 'tudo' | 'ideia' | 'publicado' | 'post' | 'promocao' | 'story_reels'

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

function PublicacoesPainel({
  modo,
  lista,
  emAnalise,
  compacto,
}: {
  modo: 'hoje' | 'acervo'
  lista: PublicacaoHojeItem[]
  emAnalise?: PublicacaoHojeItem[]
  compacto?: boolean
}) {
  const qc = useQueryClient()
  const editar = useEditarChamado()

  const [filtro, setFiltro] = useState<FiltroPublicacao>('tudo')
  const [estadoFiltro, setEstadoFiltro] = useState<string>('todos')
  const [paginaAcervo, setPaginaAcervo] = useState(0)
  const [paginaAnalise, setPaginaAnalise] = useState(0)
  const [modalPub, setModalPub] = useState<{ id: string; foto?: string } | null>(null)
  const [mostrarTodas, setMostrarTodas] = useState(false)
  const [regrasAbertas, setRegrasAbertas] = useState(false)
  const [criando, setCriando] = useState(false)
  const [novoTitulo, setNovoTitulo] = useState('')
  const [novaCategoria, setNovaCategoria] = useState<'promocao' | 'post' | 'campanha'>(
    modo === 'hoje' ? 'promocao' : 'post',
  )
  const [novoPilar, setNovoPilar] = useState<PilarInstagram>('Ofertas')
  const [novoFormato, setNovoFormato] = useState<'story' | 'feed' | 'carrossel' | 'reels'>('story')
  const [novoEstado, setNovoEstado] = useState<'ideia' | 'planejado' | 'finalizado'>(
    modo === 'hoje' ? 'planejado' : 'ideia',
  )
  const [novoDia, setNovoDia] = useState(hoje())
  const [novaHora, setNovaHora] = useState('12:00')
  const [novaLegenda, setNovaLegenda] = useState('')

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
      })
    },
    onSuccess: () => {
      setNovoTitulo('')
      setNovaLegenda('')
      setCriando(false)
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      qc.invalidateQueries({ queryKey: ['palacio'] })
      qc.invalidateQueries({ queryKey: ['status'] })
    },
  })

  const filtradas = useMemo(() => {
    return lista.filter((p) => {
      if (modo === 'acervo' && estadoFiltro !== 'todos') {
        if ((p.estado || 'planejado') !== estadoFiltro) return false
      }
      if (filtro === 'ideia') return p.estado === 'ideia' || p.estado === 'rascunho'
      if (filtro === 'publicado') return p.estado === 'publicado' || p.feito
      if (filtro === 'post') return p.categoria === 'post'
      if (filtro === 'promocao') return p.categoria === 'promocao' || p.categoria === 'campanha'
      if (filtro === 'story_reels') return p.formato === 'story' || p.formato === 'reels'
      return true
    })
  }, [lista, filtro, estadoFiltro, modo])

  const pubModal = modalPub ? lista.find((p) => p.id === modalPub.id) : undefined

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
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      qc.invalidateQueries({ queryKey: ['palacio'] })
    }
  }

  const abas: Array<readonly [FiltroPublicacao, string]> =
    modo === 'hoje'
      ? [
          ['tudo', 'Tudo'],
          ['post', 'Post'],
          ['promocao', 'Promoção'],
          ['story_reels', 'Story / Reels'],
        ]
      : [
          ['tudo', 'Tudo'],
          ['ideia', 'Ideias'],
          ['publicado', 'Publicadas'],
          ['post', 'Post'],
          ['promocao', 'Promoção'],
        ]

  return (
    <section
      id={modo === 'hoje' ? 'hoje-bloco-publicacoes' : 'mercurio-mesa-ideias'}
      className="rounded-[12px] border border-line bg-panel"
    >
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-3.5 py-2.5">
        <Layers size={14} className="text-accent" />
        <span className="font-semibold text-txt">
          {modo === 'hoje'
            ? 'Visor de Publicações · Agendadas & Última Postada'
            : 'Administração Completa · Posts & Peças (#ID)'}
        </span>
        <span className="rounded-full bg-panel2 px-2 py-0.5 text-[10.5px] tabular-nums text-muted">
          {filtradas.length}
        </span>

        <div className="ml-auto flex flex-wrap items-center gap-1">
          {abas.map(([k, rotulo]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setFiltro(k)
                setPaginaAcervo(0)
              }}
              className={`min-h-[30px] rounded-full border px-2.5 py-0.5 text-[10.5px] transition ${
                filtro === k
                  ? 'border-accent bg-accent/15 font-semibold text-accent'
                  : 'border-line text-muted hover:text-txt'
              }`}
            >
              {rotulo}
            </button>
          ))}
          {modo === 'acervo' && (
            <select
              value={estadoFiltro}
              onChange={(e) => {
                setEstadoFiltro(e.target.value)
                setPaginaAcervo(0)
              }}
              aria-label="Filtrar posts por estado"
              className="min-h-[30px] rounded-full border border-line bg-bg px-2.5 py-0.5 text-[10.5px] text-txt outline-none focus:border-accent"
            >
              <option value="todos">Estado: Todos</option>
              <option value="ideia">Ideia</option>
              <option value="planejado">Planejado</option>
              <option value="finalizado">Finalizado</option>
              <option value="agendado">Agendado</option>
              <option value="publicado">Publicado</option>
              <option value="arquivado">Arquivado</option>
            </select>
          )}
          {modo === 'hoje' && (
            <button
              type="button"
              onClick={() => setRegrasAbertas((v) => !v)}
              aria-expanded={regrasAbertas}
              className={`inline-flex min-h-[30px] items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition ${
                regrasAbertas
                  ? 'border-accent2 bg-accent2/15 text-accent2'
                  : 'border-line text-muted hover:text-txt'
              }`}
              title="Definições padrão: Tarefa × Story × Post × Reels"
            >
              <BookOpen size={11} />
              <span>Padrões</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCriando((v) => !v)}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 text-[10.5px] font-medium text-accent hover:bg-accent/20"
            title={modo === 'hoje' ? 'Adicionar publicação planejada' : 'Adicionar nova ideia'}
          >
            <Plus size={11} />
            <span>{modo === 'hoje' ? 'Nova' : 'Nova Ideia'}</span>
          </button>
        </div>
      </header>

      {regrasAbertas && (
        <div className="grid grid-cols-1 gap-2 border-b border-line bg-panel2/50 p-3 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[8px] border border-line bg-panel p-2.5">
            <div className="font-semibold text-txt">Tarefa (Palácio / Sistema)</div>
            <p className="mt-1 text-muted">
              Ação operacional ou curadoria. Sem foto social; vive na Agenda/Fila Técnica (aberto → fazendo → feito).
            </p>
          </div>
          <div className="rounded-[8px] border border-line bg-panel p-2.5">
            <div className="font-semibold text-accent">Story (9:16 · Sequência)</div>
            <p className="mt-1 text-muted">
              1080×1920 em sequência (ex. Promoção Fim de Ano). Planejado/Agendado aparece em Hoje; Ideia/Publicado em Mercúrio.
            </p>
          </div>
          <div className="rounded-[8px] border border-line bg-panel p-2.5">
            <div className="font-semibold text-accent">Post / Carrossel (4:5)</div>
            <p className="mt-1 text-muted">
              1080×1350 com Categoria, Pilar e edição completa de texto, imagem e link em ambas as listas.
            </p>
          </div>
          <div className="rounded-[8px] border border-line bg-panel p-2.5">
            <div className="font-semibold text-accent2">Reels (9:16 · Estação)</div>
            <p className="mt-1 text-muted">
              Roteiro + edição na Estação sobre artes curadas. Ciclo: ideia → planejado → finalizado → agendado → publicado.
            </p>
          </div>
        </div>
      )}

      {criando && (
        <div className="flex flex-col gap-2 border-b border-line bg-panel2/60 p-3 text-[12px]">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            <select
              value={novaCategoria}
              onChange={(e) =>
                setNovaCategoria(e.target.value as 'promocao' | 'post' | 'campanha')
              }
              className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              aria-label="Categoria"
            >
              <option value="promocao">Categoria: Promoção</option>
              <option value="post">Categoria: Post</option>
              <option value="campanha">Categoria: Campanha</option>
            </select>
            <select
              value={novoPilar}
              onChange={(e) => setNovoPilar(e.target.value as PilarInstagram)}
              className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              aria-label="Pilar"
            >
              <option value="Ofertas">Pilar: Ofertas</option>
              <option value="Portfólio">Pilar: Portfólio</option>
              <option value="Educação">Pilar: Educação</option>
              <option value="Filosofia">Pilar: Filosofia</option>
              <option value="Bastidores">Pilar: Bastidores</option>
              <option value="Marco">Pilar: Marco</option>
            </select>
            <select
              value={novoFormato}
              onChange={(e) =>
                setNovoFormato(e.target.value as 'story' | 'feed' | 'carrossel' | 'reels')
              }
              className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              aria-label="Formato"
            >
              <option value="story">Formato: Story (9:16)</option>
              <option value="feed">Formato: Post Feed (4:5)</option>
              <option value="carrossel">Formato: Carrossel (4:5)</option>
              <option value="reels">Formato: Reels (9:16)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <select
              value={novoEstado}
              onChange={(e) => setNovoEstado(e.target.value as 'ideia' | 'planejado' | 'finalizado')}
              className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              aria-label="Estado inicial"
            >
              <option value="ideia">Estado: Ideia (vai p/ Mercúrio)</option>
              <option value="planejado">Estado: Planejado (vai p/ Hoje)</option>
              <option value="finalizado">Estado: Finalizado (Curado)</option>
            </select>
            <input
              type="date"
              value={novoDia}
              onChange={(e) => setNovoDia(e.target.value)}
              className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2 py-1 text-txt"
              aria-label="Data"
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
            placeholder="Título / Chamada da publicação..."
            className="min-h-[36px] rounded-[7px] border border-line bg-panel px-2.5 py-1.5 text-txt"
          />
          <textarea
            rows={2}
            value={novaLegenda}
            onChange={(e) => setNovaLegenda(e.target.value)}
            placeholder="Legenda / Arte prevista..."
            className="rounded-[7px] border border-line bg-panel px-2.5 py-1.5 text-txt"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCriando(false)}
              className="min-h-[32px] rounded-[6px] border border-line px-2.5 py-1 text-[11px] text-muted"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!novoTitulo.trim() || criarPub.isPending}
              onClick={() => criarPub.mutate()}
              className="min-h-[32px] rounded-[6px] bg-accent px-3 py-1 text-[11px] font-semibold text-black disabled:opacity-40"
            >
              {criarPub.isPending ? 'Salvando...' : 'Criar publicação'}
            </button>
          </div>
        </div>
      )}

      {filtradas.length === 0 ? (
        <div className="flex items-center justify-between px-3.5 py-3 text-[12px] text-muted">
          <span>
            {modo === 'hoje'
              ? 'Nenhuma publicação Agendada ou Última Postada neste filtro.'
              : 'Nenhuma Ideia ou Publicada neste filtro.'}
          </span>
          {modo === 'hoje' && (
            <button
              type="button"
              onClick={() => navegar('agenda', 'posts')}
              className="text-[11px] text-accent hover:underline"
            >
              abrir Posts &amp; Peças
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-line">
          {(() => {
            if (modo === 'acervo') {
              const POR_PAG = 6
              const totalPags = Math.max(1, Math.ceil(filtradas.length / POR_PAG))
              const pagAtual = Math.min(paginaAcervo, totalPags - 1)
              const visiveis = filtradas.slice(pagAtual * POR_PAG, (pagAtual + 1) * POR_PAG)
              return (
                <>
                  {visiveis.map((p) => (
                    <PublicacaoCard
                      key={p.id}
                      pub={p}
                      compacto={compacto}
                      onAbrirFoto={(fotoAlvo) => setModalPub({ id: p.id, foto: fotoAlvo })}
                    />
                  ))}
                  {totalPags > 1 && (
                    <div className="flex items-center justify-between px-3.5 py-2 text-[11px] text-muted">
                      <button
                        type="button"
                        disabled={pagAtual === 0}
                        onClick={() => setPaginaAcervo((n) => Math.max(0, n - 1))}
                        className="rounded-[6px] border border-line bg-panel2 px-2.5 py-1 hover:border-accent hover:text-txt disabled:opacity-40"
                      >
                        Anterior
                      </button>
                      <span className="tabular-nums">
                        Página {pagAtual + 1} de {totalPags} ({filtradas.length} peças)
                      </span>
                      <button
                        type="button"
                        disabled={pagAtual >= totalPags - 1}
                        onClick={() => setPaginaAcervo((n) => Math.min(totalPags - 1, n + 1))}
                        className="rounded-[6px] border border-line bg-panel2 px-2.5 py-1 hover:border-accent hover:text-txt disabled:opacity-40"
                      >
                        Próxima
                      </button>
                    </div>
                  )}
                </>
              )
            }
            return (
              <>
                {(mostrarTodas ? filtradas : filtradas.slice(0, 6)).map((p) => (
                  <PublicacaoCard
                    key={p.id}
                    pub={p}
                    compacto={compacto}
                    onAbrirFoto={(fotoAlvo) => setModalPub({ id: p.id, foto: fotoAlvo })}
                  />
                ))}
                {filtradas.length > 6 && (
                  <div className="px-3.5 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => setMostrarTodas((v) => !v)}
                      className="text-[11px] font-medium text-accent hover:underline"
                    >
                      {mostrarTodas ? 'Recolher lista' : `Ver todas (${filtradas.length})`}
                    </button>
                  </div>
                )}
              </>
            )
          })()}
        </div>
      )}

      {modo === 'hoje' && emAnalise && emAnalise.length > 0 && (() => {
        const POR_PAG_ANALISE = 6
        const totalPagAnalise = Math.max(1, Math.ceil(emAnalise.length / POR_PAG_ANALISE))
        const pagAnaliseAtual = Math.min(paginaAnalise, totalPagAnalise - 1)
        const analiseVisiveis = emAnalise.slice(
          pagAnaliseAtual * POR_PAG_ANALISE,
          (pagAnaliseAtual + 1) * POR_PAG_ANALISE,
        )
        return (
          <div className="border-t border-line bg-panel2/35 px-3.5 py-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Em análise · Contemplação direta ({emAnalise.length})
              </span>
              <button
                type="button"
                onClick={() => navegar('agenda', 'posts')}
                className="text-[11px] font-medium text-accent hover:underline"
              >
                ver todos em Posts &amp; Peças
              </button>
            </div>
            <ul className="flex flex-col divide-y divide-line/60">
              {analiseVisiveis.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-2 py-1 text-[11.5px]"
                >
                  <button
                    type="button"
                    onClick={() => navegar('agenda', 'posts')}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left hover:text-accent"
                    title="Abrir em Posts & Peças"
                  >
                    <span className="shrink-0 font-mono text-[10px] text-muted">
                      #{p.palacio_id ?? p.id}
                    </span>
                    <span className="truncar font-medium text-txt">{p.titulo}</span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5 text-[10px]">
                    <span className="rounded border border-line bg-bg px-1.5 py-0.2 uppercase text-muted">
                      {p.formato}
                    </span>
                    {p.horario && (
                      <span className="font-mono text-muted tabular-nums">{p.horario}</span>
                    )}
                    <span
                      className={`rounded-full border px-1.5 py-0.2 font-medium ${
                        ESTADO_COR[p.estado] ?? 'border-line bg-panel2 text-muted'
                      }`}
                    >
                      {p.estado}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            {totalPagAnalise > 1 && (
              <div className="mt-2 flex items-center justify-between border-t border-line/50 pt-2 text-[10.5px] text-muted">
                <button
                  type="button"
                  disabled={pagAnaliseAtual === 0}
                  onClick={() => setPaginaAnalise((n) => Math.max(0, n - 1))}
                  className="rounded border border-line bg-panel2 px-2 py-0.5 hover:border-accent hover:text-txt disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="tabular-nums">
                  Página {pagAnaliseAtual + 1} de {totalPagAnalise}
                </span>
                <button
                  type="button"
                  disabled={pagAnaliseAtual >= totalPagAnalise - 1}
                  onClick={() => setPaginaAnalise((n) => Math.min(totalPagAnalise - 1, n + 1))}
                  className="rounded border border-line bg-panel2 px-2 py-0.5 hover:border-accent hover:text-txt disabled:opacity-40"
                >
                  Próxima
                </button>
              </div>
            )}
          </div>
        )
      })()}

      {pubModal && (
        <ModalFotoChamado
          chamado={publicacaoParaChamado(pubModal)}
          fotoInicial={modalPub?.foto}
          salvando={editar.isPending}
          aoFechar={() => setModalPub(null)}
          aoSalvarFoto={salvarFotoModal}
        />
      )}
    </section>
  )
}

export function PublicacoesHojeCard({
  mercurio,
  compacto,
}: {
  mercurio?: PainelMercurioDados
  compacto?: boolean
}) {
  const { listaVisor, emAnalise } = useMemo(() => {
    const mapa = new Map<string, PublicacaoHojeItem>()
    for (const p of mercurio?.publicacoes_hoje ?? []) {
      mapa.set(p.id, p)
    }
    for (const p of mercurio?.publicacoes_mercurio ?? []) {
      if (!mapa.has(p.id)) mapa.set(p.id, p)
    }
    const todas = Array.from(mapa.values())

    const agendadas = todas.filter((p) => p.estado === 'agendado')
    const publicadas = todas
      .filter((p) => p.estado === 'publicado' || p.feito)
      .sort((a, b) => (b.dia || '').localeCompare(a.dia || '') || (b.palacio_id ?? 0) - (a.palacio_id ?? 0))
    const ultimaPostada = publicadas[0]

    const visor =
      ultimaPostada && !agendadas.some((p) => p.id === ultimaPostada.id)
        ? [...agendadas, ultimaPostada]
        : agendadas

    const idsVisor = new Set(visor.map((p) => p.id))
    const analise = todas.filter(
      (p) =>
        !idsVisor.has(p.id) &&
        p.estado !== 'arquivado' &&
        p.estado !== 'publicado' &&
        !p.feito,
    )

    return { listaVisor: visor, emAnalise: analise }
  }, [mercurio?.publicacoes_hoje, mercurio?.publicacoes_mercurio])

  return (
    <PublicacoesPainel
      modo="hoje"
      lista={listaVisor}
      emAnalise={emAnalise}
      compacto={compacto}
    />
  )
}

export function MesaIdeiasPublicacoesCard({ mercurio }: { mercurio?: PainelMercurioDados }) {
  const todas = useMemo(() => {
    const mapa = new Map<string, PublicacaoHojeItem>()
    for (const p of mercurio?.publicacoes_hoje ?? []) {
      const chave = p.palacio_id ? `pal_${p.palacio_id}` : p.id
      if (!mapa.has(chave)) mapa.set(chave, p)
    }
    for (const p of mercurio?.publicacoes_mercurio ?? []) {
      const chave = p.palacio_id ? `pal_${p.palacio_id}` : p.id
      if (!mapa.has(chave)) mapa.set(chave, p)
    }
    return Array.from(mapa.values())
  }, [mercurio?.publicacoes_hoje, mercurio?.publicacoes_mercurio])

  return <PublicacoesPainel modo="acervo" lista={todas} />
}

function ColunaAtividade({
  titulo,
  icone,
  itens,
  corDestaque,
}: {
  titulo: string
  icone: React.ReactNode
  itens: AtividadeHojeItem[]
  corDestaque: string
}) {
  const [limite, setLimite] = useState(4)
  return (
    <div className="flex flex-col gap-1.5 rounded-[9px] border border-line bg-panel2/50 p-2.5">
      <div className={`flex items-center gap-1.5 text-[11.5px] font-semibold ${corDestaque}`}>
        {icone}
        <span>{titulo}</span>
        <span className="ml-auto font-normal text-muted tabular-nums">{itens.length}</span>
      </div>
      {itens.length === 0 ? (
        <p className="text-[11px] text-muted">Sem registros para hoje.</p>
      ) : (
        <div className="flex flex-col divide-y divide-line/50">
          {itens.slice(0, limite).map((it) => (
            <div key={it.id} className="flex items-center gap-2 py-1 text-[11px]">
              <span className="shrink-0 font-mono text-[10px] text-muted">{it.horario || '--:--'}</span>
              <span className="min-w-0 flex-1 truncate text-txt" title={it.titulo}>
                {it.titulo}
              </span>
              <span
                className={`shrink-0 rounded border px-1.5 py-0.2 text-[9.5px] ${
                  ESTADO_COR[it.estado] || ESTADO_COR.aguardando
                }`}
              >
                {it.estado}
              </span>
            </div>
          ))}
        </div>
      )}
      {itens.length > limite && (
        <button
          type="button"
          onClick={() => setLimite((n) => n + 5)}
          className="text-left text-[10.5px] text-accent hover:underline"
        >
          Ver mais ({itens.length - limite})
        </button>
      )}
    </div>
  )
}

export function AtividadesAgentesHojeCard({ mercurio }: { mercurio?: PainelMercurioDados }) {
  const atv = mercurio?.atividades_hoje
  const merc = atv?.mercurio ?? []
  const rav = atv?.raven ?? []

  return (
    <section id="hoje-bloco-atividades" className="rounded-[12px] border border-line bg-panel">
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <Users size={14} className="text-accent2" />
        <span className="font-semibold text-txt">Atividades de hoje · Mercúrio &amp; Raven</span>
      </header>
      <div className="grid grid-cols-1 gap-2.5 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ColunaAtividade
          titulo="Mercúrio"
          icone={<Sparkles size={12} />}
          itens={merc}
          corDestaque="text-accent"
        />
        <ColunaAtividade
          titulo="Raven"
          icone={<Sparkles size={12} />}
          itens={rav}
          corDestaque="text-accent2"
        />
      </div>
    </section>
  )
}
