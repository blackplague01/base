import {
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Image as ImageIcon,
  MessageSquarePlus,
  Pencil,
  Sparkles,
  Terminal,
  Trash2,
} from 'lucide-react'
import type { CategoriaChamado, MensagemPonte, PrioridadeChamado } from './ponteMercurio'
import { ChamadoColunaFoto, ChamadoFotoThumb } from './ModalFotoChamado'

export const CATEGORIAS_VITRINE = new Set([
  'post',
  'promocao',
  'campanha',
  'lead_quente',
  'aprovacao',
])

export interface EdicaoChamadoForm {
  assunto: string
  setAssunto: (v: string) => void
  mensagem: string
  setMensagem: (v: string) => void
  prioridade: PrioridadeChamado
  setPrioridade: (v: PrioridadeChamado) => void
  categoria: CategoriaChamado
  setCategoria: (v: CategoriaChamado) => void
  acao: string
  setAcao: (v: string) => void
  foto: string
  setFoto: (v: string) => void
  salvando: boolean
  onCancelar: () => void
  onSalvar: () => void
}

export interface ChamadoCardProps {
  chamado: MensagemPonte
  observadoPorMercurio: boolean
  formatarHora: (iso: string) => string
  expandido: boolean
  onToggleExpandir: () => void
  editando: boolean
  editor: EdicaoChamadoForm
  onIniciarEdicao: () => void
  onAbrirFoto: (fotoAlvo?: string) => void
  onMandarParaMesa: () => void
  onToggleResolvido: () => void
  onRemover: () => void
  resolvendoPending: boolean
  removendoPending: boolean
}

function rotuloCategoria(cat?: string): string {
  const c = (cat || 'geral').toLowerCase()
  if (c === 'promocao') return 'Promoção'
  if (c === 'lead_quente') return 'Lead Quente'
  if (c === 'aprovacao') return 'Aprovação'
  if (c === 'post') return 'Post'
  if (c === 'campanha') return 'Campanha'
  if (c === 'sistema') return 'Sistema'
  if (c === 'incidente') return 'Incidente'
  return 'Geral'
}

function ChamadoStatusLeitura({
  chamado,
  observado,
}: {
  chamado: MensagemPonte
  observado: boolean
}) {
  if (chamado.para !== 'Mercurio') return null
  if (observado) {
    return (
      <span className="flex items-center gap-1">
        <CheckCheck size={13} className="text-warn" />
        <span className="font-semibold text-warn">Observado</span>
      </span>
    )
  }
  if (chamado.lido_por_mercurio) {
    return (
      <span className="flex items-center gap-1">
        <CheckCircle2 size={12} className="text-accent" />
        <span>Lido</span>
      </span>
    )
  }
  return (
    <span className="flex items-center gap-1">
      <Clock size={12} className="text-warn" />
      <span className="text-warn">Pendente</span>
    </span>
  )
}

function ChamadoAcoes({
  chamado,
  destacarFoto,
  onMandarParaMesa,
  onAbrirFoto,
  onIniciarEdicao,
  onToggleResolvido,
  onRemover,
  resolvendoPending,
  removendoPending,
}: {
  chamado: MensagemPonte
  destacarFoto: boolean
  onMandarParaMesa: () => void
  onAbrirFoto: () => void
  onIniciarEdicao: () => void
  onToggleResolvido: () => void
  onRemover: () => void
  resolvendoPending: boolean
  removendoPending: boolean
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={onMandarParaMesa}
        className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-panel px-2 py-0.5 text-[10.5px] text-muted hover:border-accent hover:text-txt"
        title="Enviar este assunto para debater na Mesa"
      >
        <MessageSquarePlus size={11} />
        <span>Mesa</span>
      </button>
      <button
        type="button"
        onClick={() => onAbrirFoto()}
        className={`inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[10.5px] ${
          destacarFoto
            ? 'border-accent/40 bg-accent/10 text-accent hover:bg-accent/20'
            : 'border-line bg-panel text-muted hover:border-accent hover:text-txt'
        }`}
        title="Abrir modal para ampliar, trocar ou remover foto"
      >
        <ImageIcon size={11} />
        <span>Foto</span>
      </button>
      <button
        type="button"
        onClick={onIniciarEdicao}
        className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-panel px-2 py-0.5 text-[10.5px] text-muted hover:border-accent hover:text-txt"
        title="Editar chamado"
      >
        <Pencil size={11} />
        <span>Editar</span>
      </button>
      <button
        type="button"
        disabled={resolvendoPending}
        onClick={onToggleResolvido}
        className={`rounded-[6px] border px-2 py-0.5 text-[10.5px] font-medium transition ${
          chamado.resolvido
            ? 'border-line bg-panel text-muted hover:border-accent hover:text-txt'
            : 'border-ok/40 bg-ok/15 text-ok hover:bg-ok/25'
        }`}
        title={
          chamado.resolvido
            ? 'Solução desativada/resolvida — clique para reativar chamado'
            : 'Chamado ativo — clique para marcar solução / desativar alerta'
        }
      >
        {chamado.resolvido ? 'Solucionado · Reativar' : 'Ativo · Desativar'}
      </button>
      <button
        type="button"
        disabled={removendoPending}
        onClick={onRemover}
        className="rounded-[6px] border border-line bg-panel px-1.5 py-0.5 text-muted hover:border-err hover:text-err"
        title="Remover chamado"
      >
        <Trash2 size={11} />
      </button>
    </div>
  )
}

