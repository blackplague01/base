import { useState, type ReactNode } from 'react'
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  MessageSquarePlus,
  Pencil,
  Save,
  Send,
  SlidersHorizontal,
} from 'lucide-react'
import type {
  CategoriaChamado,
  EntregasManifesto,
  MesaDebateDados,
  PautaAgendaDados,
  PrioridadeChamado,
} from './ponteMercurio'

export type TipoEntradaMesa =
  | 'ideia'
  | 'prompt'
  | 'projeto'
  | 'publicacao'
  | 'questao'
  | 'chamado'

const METAS_TIPO: Record<
  TipoEntradaMesa,
  {
    rotulo: string
    categoriaPadrao: CategoriaChamado
    prioridadePadrao: PrioridadeChamado
    gravarMesaPadrao: boolean
    notificarChamadoPadrao: boolean
    placeholder: string
  }
> = {
  ideia: {
    rotulo: 'Ideia / Debate',
    categoriaPadrao: 'campanha',
    prioridadePadrao: 'normal',
    gravarMesaPadrao: true,
    notificarChamadoPadrao: true,
    placeholder: 'Lance uma ideia ou tema para Marcus, Raven e Mercúrio debaterem...',
  },
  prompt: {
    rotulo: 'Prompt p/ os 3',
    categoriaPadrao: 'geral',
    prioridadePadrao: 'normal',
    gravarMesaPadrao: true,
    notificarChamadoPadrao: true,
    placeholder: 'Escreva um prompt ou instrução conjunta para Raven e Mercúrio...',
  },
  projeto: {
    rotulo: 'Aprovar Projeto',
    categoriaPadrao: 'aprovacao',
    prioridadePadrao: 'alta',
    gravarMesaPadrao: true,
    notificarChamadoPadrao: true,
    placeholder: 'Aprove um projeto/entrega (ou peça ajustes antes de publicar no site/Git)...',
  },
  publicacao: {
    rotulo: 'Aprovar Publicação',
    categoriaPadrao: 'aprovacao',
    prioridadePadrao: 'alta',
    gravarMesaPadrao: true,
    notificarChamadoPadrao: true,
    placeholder: 'Aprove pauta, story, post ou lote de follow-up da semana...',
  },
  questao: {
    rotulo: 'Questionamento',
    categoriaPadrao: 'geral',
    prioridadePadrao: 'normal',
    gravarMesaPadrao: true,
    notificarChamadoPadrao: true,
    placeholder: 'Questione números, gargalos ou hipóteses com a Raven e o Mercúrio...',
  },
  chamado: {
    rotulo: 'Chamado Direto',
    categoriaPadrao: 'sistema',
    prioridadePadrao: 'alta',
    gravarMesaPadrao: false,
    notificarChamadoPadrao: true,
    placeholder: 'Ordem operacional direta para o Mercúrio sem precisar alterar a Mesa...',
  },
}

interface MesaProps {
  mesa?: MesaDebateDados
  pauta?: PautaAgendaDados
  entregas?: EntregasManifesto
  textoMesa: string
  mesaEditada: boolean
  feedbackMesa: string
  feedbackChamado: string
  salvando: boolean
  enviandoChamado: boolean
  rascunhoPrompt: string
  aoMudarRascunhoPrompt: (valor: string) => void
  aoMudarTexto: (valor: string) => void
  aoDescartar: () => void
  aoSalvarMesa: (conteudo: string) => void
  aoPublicarDebate: (dados: {
    novoConteudoMesa: string | null
    assunto: string
    mensagem: string
    prioridade: PrioridadeChamado
    categoria: CategoriaChamado
    acao_requerida: string
    notificarChamado: boolean
  }) => void
}

