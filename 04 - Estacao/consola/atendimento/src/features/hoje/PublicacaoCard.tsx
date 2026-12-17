import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  MessageSquarePlus,
  Pencil,
  Trash2,
} from 'lucide-react'
import { post } from '../../lib/api'
import {
  useAbrirChamadaPalacio,
  useEditarChamado,
  useRemoverChamado,
  useResolverChamado,
  type CampanhaPalcoItem,
  type CategoriaChamado,
  type PublicacaoHojeItem,
} from '../mercurio/ponteMercurio'
import { baixarFotoChamado, ChamadoColunaFoto } from '../mercurio/ModalFotoChamado'

export type PilarInstagram =
  | 'Ofertas'
  | 'Portfólio'
  | 'Educação'
  | 'Filosofia'
  | 'Bastidores'
  | 'Marco'

export const ESTADOS_PUBLICACAO_VALIDOS = [
  'nao_validada',
  'ideia',
  'planejado',
  'finalizado',
  'agendado',
  'publicado',
  'divergente',
  'congelada',
  'arquivado',
] as const

export const ESTADO_ROTULO: Record<string, string> = {
  nao_validada: 'Não validada',
  ideia: 'Ideia',
  planejado: 'Planejado',
  finalizado: 'Finalizado',
  agendado: 'Agendado',
  publicado: 'Publicado',
  divergente: 'Divergente',
  congelada: 'Congelada',
  arquivado: 'Arquivado',
  aguardando_marcus: 'Aguardando Marcus',
}

export const FORMATO_COR: Record<string, string> = {
  carrossel: 'border-accent/45 bg-accent/15 text-accent',
  feed: 'border-accent2/45 bg-accent2/15 text-accent2',
  story: 'border-sky-400/45 bg-sky-400/15 text-sky-300',
  reels: 'border-fuchsia-400/45 bg-fuchsia-400/15 text-fuchsia-300',
}

export const ESTADO_COR: Record<string, string> = {
  feito: 'bg-ok/15 text-ok border-ok/35',
  publicado: 'bg-ok/15 text-ok border-ok/35',
  agendado: 'bg-accent2/15 text-accent2 border-accent2/35',
  finalizado: 'bg-accent/15 text-accent border-accent/35',
  aprovado: 'bg-accent2/15 text-accent2 border-accent2/35',
  planejado: 'bg-warn/15 text-warn border-warn/35',
  fazendo: 'bg-accent/15 text-accent border-accent/35',
  aguardando_marcus: 'bg-warn/15 text-warn border-warn/35',
  nao_validada: 'bg-amber-400/15 text-amber-300 border-amber-400/40',
  divergente: 'bg-err/15 text-err border-err/45',
  congelada: 'bg-sky-400/15 text-sky-300 border-sky-400/40',
  aguardando: 'bg-panel2 text-muted border-line',
  ideia: 'bg-panel2 text-muted border-line',
  rascunho: 'bg-panel2 text-muted border-line',
  arquivado: 'bg-panel2 text-muted/70 border-line',
}

function montarMateria(cat: string, pilar: PilarInstagram): string {
  const pref = cat === 'campanha' ? 'Campanha' : cat === 'promocao' ? 'Promoção' : 'Post'
  return `${pref} · ${pilar}`
}