function ChamadoEditorInline({ editor }: { editor: EdicaoChamadoForm }) {
  return (
    <div className="mt-2 flex flex-col gap-2 rounded-[8px] border border-accent/40 bg-panel p-2.5 text-[12px]">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <select
          value={editor.prioridade}
          onChange={(e) => editor.setPrioridade(e.target.value as PrioridadeChamado)}
          className="rounded-[6px] border border-line bg-panel2 px-2 py-1 text-txt"
        >
          <option value="normal">Prioridade: Normal</option>
          <option value="alta">Prioridade: Alta</option>
          <option value="urgente">Prioridade: URGENTE</option>
          <option value="baixa">Prioridade: Baixa</option>
        </select>
        <select
          value={editor.categoria}
          onChange={(e) => editor.setCategoria(e.target.value as CategoriaChamado)}
          className="rounded-[6px] border border-line bg-panel2 px-2 py-1 text-txt"
        >
          <option value="campanha">Categoria: Campanha</option>
          <option value="post">Categoria: Post</option>
          <option value="promocao">Categoria: Promoção</option>
          <option value="aprovacao">Categoria: Aprovação</option>
          <option value="lead_quente">Categoria: Lead Quente</option>
          <option value="incidente">Categoria: Incidente</option>
          <option value="sistema">Categoria: Sistema</option>
          <option value="geral">Categoria: Geral</option>
        </select>
      </div>
      <input
        type="text"
        value={editor.assunto}
        onChange={(e) => editor.setAssunto(e.target.value)}
        placeholder="Assunto"
        className="rounded-[6px] border border-line bg-panel2 px-2 py-1 text-txt"
      />
      <input
        type="text"
        value={editor.acao}
        onChange={(e) => editor.setAcao(e.target.value)}
        placeholder="Ação requerida"
        className="rounded-[6px] border border-line bg-panel2 px-2 py-1 text-txt"
      />
      <input
        type="text"
        value={editor.foto}
        onChange={(e) => editor.setFoto(e.target.value)}
        placeholder="URL ou caminho da foto (opcional — ou clique em Foto)"
        className="rounded-[6px] border border-line bg-panel2 px-2 py-1 text-txt"
      />
      <textarea
        rows={3}
        value={editor.mensagem}
        onChange={(e) => editor.setMensagem(e.target.value)}
        className="rounded-[6px] border border-line bg-panel2 px-2 py-1 text-txt"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={editor.onCancelar}
          className="rounded-[6px] border border-line px-2.5 py-1 text-[11px] text-muted"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={editor.salvando}
          onClick={editor.onSalvar}
          className="rounded-[6px] bg-accent px-3 py-1 text-[11px] font-semibold text-black"
        >
          Salvar edição
        </button>
      </div>
    </div>
  )
}

function estiloBordaChamado(m: MensagemPonte, ehVitrine: boolean): string {
  const prio = m.prioridade ?? 'normal'
  if (!m.resolvido && prio === 'urgente') return 'border-err/70 bg-err/10'
  if (!m.resolvido && prio === 'alta') return 'border-warn/60 bg-warn/10'
  if (ehVitrine) {
    return m.de === 'Mercurio'
      ? 'border-accent/45 bg-gradient-to-br from-panel2 via-panel2 to-accent/5'
      : 'border-accent/30 bg-gradient-to-br from-panel2 via-panel2 to-panel'
  }
  return m.de === 'Mercurio'
    ? 'border-line bg-panel2/80'
    : 'border-line/80 bg-panel2/45'
}