function renderInlineMarkdown(texto: string): ReactNode[] {
  // negrito **texto**, itálico *texto*, código `texto`
  const partes: ReactNode[] = []
  const re = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`)/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(texto)) !== null) {
    if (m.index > last) partes.push(texto.slice(last, m.index))
    if (m[2]) partes.push(<strong key={k++} className="font-semibold text-txt">{m[2]}</strong>)
    else if (m[3]) partes.push(<em key={k++}>{m[3]}</em>)
    else if (m[4]) partes.push(<code key={k++} className="rounded bg-panel px-1 py-0.5 font-mono text-[11px] text-accent">{m[4]}</code>)
    last = m.index + m[0].length
  }
  if (last < texto.length) partes.push(texto.slice(last))
  return partes.length ? partes : [texto]
}

export function MarkdownLeve({ texto }: { texto: string }) {
  const linhas = texto.replace(/\r\n/g, '\n').split('\n')
  const blocos: ReactNode[] = []
  let lista: string[] = []
  let key = 0
  const flushLista = () => {
    if (!lista.length) return
    blocos.push(
      <ul key={key++} className="my-1 ml-4 list-disc space-y-0.5 text-[12.5px] text-muted">
        {lista.map((it, i) => <li key={i}>{renderInlineMarkdown(it)}</li>)}
      </ul>,
    )
    lista = []
  }
  for (const raw of linhas) {
    const l = raw.trimEnd()
    const t = l.trim()
    if (/^[-*]\s+/.test(t)) { lista.push(t.replace(/^[-*]\s+/, '')); continue }
    flushLista()
    if (!t) { blocos.push(<div key={key++} className="h-2" />); continue }
    if (/^###\s+/.test(t)) { blocos.push(<h4 key={key++} className="mt-3 mb-1 text-[12.5px] font-semibold text-txt">{renderInlineMarkdown(t.replace(/^###\s+/, ''))}</h4>); continue }
    if (/^##\s+/.test(t)) { blocos.push(<h3 key={key++} className="mt-3 mb-1 text-[13px] font-semibold text-txt">{renderInlineMarkdown(t.replace(/^##\s+/, ''))}</h3>); continue }
    if (/^#\s+/.test(t)) { blocos.push(<h2 key={key++} className="mt-2 mb-1 text-[14px] font-semibold text-accent">{renderInlineMarkdown(t.replace(/^#\s+/, ''))}</h2>); continue }
    if (/^---+$/.test(t)) { blocos.push(<hr key={key++} className="my-2 border-line/70" />); continue }
    blocos.push(<p key={key++} className="text-[12.5px] leading-relaxed text-muted">{renderInlineMarkdown(t)}</p>)
  }
  flushLista()
  return <div className="space-y-0.5">{blocos}</div>
}

export function MesaDebateCard({
  mesa,
  pauta,
  entregas,
  textoMesa,
  mesaEditada,
  feedbackMesa,
  feedbackChamado,
  salvando,
  enviandoChamado,
  rascunhoPrompt,
  aoMudarRascunhoPrompt,
  aoMudarTexto,
  aoDescartar,
  aoSalvarMesa,
  aoPublicarDebate,
}: MesaProps) {
  const [tipo, setTipo] = useState<TipoEntradaMesa>('ideia')
  const [gravarMesa, setGravarMesa] = useState(true)
  const [notificarChamado, setNotificarChamado] = useState(true)
  const [opcoesAbertas, setOpcoesAbertas] = useState(false)
  const [prioridade, setPrioridade] = useState<PrioridadeChamado>('normal')
  const [categoria, setCategoria] = useState<CategoriaChamado>('campanha')
  const [assuntoCustom, setAssuntoCustom] = useState('')
  const [acaoRequerida, setAcaoRequerida] = useState('')
  const [editorCompletoAberto, setEditorCompletoAberto] = useState(true)
  const [modoMesa, setModoMesa] = useState<'ler' | 'editar'>('ler')
  const [historicoAberto, setHistoricoAberto] = useState(false)
  const [filtroDono, setFiltroDono] = useState<'Todos' | 'Raven' | 'Mercurio' | 'Marcus'>('Todos')

  const trocarTipo = (novo: TipoEntradaMesa) => {
    const meta = METAS_TIPO[novo]
    setTipo(novo)
    setCategoria(meta.categoriaPadrao)
    setPrioridade(meta.prioridadePadrao)
    setGravarMesa(meta.gravarMesaPadrao)
    setNotificarChamado(meta.notificarChamadoPadrao)
  }

  const publicarPrompt = (ev: React.FormEvent) => {
    ev.preventDefault()
    const limpo = rascunhoPrompt.trim()
    if (!limpo || (!gravarMesa && !notificarChamado)) return

    let novoConteudoMesa: string | null = null
    if (gravarMesa) {
      const agora = new Date().toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
      const cabecalho = `### [${agora}] Marcus · ${METAS_TIPO[tipo].rotulo}\n${limpo}\n`
      const baseAtual = textoMesa.trim()
      novoConteudoMesa = baseAtual
        ? `${baseAtual}\n\n---\n\n${cabecalho}`
        : `# Mesa do Debate — Marcus, Raven & Mercúrio\n\n${cabecalho}`
    }

    const assunto =
      assuntoCustom.trim() ||
      `${METAS_TIPO[tipo].rotulo}: ${limpo.replace(/\s+/g, ' ').slice(0, 72)}`

    aoPublicarDebate({
      novoConteudoMesa,
      assunto,
      mensagem: limpo,
      prioridade,
      categoria,
      acao_requerida: acaoRequerida.trim(),
      notificarChamado,
    })
    setAssuntoCustom('')
    setAcaoRequerida('')
  }

  const aprovarRapido = (tituloItem: string, detalhe: string) => {
    const pre =
      tipo === 'publicacao'
        ? `APROVADO PARA PUBLICAÇÃO: ${tituloItem} (${detalhe}). Pode avançar conforme combinado.`
        : `PROJETO APROVADO: ${tituloItem} (${detalhe}). Autorizado para próxima etapa.`
    aoMudarRascunhoPrompt(pre)
  }

  // Filtro por dono (13/12): blocos por titulo de secao; o autor vem do titulo
  // (## Atualizado ... pelo Mercurio / ### [data] Autor · Tipo). Sem dono so em Todos.
  const blocosMesa = (() => {
    const linhas = textoMesa.replace(/\r\n/g, '\n').split('\n')
    const blocos: Array<{ autor: string | null; texto: string }> = []
    let atual: string[] = []
    let autorAtual: string | null = null
    const donoDe = (linha: string): string | null => {
      const m = linha.match(/(Raven|Mercurio|Mercúrio|Marcus)/i)
      if (!m) return null
      const nome = m[1]
      return nome.toLowerCase().replace('ú', 'u').startsWith('mercur')
        ? 'Mercurio'
        : nome.charAt(0).toUpperCase() + nome.slice(1).toLowerCase()
    }
    const fecha = () => {
      if (atual.length) blocos.push({ autor: autorAtual, texto: atual.join('\n') })
    }
    for (const l of linhas) {
      if (/^#{2,3}\s+/.test(l.trim())) {
        fecha()
        atual = [l]
        autorAtual = donoDe(l)
      } else {
        atual.push(l)
      }
    }
    fecha()
    return blocos
  })()
  const contagemDonos = (dono: string) => blocosMesa.filter((b) => b.autor === dono).length
  const textoFiltrado =
    filtroDono === 'Todos'
      ? textoMesa
      : blocosMesa
          .filter((b) => b.autor === filtroDono)
          .map((b) => b.texto)
          .join('\n')

  return (
    <section
      id="mesa-debate-painel"
      className="rounded-[12px] border border-line bg-panel p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex flex-wrap items-center gap-1.5 font-semibold">
            <BookOpen size={15} className="text-accent" />
            <span>Mesa do Debate · Índice Vivo (Marcus · Raven · Mercúrio)</span>
            <span className="rounded-full border border-accent/35 bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">
              Histórico preservado{mesa?.historico_total ? ` (${mesa.historico_total})` : ''}
            </span>
          </h2>
          <p className="text-[11px] text-muted">
            Console único com histórico acumulativo sem sobrescrita destrutiva — lance ideias, aprove publicações e envie chamados.
          </p>
        </div>
        <span className="rounded-full bg-panel2 px-2 py-0.5 text-[10.5px] text-muted">
          {mesa?.drive_sincronizado ? 'Drive sincronizado' : 'Somente local'}
        </span>
      </div>

      <form
        onSubmit={publicarPrompt}
        className="mb-3 rounded-[10px] border border-accent/35 bg-panel2/60 p-3"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1">
            {(Object.keys(METAS_TIPO) as TipoEntradaMesa[]).map((chave) => (
              <button
                key={chave}
                type="button"
                onClick={() => trocarTipo(chave)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                  tipo === chave
                    ? 'border-accent bg-accent/15 font-semibold text-accent'
                    : 'border-line text-muted hover:text-txt'
                }`}
              >
                {METAS_TIPO[chave].rotulo}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOpcoesAbertas((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-[7px] border px-2 py-1 text-[11px] transition ${
              opcoesAbertas
                ? 'border-accent bg-accent/15 text-accent'
                : 'border-line text-muted hover:text-txt'
            }`}
          >
            <SlidersHorizontal size={12} />
            <span>Opções do chamado</span>
          </button>
        </div>

        {/* Atalhos de aprovação rápida para Projetos & Publicações */}
        {(tipo === 'projeto' || tipo === 'publicacao') && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5 rounded-[8px] border border-line/70 bg-panel px-2.5 py-2 text-[11px]">
            <span className="font-medium text-accent">Aprovação rápida:</span>
            {tipo === 'projeto' &&
              (entregas?.entregas ?? []).slice(0, 4).map((ent) => (
                <button
                  key={ent.nome}
                  type="button"
                  onClick={() =>
                    aprovarRapido(ent.nome, `${Math.round(ent.tamanho_bytes / 1024)} KB`)
                  }
                  className="inline-flex items-center gap-1 rounded border border-ok/35 bg-ok/10 px-2 py-0.5 text-ok hover:bg-ok/20"
                >
                  <CheckCircle2 size={11} />
                  <span>{ent.nome}</span>
                </button>
              ))}
            {tipo === 'projeto' && (
              <button
                type="button"
                onClick={() =>
                  aprovarRapido('Site-Autoral (#projetos + O Pacto)', 'deploy local aprovado')
                }
                className="inline-flex items-center gap-1 rounded border border-ok/35 bg-ok/10 px-2 py-0.5 text-ok hover:bg-ok/20"
              >
                <CheckCircle2 size={11} />
                <span>Site-Autoral local</span>
              </button>
            )}
            {tipo === 'publicacao' && pauta && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    aprovarRapido(
                      'Follow-up dos 40 DMs (Ato 1 & Ato 2)',
                      `${pauta.funil.aguardando_ato1} Ato 1 + ${pauta.funil.mostrei_ato2} Ato 2`,
                    )
                  }
                  className="inline-flex items-center gap-1 rounded border border-ok/35 bg-ok/10 px-2 py-0.5 text-ok hover:bg-ok/20"
                >
                  <CheckCircle2 size={11} />
                  <span>Follow-up semana</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    aprovarRapido('Story 3 frames · Projetos Exclusivos', 'Condição Especial de Fim de Ano')
                  }
                  className="inline-flex items-center gap-1 rounded border border-ok/35 bg-ok/10 px-2 py-0.5 text-ok hover:bg-ok/20"
                >
                  <CheckCircle2 size={11} />
                  <span>Story 3 frames</span>
                </button>
              </>
            )}
          </div>
        )}

        {opcoesAbertas && (
          <div className="mb-2 grid grid-cols-1 gap-2 rounded-[8px] border border-line bg-panel p-2.5 sm:grid-cols-2">
            <select
              value={prioridade}
              onChange={(e) => setPrioridade(e.target.value as PrioridadeChamado)}
              className="rounded-[7px] border border-line bg-panel2 px-2.5 py-1.5 text-[12px] text-txt outline-none focus:border-accent"
              aria-label="Prioridade"
            >
              <option value="normal">Prioridade: Normal</option>
              <option value="alta">Prioridade: Alta</option>
              <option value="urgente">Prioridade: URGENTE</option>
              <option value="baixa">Prioridade: Baixa</option>
            </select>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as CategoriaChamado)}
              className="rounded-[7px] border border-line bg-panel2 px-2.5 py-1.5 text-[12px] text-txt outline-none focus:border-accent"
              aria-label="Categoria"
            >
              <option value="campanha">Categoria: Campanha</option>
              <option value="post">Categoria: Post (com foto)</option>
              <option value="promocao">Categoria: Promoção / Condição</option>
              <option value="aprovacao">Categoria: Aprovação</option>
              <option value="lead_quente">Categoria: Lead Quente</option>
              <option value="geral">Categoria: Geral</option>
              <option value="sistema">Categoria: Sistema</option>
              <option value="incidente">Categoria: Incidente</option>
            </select>
            <input
              type="text"
              value={assuntoCustom}
              onChange={(e) => setAssuntoCustom(e.target.value)}
              placeholder="Assunto do chamado (opcional — gera automático se vazio)"
              className="rounded-[7px] border border-line bg-panel2 px-2.5 py-1.5 text-[12px] text-txt outline-none focus:border-accent"
            />
            <input
              type="text"
              value={acaoRequerida}
              onChange={(e) => setAcaoRequerida(e.target.value)}
              placeholder="Ação requerida (próximo passo esperado)..."
              className="rounded-[7px] border border-line bg-panel2 px-2.5 py-1.5 text-[12px] text-txt outline-none focus:border-accent"
            />
          </div>
        )}

        <textarea
          rows={3}
          value={rascunhoPrompt}
          onChange={(e) => aoMudarRascunhoPrompt(e.target.value)}
          placeholder={METAS_TIPO[tipo].placeholder}
          className="w-full rounded-[8px] border border-line bg-panel px-3 py-2 text-[12.5px] text-txt outline-none focus:border-accent"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={gravarMesa}
                onChange={(e) => setGravarMesa(e.target.checked)}
              />
              <span>Salvar na Mesa (Drive)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={notificarChamado}
                onChange={(e) => setNotificarChamado(e.target.checked)}
              />
              <span>Abrir chamado para o Mercúrio</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={
              !rascunhoPrompt.trim() ||
              (!gravarMesa && !notificarChamado) ||
              salvando ||
              enviandoChamado
            }
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-accent px-3.5 py-1.5 text-[12px] font-semibold text-black disabled:opacity-40"
          >
            {notificarChamado ? <Send size={13} /> : <MessageSquarePlus size={13} />}
            <span>
              {salvando || enviandoChamado
                ? 'Enviando…'
                : gravarMesa && notificarChamado
                  ? 'Lançar na Mesa + Chamado'
                  : gravarMesa
                    ? 'Salvar na Mesa'
                    : 'Enviar Chamado'}
            </span>
          </button>
        </div>

        {(feedbackChamado || feedbackMesa) && (
          <p className="mt-1.5 text-[11px] text-ok">
            {feedbackChamado || feedbackMesa}
          </p>
        )}
      </form>

      {/* Documento completo da Mesa: Ler (Markdown) / Editar */}
      <div className="border-t border-line/70 pt-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setEditorCompletoAberto((v) => !v)}
            className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted hover:text-txt"
          >
            {editorCompletoAberto ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            <span>Documento completo da Mesa (MESA_DO_DEBATE.md)</span>
            {mesaEditada && <span className="ml-1 rounded-full bg-warn/15 px-1.5 py-0.5 text-[10px] text-warn">não salvo</span>}
          </button>

          {editorCompletoAberto && (
            <div className="inline-flex rounded-[7px] border border-line bg-panel2 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setModoMesa('ler')}
                className={`inline-flex items-center gap-1 rounded-[5px] px-2 py-1 ${modoMesa === 'ler' ? 'bg-accent/15 font-semibold text-accent' : 'text-muted hover:text-txt'}`}
              >
                <Eye size={12} /> Ler
              </button>
              <button
                type="button"
                onClick={() => setModoMesa('editar')}
                className={`inline-flex items-center gap-1 rounded-[5px] px-2 py-1 ${modoMesa === 'editar' ? 'bg-accent/15 font-semibold text-accent' : 'text-muted hover:text-txt'}`}
              >
                <Pencil size={12} /> Editar
              </button>
            </div>
          )}
        </div>

        {editorCompletoAberto && (
          <div className="mt-2">
            <div className="mb-2 flex flex-wrap items-center gap-1">
              <span className="mr-1 text-[11px] text-muted">De quem:</span>
              {(['Todos', 'Raven', 'Mercurio', 'Marcus'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setFiltroDono(d)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                    filtroDono === d
                      ? 'border-accent bg-accent/15 font-semibold text-accent'
                      : 'border-line text-muted hover:text-txt'
                  }`}
                >
                  {d === 'Mercurio' ? 'Mercúrio' : d}
                  {d !== 'Todos' ? ` (${contagemDonos(d)})` : ` (${blocosMesa.length})`}
                </button>
              ))}
              {filtroDono !== 'Todos' && (
                <span className="ml-1 text-[10px] text-muted">sem dono só em Todos</span>
              )}
            </div>
            {(mesa?.historico?.length ?? 0) > 0 && (
              <div className="mb-2 rounded-[8px] border border-line/70 bg-panel2/60 px-3 py-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setHistoricoAberto((v) => !v)}
                  className="flex items-center gap-1.5 font-medium text-muted hover:text-txt"
                >
                  {historicoAberto ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  <span>
                    Histórico preservado ({mesa?.historico_total ?? mesa?.historico?.length ?? 0} snapshots em historico_mesa/)
                  </span>
                </button>
                {historicoAberto && (
                  <ul className="mt-1.5 max-h-[150px] space-y-1 overflow-y-auto border-t border-line/60 pt-1.5 text-[10.5px] text-muted">
                    {mesa?.historico?.map((h) => (
                      <li key={h.arquivo} className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-txt">{h.arquivo}</span>
                        <span className="shrink-0 truncate max-w-[240px]">{h.resumo}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {modoMesa === 'ler' ? (
              <div className="max-h-[420px] overflow-y-auto rounded-[8px] border border-line bg-panel2 px-4 py-3">
                {textoFiltrado.trim() ? (
                  <MarkdownLeve texto={textoFiltrado} />
                ) : (
                  <p className="text-[12px] text-muted">
                    {filtroDono === 'Todos'
                      ? 'Mesa vazia. Mude para «Editar» para escrever.'
                      : `Nada de ${filtroDono} na mesa agora.`}
                  </p>
                )}
              </div>
            ) : (
              <textarea
                rows={18}
                value={textoMesa}
                onChange={(e) => aoMudarTexto(e.target.value)}
                placeholder="Diretrizes e decisões vivas do debate..."
                className="min-h-[320px] w-full rounded-[8px] border border-line bg-panel2 px-3 py-2 font-mono text-[12.5px] leading-relaxed text-txt outline-none focus:border-accent"
              />
            )}

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-muted">{feedbackMesa || (mesa?.drive_sincronizado ? 'Sincronizado com o Drive.' : 'Somente local (Drive não montado).')}</span>
              <div className="flex items-center gap-2">
                {mesaEditada && (
                  <button
                    type="button"
                    onClick={aoDescartar}
                    className="rounded-[8px] border border-line px-2.5 py-1.5 text-[12px] text-muted hover:text-txt"
                  >
                    Descartar
                  </button>
                )}
                <button
                  type="button"
                  disabled={!textoMesa.trim() || salvando}
                  onClick={() => aoSalvarMesa(textoMesa)}
                  className="flex items-center gap-1.5 rounded-[8px] border border-accent/50 bg-accent/15 px-3.5 py-1.5 text-[12px] font-semibold text-accent hover:bg-accent/25 disabled:opacity-40"
                >
                  <Save size={13} />
                  {salvando ? 'Salvando…' : 'Salvar & Sincronizar Drive'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