export function PublicacaoCard({
  pub: p,
  compacto,
  campanhas,
  mostrarCampanhaBadge = true,
  onAbrirFoto,
  onAbrirNoDebug,
}: {
  pub: PublicacaoHojeItem
  compacto?: boolean
  campanhas?: CampanhaPalcoItem[]
  mostrarCampanhaBadge?: boolean
  onAbrirFoto: (fotoAlvo?: string) => void
  onAbrirNoDebug?: (pub: PublicacaoHojeItem) => void
}) {
  const qc = useQueryClient()
  const editarChamado = useEditarChamado()
  const resolverChamado = useResolverChamado()
  const removerChamado = useRemoverChamado()
  const abrirChamada = useAbrirChamadaPalacio()

  const [aberto, setAberto] = useState(false)
  const [editando, setEditando] = useState(false)
  const [linkDraft, setLinkDraft] = useState(p.link_publicado ?? '')
  const [erroAcao, setErroAcao] = useState('')

  const [editTexto, setEditTexto] = useState(p.titulo)
  const [editLegenda, setEditLegenda] = useState(p.legenda)
  const [editArte, setEditArte] = useState(p.arte)
  const [editCategoria, setEditCategoria] = useState<'promocao' | 'post' | 'campanha'>(
    p.categoria === 'campanha' ? 'campanha' : p.categoria === 'promocao' ? 'promocao' : 'post',
  )
  const [editPilar, setEditPilar] = useState<PilarInstagram>(
    (['Ofertas', 'Portfólio', 'Educação', 'Filosofia', 'Bastidores', 'Marco'].includes(
      p.pilar || '',
    )
      ? p.pilar
      : 'Ofertas') as PilarInstagram,
  )
  const [editFormato, setEditFormato] = useState<'story' | 'feed' | 'carrossel' | 'reels'>(
    (['story', 'feed', 'carrossel', 'reels'].includes(p.formato) ? p.formato : 'feed') as
      | 'story'
      | 'feed'
      | 'carrossel'
      | 'reels',
  )
  const [editDia, setEditDia] = useState(p.dia || '')
  const [editHora, setEditHora] = useState(p.hora || '')
  const [editEstado, setEditEstado] = useState(
    (ESTADOS_PUBLICACAO_VALIDOS as readonly string[]).includes(p.estado)
      ? p.estado
      : p.feito
        ? 'publicado'
        : 'ideia',
  )
  const [editLink, setEditLink] = useState(p.link_publicado ?? '')
  const [editCampanhaId, setEditCampanhaId] = useState(
    p.campanha_id != null ? String(p.campanha_id) : '',
  )

  const invalidarTudo = () => {
    qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    qc.invalidateQueries({ queryKey: ['palacio'] })
    qc.invalidateQueries({ queryKey: ['status'] })
  }

  const salvarEdicao = useMutation({
    mutationFn: async (dados: {
      estado?: string
      link?: string
      completo?: boolean
    }) => {
      const novoEst = dados.estado
      if (p.palacio_id) {
        const body: Record<string, unknown> = { id: p.palacio_id }
        if (dados.completo) {
          body.texto = editTexto.trim()
          body.observacao = editLegenda.trim()
          body.alvo = editArte.trim()
          body.materia = montarMateria(editCategoria, editPilar)
          body.formato = editFormato
          if (editDia.trim()) body.dia = editDia.trim()
          body.hora = editHora.trim()
          body.estado_post = editEstado
          body.link_publicado = editLink.trim()
          if (campanhas) {
            body.subtarefa_de = editCampanhaId ? Number(editCampanhaId) : null
          }
        } else {
          if (novoEst !== undefined) body.estado_post = novoEst
          if (dados.link !== undefined) body.link_publicado = dados.link
        }
        await post('/palacio/update', body)
        const estAlvo = dados.completo ? editEstado : novoEst
        if (estAlvo === 'publicado') {
          await post('/palacio/feito', { id: p.palacio_id, feito: true })
        } else if (estAlvo && estAlvo !== 'arquivado' && p.feito) {
          await post('/palacio/feito', { id: p.palacio_id, feito: false })
        }
        return
      }
      if (p.chamado_id) {
        if (dados.completo) {
          await editarChamado.mutateAsync({
            id: p.chamado_id,
            assunto: editTexto.trim(),
            mensagem: editLegenda.trim(),
            categoria: editCategoria as CategoriaChamado,
          })
          await resolverChamado.mutateAsync({
            id: p.chamado_id,
            resolvido: editEstado === 'publicado',
          })
        } else if (novoEst !== undefined) {
          await resolverChamado.mutateAsync({
            id: p.chamado_id,
            resolvido: novoEst === 'publicado',
          })
        }
      }
    },
    onSuccess: () => {
      setErroAcao('')
      setEditando(false)
      invalidarTudo()
    },
    onError: (err: Error) => setErroAcao(err.message),
  })

  const deletarPub = useMutation({
    mutationFn: async () => {
      if (p.palacio_id) {
        await post('/palacio/delete', { id: p.palacio_id })
        return
      }
      if (p.chamado_id) {
        await removerChamado.mutateAsync(p.chamado_id)
      }
    },
    onSuccess: () => {
      setErroAcao('')
      invalidarTudo()
    },
    onError: (err: Error) => setErroAcao(err.message),
  })

  const corEstado = ESTADO_COR[p.estado] || ESTADO_COR.ideia
  const multiSlides = (p.fotos?.length ?? 0) > 1

  const iniciarEdicao = () => {
    setEditTexto(p.titulo)
    setEditLegenda(p.legenda)
    setEditArte(p.arte)
    setEditCategoria(
      p.categoria === 'campanha' ? 'campanha' : p.categoria === 'promocao' ? 'promocao' : 'post',
    )
    setEditPilar(
      (['Ofertas', 'Portfólio', 'Educação', 'Filosofia', 'Bastidores', 'Marco'].includes(
        p.pilar || '',
      )
        ? p.pilar
        : 'Ofertas') as PilarInstagram,
    )
    setEditFormato(
      (['story', 'feed', 'carrossel', 'reels'].includes(p.formato) ? p.formato : 'feed') as
        | 'story'
        | 'feed'
        | 'carrossel'
        | 'reels',
    )
    setEditDia(p.dia || '')
    setEditHora(p.hora || '')
    setEditEstado(
      (ESTADOS_PUBLICACAO_VALIDOS as readonly string[]).includes(p.estado)
        ? p.estado
        : p.feito
          ? 'publicado'
          : 'ideia',
    )
    setEditLink(p.link_publicado ?? '')
    setEditCampanhaId(p.campanha_id != null ? String(p.campanha_id) : '')
    setEditando(true)
  }

  const corFormato = FORMATO_COR[p.formato] ?? 'border-line bg-panel2 text-muted'
  const rotuloEstado = ESTADO_ROTULO[p.estado] ?? p.estado.replace(/_/g, ' ')

  return (
    <div
      className={`flex gap-3 ${
        multiSlides ? 'flex-col sm:flex-row sm:items-start' : 'flex-row items-start'
      } ${compacto ? 'px-3 py-2.5 sm:px-3.5' : 'px-3 py-3 sm:px-3.5'}`}
    >
      <ChamadoColunaFoto
        foto={p.foto}
        fotos={p.fotos}
        formato={p.formato}
        assunto={p.titulo}
        mostrarVazio
        onAbrirFoto={onAbrirFoto}
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              title={`ID no Palácio: ${p.id}`}
              className="rounded border border-line bg-panel px-1.5 py-0.5 font-mono font-semibold text-txt"
            >
              #{p.palacio_id ?? p.id}
            </span>
            <span className={`rounded border px-1.5 py-0.5 font-semibold uppercase ${corFormato}`}>
              {p.formato}
            </span>
            {p.post_ref && (
              <span className="rounded border border-line bg-bg px-1.5 py-0.5 font-mono text-[10px] text-txt">
                {p.post_ref}
              </span>
            )}
            <span className={`rounded border px-1.5 py-0.5 font-medium ${corEstado}`}>
              {rotuloEstado}
            </span>
            {mostrarCampanhaBadge &&
              (p.campanha_id != null ? (
                <span
                  title={p.campanha_nome || `Campanha #${p.campanha_id}`}
                  className="inline-flex max-w-[220px] items-center gap-1 truncate rounded border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent"
                >
                  <FolderKanban size={10} className="shrink-0" />
                  <span className="truncate">
                    #{p.campanha_id} {p.campanha_nome || 'Campanha'}
                  </span>
                </span>
              ) : (
                <span className="rounded border border-line/70 bg-panel2 px-1.5 py-0.5 text-[10px] text-muted">
                  Avulsa
                </span>
              ))}
            {(p.cartas_total ?? 0) > 0 && (
              <span
                title="Cartas/matrizes vinculadas em publicacao_imagens"
                className="inline-flex items-center gap-1 rounded border border-line bg-bg px-1.5 py-0.5 text-[10px] text-muted tabular-nums"
              >
                <Layers size={10} />
                {p.cartas_total} {p.cartas_total === 1 ? 'carta' : 'cartas'}
              </span>
            )}
            {p.horario && <span className="font-mono text-muted tabular-nums">{p.horario}</span>}
            {p.pilar && (
              <span className="rounded border border-accent2/30 bg-accent2/10 px-1.5 py-0.5 font-medium text-accent2">
                {p.pilar}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAberto((v) => !v)}
            aria-expanded={aberto}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-line bg-panel2 px-2.5 py-0.5 text-[10.5px] font-medium text-accent transition hover:border-accent"
          >
            <span>{aberto ? 'Recolher' : 'Expandir'}</span>
            {aberto ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
          </button>
        </div>

        {editando ? (
          <div className="mt-2 flex flex-col gap-2 rounded-[9px] border border-accent/40 bg-panel2 p-2.5 text-[12px]">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={editCategoria}
                onChange={(e) =>
                  setEditCategoria(e.target.value as 'promocao' | 'post' | 'campanha')
                }
                aria-label="Categoria"
                className="min-h-[34px] rounded-[6px] border border-line bg-panel px-2 py-1 text-txt"
              >
                <option value="promocao">Categoria: Promoção</option>
                <option value="post">Categoria: Post</option>
                <option value="campanha">Categoria: Campanha</option>
              </select>
              <select
                value={editPilar}
                onChange={(e) => setEditPilar(e.target.value as PilarInstagram)}
                aria-label="Pilar"
                className="min-h-[34px] rounded-[6px] border border-line bg-panel px-2 py-1 text-txt"
              >
                <option value="Ofertas">Pilar: Ofertas</option>
                <option value="Portfólio">Pilar: Portfólio</option>
                <option value="Educação">Pilar: Educação</option>
                <option value="Filosofia">Pilar: Filosofia</option>
                <option value="Bastidores">Pilar: Bastidores</option>
                <option value="Marco">Pilar: Marco</option>
              </select>
              <select
                value={editFormato}
                onChange={(e) =>
                  setEditFormato(e.target.value as 'story' | 'feed' | 'carrossel' | 'reels')
                }
                aria-label="Formato"
                className="min-h-[34px] rounded-[6px] border border-line bg-panel px-2 py-1 text-txt"
              >
                <option value="story">Formato: Story (9:16)</option>
                <option value="feed">Formato: Post Feed (4:5)</option>
                <option value="carrossel">Formato: Carrossel (4:5)</option>
                <option value="reels">Formato: Reels (9:16)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={editEstado}
                onChange={(e) => setEditEstado(e.target.value)}
                aria-label="Condição / Estado"
                className="min-h-[34px] rounded-[6px] border border-line bg-panel px-2 py-1 text-txt"
              >
                <option value="nao_validada">Estado: Não validada</option>
                <option value="ideia">Estado: Ideia</option>
                <option value="planejado">Estado: Planejado</option>
                <option value="finalizado">Estado: Finalizado (Curado)</option>
                <option value="agendado">Estado: Agendado</option>
                <option value="publicado">Estado: Publicado</option>
                <option value="divergente">Estado: Divergente</option>
                <option value="arquivado">Estado: Arquivado</option>
              </select>
              {p.palacio_id && (
                <>
                  <input
                    type="date"
                    value={editDia}
                    onChange={(e) => setEditDia(e.target.value)}
                    aria-label="Data"
                    className="min-h-[34px] rounded-[6px] border border-line bg-panel px-2 py-1 text-txt"
                  />
                  <input
                    type="text"
                    value={editHora}
                    onChange={(e) => setEditHora(e.target.value)}
                    placeholder="Horário (ex. 12:00)"
                    aria-label="Horário"
                    className="min-h-[34px] rounded-[6px] border border-line bg-panel px-2 py-1 text-txt"
                  />
                </>
              )}
            </div>

            {p.palacio_id && campanhas && campanhas.length > 0 && (
              <select
                value={editCampanhaId}
                onChange={(e) => setEditCampanhaId(e.target.value)}
                aria-label="Campanha pai"
                className="min-h-[34px] rounded-[6px] border border-line bg-panel px-2 py-1 text-txt"
              >
                <option value="">Sem campanha (Avulsa)</option>
                {campanhas.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    Campanha #{c.id} — {c.titulo}
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              value={editTexto}
              onChange={(e) => setEditTexto(e.target.value)}
              placeholder="Chamada / Título"
              className="min-h-[34px] rounded-[6px] border border-line bg-panel px-2.5 py-1 text-txt"
            />
            {p.palacio_id && (
              <input
                type="text"
                value={editArte}
                onChange={(e) => setEditArte(e.target.value)}
                placeholder="Arte / Referência (ex. 62_krampus_cranios.png)"
                className="min-h-[34px] rounded-[6px] border border-line bg-panel px-2.5 py-1 text-txt"
              />
            )}
            <textarea
              rows={3}
              value={editLegenda}
              onChange={(e) => setEditLegenda(e.target.value)}
              placeholder="Legenda / Copy"
              className="rounded-[6px] border border-line bg-panel px-2.5 py-1.5 text-txt"
            />
            {p.palacio_id && (
              <input
                type="url"
                value={editLink}
                onChange={(e) => setEditLink(e.target.value)}
                placeholder="Link publicado (https://instagram.com/...)"
                className="min-h-[34px] rounded-[6px] border border-line bg-panel px-2.5 py-1 text-txt"
              />
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditando(false)}
                className="min-h-[32px] rounded-[6px] border border-line px-2.5 py-1 text-[11px] text-muted"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!editTexto.trim() || salvarEdicao.isPending}
                onClick={() => {
                  if (
                    editEstado === 'publicado' &&
                    p.estado !== 'publicado' &&
                    !confirm(
                      `Confirmar publicação "${editTexto.trim()}"? Nunca marcar publicado sem aval final do Marcus.`,
                    )
                  ) {
                    return
                  }
                  salvarEdicao.mutate({ completo: true })
                }}
                className="min-h-[32px] rounded-[6px] bg-accent px-3 py-1 text-[11px] font-semibold text-black disabled:opacity-40"
              >
                {salvarEdicao.isPending ? 'Salvando...' : 'Salvar edição'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p
              onClick={() => setAberto((v) => !v)}
              className="mt-1.5 cursor-pointer text-[13px] font-semibold leading-snug text-txt hover:text-accent"
            >
              {p.titulo}
            </p>
            {p.arte && <p className="mt-0.5 font-mono text-[11px] text-muted">Arte: {p.arte}</p>}
            {p.legenda && (
              <>
                <p
                  className={`mt-1 whitespace-pre-wrap [overflow-wrap:anywhere] text-[12px] leading-relaxed text-txt/90 ${
                    aberto ? '' : 'line-clamp-2'
                  }`}
                >
                  {p.legenda}
                </p>
                {p.legenda.length > 120 && (
                  <button
                    type="button"
                    onClick={() => setAberto((v) => !v)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                  >
                    {aberto ? 'Recolher legenda' : 'Expandir legenda'}
                  </button>
                )}
              </>
            )}

            {p.link_publicado && (
              <a
                href={p.link_publicado}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-ok hover:underline"
              >
                <ExternalLink size={11} />
                <span>Ver publicado</span>
              </a>
            )}

            {aberto && p.palacio_id && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <input
                  type="url"
                  value={linkDraft}
                  onChange={(e) => setLinkDraft(e.target.value)}
                  placeholder="Link publicado (https://instagram.com/p/...)"
                  className="min-h-[32px] min-w-[180px] flex-1 rounded-[6px] border border-line bg-panel2 px-2 py-1 text-[11px] text-txt outline-none focus:border-accent"
                />
                <button
                  type="button"
                  disabled={salvarEdicao.isPending}
                  onClick={() => salvarEdicao.mutate({ link: linkDraft.trim() })}
                  className="min-h-[32px] rounded-[6px] border border-accent/40 bg-accent/15 px-2.5 py-1 text-[11px] font-medium text-accent hover:bg-accent/25 disabled:opacity-40"
                >
                  Salvar link
                </button>
              </div>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
              <select
                aria-label={`Estado de ${p.titulo}`}
                disabled={salvarEdicao.isPending}
                value={
                  (ESTADOS_PUBLICACAO_VALIDOS as readonly string[]).includes(p.estado)
                    ? p.estado
                    : p.feito
                      ? 'publicado'
                      : 'ideia'
                }
                onChange={(e) => {
                  const novoEst = e.target.value
                  if (
                    novoEst === 'publicado' &&
                    !confirm(
                      `Confirmar publicação "${p.titulo}"? Nunca marcar publicado sem aval final do Marcus.`,
                    )
                  ) {
                    return
                  }
                  salvarEdicao.mutate({ estado: novoEst })
                }}
                className="min-h-[32px] rounded-[6px] border border-line bg-panel2 px-2 py-0.5 text-[11px] font-medium text-txt outline-none focus:border-accent"
              >
                <option value="nao_validada">Estado: Não validada</option>
                <option value="ideia">Estado: Ideia</option>
                <option value="planejado">Estado: Planejado</option>
                <option value="finalizado">Estado: Finalizado (Curado)</option>
                <option value="agendado">Estado: Agendado</option>
                <option value="publicado">Estado: Publicado</option>
                <option value="divergente">Estado: Divergente</option>
                <option value="arquivado">Estado: Arquivado</option>
              </select>

              {onAbrirNoDebug && p.palacio_id && (
                <button
                  type="button"
                  onClick={() => onAbrirNoDebug(p)}
                  title="Abrir esta publicação direto no Debug das artes"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-[6px] border border-accent/35 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent hover:bg-accent/20"
                >
                  <Layers size={12} />
                  <span>Debug</span>
                </button>
              )}

              {p.palacio_id && (
                <button
                  type="button"
                  disabled={abrirChamada.isPending}
                  onClick={() => {
                    const partes = [
                      `Publicação #${p.palacio_id} — ${p.titulo}`,
                      `Estado: ${p.estado}${p.dia ? ` · ${p.dia}` : ''}${p.hora ? ` ${p.hora}` : ''} · ${p.formato}`,
                      p.link_publicado ? `Link: ${p.link_publicado}` : 'Sem link publicado',
                      p.legenda ? `\n${p.legenda.slice(0, 700)}` : '',
                    ].filter(Boolean)
                    abrirChamada.mutate(
                      {
                        palacio_id: p.palacio_id as number,
                        assunto: `Abertura #${p.palacio_id} — ${p.titulo.slice(0, 90)}`,
                        mensagem: partes.join('\n'),
                        foto: p.foto || undefined,
                        categoria: 'post',
                        tipo_midia: p.formato,
                        em_resposta_a: p.chamado_id,
                      },
                      {
                        onError: (err) =>
                          setErroAcao(
                            err instanceof Error ? err.message : 'Falha ao abrir chamada.',
                          ),
                      },
                    )
                  }}
                  title="Abrir chamada na Mesa com esta publicação preenchida (#ID, foto, dia e estado)"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-[6px] border border-amber-400/45 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200 hover:bg-amber-400/20 disabled:opacity-40"
                >
                  <MessageSquarePlus size={12} />
                  <span>{abrirChamada.isPending ? 'A abrir…' : 'Abrir chamada'}</span>
                </button>
              )}

              {p.palacio_id && (
                <button
                  type="button"
                  disabled={salvarEdicao.isPending}
                  onClick={() => {
                    const restaurando = p.estado === 'arquivado'
                    const destino = restaurando ? (p.feito ? 'publicado' : 'planejado') : 'arquivado'
                    salvarEdicao.mutate({ estado: destino })
                  }}
                  title={
                    p.estado === 'arquivado'
                      ? 'Restaurar esta publicação para a vista ativa'
                      : 'Arquivar esta publicação (preserva foto, link e matrizes)'
                  }
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-[6px] border border-line bg-panel2 px-2 py-0.5 text-[11px] text-muted hover:border-accent hover:text-txt disabled:opacity-40"
                >
                  {p.estado === 'arquivado' ? <ArchiveRestore size={12} /> : <Archive size={12} />}
                  <span>{p.estado === 'arquivado' ? 'Restaurar' : 'Arquivar'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onAbrirFoto(p.foto)}
                title="Trocar ou remover imagem desta publicação"
                className="inline-flex min-h-[32px] items-center gap-1 rounded-[6px] border border-line bg-panel2 px-2 py-0.5 text-[11px] text-muted hover:border-accent hover:text-txt"
              >
                <ImageIcon size={12} />
                <span>Imagem</span>
              </button>

              {p.foto && (
                <button
                  type="button"
                  onClick={() =>
                    baixarFotoChamado(p.foto, p.titulo).catch((e) =>
                      setErroAcao(e instanceof Error ? e.message : 'Falha ao baixar arte.'),
                    )
                  }
                  title="Baixar arte sem alterar o arquivo original"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-[6px] border border-accent/35 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent hover:bg-accent/20"
                >
                  <Download size={12} />
                  <span>Baixar</span>
                </button>
              )}

              <button
                type="button"
                onClick={iniciarEdicao}
                title="Editar texto, legenda, categoria, pilar, dia e condição"
                className="inline-flex min-h-[32px] items-center gap-1 rounded-[6px] border border-line bg-panel2 px-2.5 py-0.5 text-[11px] text-muted hover:border-accent hover:text-txt"
              >
                <Pencil size={11} />
                <span>Editar</span>
              </button>

              <button
                type="button"
                disabled={deletarPub.isPending}
                onClick={() => {
                  if (
                    confirm(
                      `Deletar a publicação "${p.titulo}"? A arte de origem não será apagada.`,
                    )
                  ) {
                    deletarPub.mutate()
                  }
                }}
                title="Deletar esta publicação (preserva a arte de origem)"
                className="inline-flex min-h-[32px] items-center gap-1 rounded-[6px] border border-line bg-panel2 px-2 py-0.5 text-[11px] text-muted hover:border-err hover:text-err disabled:opacity-40"
              >
                <Trash2 size={12} />
                <span>Deletar</span>
              </button>
            </div>
          </>
        )}

        {erroAcao && <p className="mt-1.5 text-[11px] text-err">{erroAcao}</p>}
      </div>
    </div>
  )
}