export function ChamadoFeedCard(props: ChamadoCardProps) {
  const { chamado: m, formatarHora } = props
  const prio = m.prioridade ?? 'normal'
  const urgenteAtivo = !m.resolvido && prio === 'urgente'
  const deMercurio = m.de === 'Mercurio'
  const cat = m.categoria ?? 'post'
  const galeria = Array.from(
    new Set([m.foto, ...(m.fotos ?? [])].filter(Boolean) as string[]),
  )
  const mostraSlotFoto =
    galeria.length > 0 || cat === 'post' || cat === 'promocao' || cat === 'campanha'
  const formato =
    m.tipo_midia || (m.assunto.toLowerCase().includes('story') ? 'story' : 'feed')

  return (
    <article
      className={`rounded-[14px] border p-3.5 shadow-sm transition ${estiloBordaChamado(m, true)} ${
        m.resolvido ? 'opacity-65' : ''
      }`}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
            <Sparkles size={10} />
            {rotuloCategoria(cat)}
          </span>
          {m.tipo_midia && (
            <span className="rounded-full border border-accent2/40 bg-accent2/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent2">
              {m.tipo_midia}
            </span>
          )}
          {prio !== 'normal' && (
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                prio === 'urgente'
                  ? 'bg-err text-white'
                  : prio === 'alta'
                    ? 'bg-warn text-black'
                    : 'bg-panel text-muted'
              }`}
            >
              {prio}
            </span>
          )}
          {m.cliente_id && (
            <span className="rounded-full border border-line bg-panel px-2 py-0.5 text-[10px] text-txt">
              Cliente #{m.cliente_id}
              {m.cliente_nome ? `: ${m.cliente_nome}` : ''}
            </span>
          )}
          <span
            className={`rounded px-1.5 py-0.5 text-[10.5px] font-medium ${
              deMercurio ? 'bg-accent/15 text-accent' : 'bg-panel text-muted'
            }`}
          >
            {m.de} → {m.para}
          </span>
        </div>

        <div className="flex items-center gap-2 text-muted">
          <ChamadoStatusLeitura chamado={m} observado={props.observadoPorMercurio} />
          <span className="tabular-nums text-[10.5px]">{formatarHora(m.quando)}</span>
          <button
            type="button"
            onClick={props.onToggleExpandir}
            aria-expanded={props.expandido}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-line bg-panel px-2.5 py-1 text-[10.5px] font-medium text-accent transition hover:border-accent"
          >
            <span>{props.expandido ? 'Recolher' : 'Expandir'}</span>
            {props.expandido ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        </div>
      </div>

      {props.editando ? (
        <ChamadoEditorInline editor={props.editor} />
      ) : (
        <div
          className={`flex gap-3 sm:gap-4 ${
            galeria.length > 1 ? 'flex-col sm:flex-row sm:items-start' : 'flex-row items-start'
          }`}
        >
          {mostraSlotFoto && (
            <ChamadoColunaFoto
              foto={m.foto}
              fotos={m.fotos}
              formato={formato}
              assunto={m.assunto}
              mostrarVazio
              onAbrirFoto={props.onAbrirFoto}
            />
          )}

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <h4
              onClick={props.onToggleExpandir}
              className="cursor-pointer text-[14px] font-semibold leading-snug text-txt hover:text-accent"
            >
              {m.assunto}
            </h4>

            <p
              className={`whitespace-pre-wrap text-[12.5px] leading-relaxed text-txt/90 ${
                props.expandido ? '' : 'line-clamp-2'
              }`}
            >
              {m.mensagem}
            </p>

            {props.expandido ? (
              <>
                {m.acao_requerida && (
                  <div className="rounded-[8px] border border-line border-l-2 border-l-accent bg-panel/80 px-3 py-2 text-[11.5px]">
                    <b className={urgenteAtivo ? 'text-err' : 'text-accent'}>Próximo passo:</b>{' '}
                    <span className="text-txt">{m.acao_requerida}</span>
                    {m.prazo_em && (
                      <span className="ml-2 text-muted">· Prazo: {formatarHora(m.prazo_em)}</span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/50 pt-2">
                  <button
                    type="button"
                    onClick={props.onToggleExpandir}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-accent"
                  >
                    <ChevronUp size={12} />
                    <span>Recolher detalhes</span>
                  </button>
                  <ChamadoAcoes
                    chamado={m}
                    destacarFoto={Boolean(m.foto || cat === 'post' || cat === 'promocao')}
                    onMandarParaMesa={props.onMandarParaMesa}
                    onAbrirFoto={props.onAbrirFoto}
                    onIniciarEdicao={props.onIniciarEdicao}
                    onToggleResolvido={props.onToggleResolvido}
                    onRemover={props.onRemover}
                    resolvendoPending={props.resolvendoPending}
                    removendoPending={props.removendoPending}
                  />
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                {m.acao_requerida ? (
                  <span className="truncate text-[11px] text-muted">
                    <b className={urgenteAtivo ? 'text-err' : 'text-accent'}>Ação:</b>{' '}
                    {m.acao_requerida}
                  </span>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={props.onToggleExpandir}
                    className="inline-flex items-center gap-1 rounded-[6px] border border-accent/35 bg-accent/10 px-2 py-0.5 text-[10.5px] font-medium text-accent hover:bg-accent/20"
                  >
                    <span>Expandir card</span>
                    <ChevronDown size={11} />
                  </button>
                  <button
                    type="button"
                    disabled={props.resolvendoPending}
                    onClick={props.onToggleResolvido}
                    className={`rounded-[6px] border px-2 py-0.5 text-[10.5px] font-medium transition ${
                      m.resolvido
                        ? 'border-line bg-panel text-muted hover:border-accent hover:text-txt'
                        : 'border-ok/40 bg-ok/15 text-ok hover:bg-ok/25'
                    }`}
                  >
                    {m.resolvido ? 'Solucionado' : 'Ativo · Desativar'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  )
}

export function ChamadoTecnicoCard(props: ChamadoCardProps) {
  const { chamado: m, formatarHora } = props
  const prio = m.prioridade ?? 'normal'
  const urgenteAtivo = !m.resolvido && prio === 'urgente'
  const deMercurio = m.de === 'Mercurio'

  return (
    <div
      className={`rounded-[9px] border px-3 py-2.5 ${estiloBordaChamado(m, false)} ${
        m.resolvido ? 'opacity-65' : ''
      }`}
    >
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {prio !== 'normal' && (
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                prio === 'urgente'
                  ? 'bg-err text-white'
                  : prio === 'alta'
                    ? 'bg-warn text-black'
                    : 'bg-panel text-muted'
              }`}
            >
              {prio}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded border border-line bg-panel px-1.5 py-0.5 font-mono text-[10px] text-muted">
            <Terminal size={10} />
            {m.categoria ?? 'geral'}
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${
              deMercurio ? 'bg-accent/20 text-accent' : 'bg-panel text-txt'
            }`}
          >
            {m.de} → {m.para}
          </span>
          <span className="truncate font-semibold text-txt">{m.assunto}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-muted">
          <ChamadoStatusLeitura chamado={m} observado={props.observadoPorMercurio} />
          <span className="font-mono text-[10.5px] tabular-nums">{formatarHora(m.quando)}</span>
          <ChamadoAcoes
            chamado={m}
            destacarFoto={Boolean(m.foto)}
            onMandarParaMesa={props.onMandarParaMesa}
            onAbrirFoto={props.onAbrirFoto}
            onIniciarEdicao={props.onIniciarEdicao}
            onToggleResolvido={props.onToggleResolvido}
            onRemover={props.onRemover}
            resolvendoPending={props.resolvendoPending}
            removendoPending={props.removendoPending}
          />
        </div>
      </div>

      {props.editando ? (
        <ChamadoEditorInline editor={props.editor} />
      ) : (
        <div className="flex items-start gap-2.5">
          {m.foto && (
            <ChamadoFotoThumb
              foto={m.foto}
              assunto={m.assunto}
              somenteThumb
              tamanho="compacto"
              onClick={() => props.onAbrirFoto(m.foto)}
            />
          )}
          <div className="min-w-0 flex-1">
            {m.acao_requerida && (
              <div className="mb-1 rounded-[6px] border border-line bg-panel px-2.5 py-1 text-[11px]">
                <b className={urgenteAtivo ? 'text-err' : 'text-warn'}>Ação requerida:</b>{' '}
                <span className="text-txt">{m.acao_requerida}</span>
                {m.prazo_em && (
                  <span className="ml-2 text-muted">· Prazo: {formatarHora(m.prazo_em)}</span>
                )}
              </div>
            )}
            <p
              className={`whitespace-pre-wrap text-[12px] leading-snug text-txt/90 ${
                props.expandido ? '' : 'line-clamp-2'
              }`}
            >
              {m.mensagem}
            </p>
            {m.mensagem.length > 160 && (
              <button
                type="button"
                onClick={props.onToggleExpandir}
                className="mt-1 text-[11px] font-medium text-accent hover:underline"
              >
                {props.expandido ? 'Recolher' : 'Ler detalhes técnicos'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
