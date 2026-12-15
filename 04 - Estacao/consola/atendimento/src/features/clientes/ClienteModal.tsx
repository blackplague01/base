import { useMemo, useState } from 'react'
import { AtSign, Check, Copy, FileText, GitMerge, MessageCircle, TriangleAlert, X } from 'lucide-react'
import type { AtoMensagem, Categoria, Cliente, GrupoEtapa, Situacao } from '../../types/api'
import { useClientes, useDesligarPublicacao, useEnviarMensagem, useLigarPublicacao, useMesclarClientes, usePublicacoesCliente, useSalvarCliente } from './useClientes'
import { Timeline } from './Timeline'
import { dinheiro, valorNumerico } from '../../lib/format'

type Rascunho = {
  nome: string
  categoria: string
  situacao: Situacao | ''
  instagram: string
  whats: string
  ultima_tatuagem: string
  ideia: string
  observacao: string
  valor_total: string
  valor_pago: string
  proxima_acao: string
  proxima_acao_em: string
  consentimento: boolean
  // Plano 0
  tema: string
  regiao_corpo: string
  tamanho_aproximado: string
  foto_regiao: string
  referencias: string
  serie: string
  origem: string
  data_origem: string
}

const vazio: Rascunho = {
  nome: '',
  categoria: 'novos_leads',
  situacao: 'nao_contatado',
  instagram: '',
  whats: '',
  ultima_tatuagem: '',
  ideia: '',
  observacao: '',
  valor_total: '',
  valor_pago: '',
  proxima_acao: '',
  proxima_acao_em: '',
  consentimento: false,
  tema: '',
  regiao_corpo: '',
  tamanho_aproximado: '',
  foto_regiao: '',
  referencias: '',
  serie: '',
  origem: '',
  data_origem: '',
}

const deCliente = (c: Cliente): Rascunho => ({
  nome: c.nome,
  categoria: c.categoria,
  situacao: c.situacao,
  instagram: c.instagram,
  whats: c.whats,
  ultima_tatuagem: c.ultima_tatuagem,
  ideia: c.ideia,
  observacao: c.observacao,
  valor_total: c.valor_total,
  valor_pago: c.valor_pago,
  proxima_acao: c.proxima_acao,
  proxima_acao_em: c.proxima_acao_em.slice(0, 10),
  consentimento: c.consentimento,
  tema: c.tema ?? '',
  regiao_corpo: c.regiao_corpo ?? '',
  tamanho_aproximado: c.tamanho_aproximado ?? '',
  foto_regiao: c.foto_regiao ?? '',
  referencias: c.referencias ?? '',
  serie: c.serie ?? '',
  origem: c.origem ?? '',
  data_origem: c.data_origem ?? '',
})

interface Props {
  cliente: Cliente | null
  categorias: Categoria[]
  etapas: GrupoEtapa[]
  onFechar: () => void
  onExcluir?: () => void
}

/**
 * Campo por etapa: a lista de 12 situacoes soltas nao diz nada sobre a
 * ordem. Agrupar no select ensina o encadeamento Combinado -> Pagou ->
 * Agendado -> Tatuei, que e o que o dono precisa ver.
 */
export function ClienteModal({ cliente, categorias, etapas, onFechar, onExcluir }: Props) {
  const [f, setF] = useState<Rascunho>(() => (cliente ? deCliente(cliente) : vazio))
  const [copiado, setCopiado] = useState(false)
  const [ato, setAto] = useState<AtoMensagem>(() =>
    cliente?.situacao === 'respondeu' || cliente?.situacao === 'mostrei'
      ? 'projetos'
      : 'reabordagem',
  )
  const [mensagemAto1, setMensagemAto1] = useState(cliente?.mensagem ?? '')
  const [mensagemAto2, setMensagemAto2] = useState(cliente?.mensagem_projetos ?? '')
  const [envio, setEnvio] = useState<{ ok: boolean; texto: string } | null>(null)
  const salvar = useSalvarCliente()
  const enviar = useEnviarMensagem()
  const mesclar = useMesclarClientes()
  const listaClientes = useClientes()
  const publicacoesLigadas = usePublicacoesCliente(cliente?.id ?? null)
  const ligarPublicacao = useLigarPublicacao()
  const desligarPublicacao = useDesligarPublicacao()
  const [pubIdTexto, setPubIdTexto] = useState('')
  const [pubPapel, setPubPapel] = useState('projeto')
  const [pubFeedback, setPubFeedback] = useState<{ ok: boolean; texto: string } | null>(null)
  const [buscaMesclar, setBuscaMesclar] = useState('')
  const [alvoMesclarId, setAlvoMesclarId] = useState<number | null>(null)
  const [abertoMesclar, setAbertoMesclar] = useState(false)

  const candidatosMesclar = useMemo(() => {
    if (!cliente?.id || !abertoMesclar) return []
    const q = buscaMesclar.trim().toLowerCase()
    return (listaClientes.data?.clientes ?? [])
      .filter((c) => c.id !== cliente.id)
      .filter((c) => {
        if (!q) return true
        return (
          c.nome.toLowerCase().includes(q) ||
          c.instagram.toLowerCase().includes(q) ||
          String(c.id) === q
        )
      })
      .slice(0, 10)
  }, [abertoMesclar, buscaMesclar, cliente?.id, listaClientes.data?.clientes])

  const ligarPublicacaoLigada = async () => {
    if (!cliente?.id) return
    const palacioId = Number(pubIdTexto.trim().replace(/^#/, ''))
    if (!Number.isInteger(palacioId) || palacioId <= 0) {
      setPubFeedback({ ok: false, texto: 'Escreve o #ID da publicação (ex.: 53).' })
      return
    }
    try {
      await ligarPublicacao.mutateAsync({
        cliente_id: cliente.id,
        palacio_id: palacioId,
        papel: pubPapel,
      })
      setPubIdTexto('')
      setPubFeedback({ ok: true, texto: `Publicação #${palacioId} ligada a este cliente.` })
    } catch (e) {
      setPubFeedback({
        ok: false,
        texto: (e as Error).message || 'Falhou ao ligar a publicação.',
      })
    }
  }

  const desligarPublicacaoLigada = async (palacioId: number, papel: string) => {
    if (!cliente?.id) return
    try {
      await desligarPublicacao.mutateAsync({
        cliente_id: cliente.id,
        palacio_id: palacioId,
        papel,
      })
      setPubFeedback({ ok: true, texto: `Ligação ao #${palacioId} (${papel}) removida.` })
    } catch (e) {
      setPubFeedback({
        ok: false,
        texto: (e as Error).message || 'Falhou ao desligar a publicação.',
      })
    }
  }

  const mensagem = ato === 'projetos' ? mensagemAto2 : mensagemAto1

  const set = <K extends keyof Rascunho>(k: K, v: Rascunho[K]) =>
    setF((a) => ({ ...a, [k]: v }))

  // Espelho do aviso do backend para aparecer em tempo real, antes de salvar.
  const totalNum = valorNumerico(f.valor_total)
  const pagoRaw = valorNumerico(f.valor_pago)
  const pagoNum = pagoRaw ?? 0
  const saldo = totalNum === null ? null : totalNum - pagoNum
  const aviso = preverAviso(f.situacao, totalNum, pagoRaw)

  const copiar = async () => {
    if (!mensagem) return
    await navigator.clipboard.writeText(mensagem)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 1600)
  }

  const enviarMensagem = (canal: 'whatsapp' | 'instagram') => {
    if (!cliente?.id) return
    // No Instagram nao existe pre-preenchimento via URL: copiar antes de abrir o perfil
    // permite colar direto com Ctrl+V no DM.
    if (canal === 'instagram' && mensagem) {
      navigator.clipboard.writeText(mensagem).catch(() => {})
    }
    // Abrir a janela AQUI (gesto do utilizador) evita o bloqueador de popups:
    // o fetch e' assincrono e o `window.open` dentro do callback seria tardio.
    const janela = window.open('', '_blank')
    setEnvio(null)
    enviar.mutate(
      { cliente_id: cliente.id, canal, ato },
      {
        onSuccess: (r) => {
          if (r.texto) {
            if (ato === 'projetos') setMensagemAto2(r.texto)
            else setMensagemAto1(r.texto)
          }
          const avisoAto =
            ato === 'projetos'
              ? 'Projetos registados (situação → Mostrei, retorno +2d).'
              : 'Mensagem registada.'
          setEnvio({
            ok: true,
            texto: r.url
              ? canal === 'instagram'
                ? `${avisoAto} Texto copiado — cole (Ctrl+V) no DM que abriu.`
                : `${avisoAto} A conversa abriu noutra aba.`
              : `${avisoAto} (sem contacto para abrir).`,
          })
          if (r.url && janela) janela.location.href = r.url
          else janela?.close()
        },
        onError: (e) => {
          janela?.close()
          setEnvio({ ok: false, texto: String(e) })
        },
      },
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div className="mt-8 w-full max-w-[880px] rounded-[12px] border border-line bg-panel">
        <header className="flex items-center gap-3 border-b border-line px-4 py-3">
          <h2 className="font-semibold">{cliente ? 'Editar ficha' : 'Nova ficha'}</h2>
          <button
            type="button"
            onClick={onFechar}
            className="ml-auto text-muted hover:text-txt"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </header>

        <div className="flex flex-col gap-4 p-4">
          <Secao titulo="Quem é">
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="Nome" obrigatorio>
                <input
                  value={f.nome}
                  onChange={(e) => set('nome', e.target.value)}
                  className="input"
                  autoFocus
                />
              </Campo>
              <Campo rotulo="Categoria">
                <select
                  value={f.categoria}
                  onChange={(e) => set('categoria', e.target.value)}
                  className="input"
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.rotulo}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Instagram">
                <input
                  value={f.instagram}
                  onChange={(e) => set('instagram', e.target.value)}
                  placeholder="@usuario"
                  className="input"
                />
              </Campo>
              <Campo rotulo="WhatsApp">
                <input
                  value={f.whats}
                  onChange={(e) => set('whats', e.target.value)}
                  placeholder="5511999999999"
                  className="input"
                />
              </Campo>
            </div>
          </Secao>

          <Secao titulo="Onde está na jornada">
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="Situação">
                <select
                  value={f.situacao}
                  onChange={(e) => set('situacao', e.target.value as Situacao | '')}
                  className="input"
                >
                  {etapas.map((et) => (
                    <optgroup key={et.id} label={et.rotulo}>
                      {et.situacoes.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.rotulo}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Última tattoo" dica="YYYY-MM-DD">
                <input
                  type="date"
                  value={f.ultima_tatuagem}
                  onChange={(e) => set('ultima_tatuagem', e.target.value)}
                  className="input"
                />
              </Campo>
              <Campo rotulo="Próxima ação">
                <select
                  value={f.proxima_acao}
                  onChange={(e) => set('proxima_acao', e.target.value)}
                  className="input"
                >
                  <option value="">—</option>
                  <option value="mensagem">mandar mensagem</option>
                  <option value="orcamento">enviar orçamento</option>
                  <option value="esboco">mandar esboço</option>
                  <option value="agendar">marcar data</option>
                  <option value="cobrar">cobrar saldo</option>
                </select>
              </Campo>
              <Campo rotulo="Falar em" dica="o que ordena a fila do Hoje">
                <input
                  type="date"
                  value={f.proxima_acao_em}
                  onChange={(e) => set('proxima_acao_em', e.target.value)}
                  className="input"
                />
              </Campo>
            </div>
            {f.situacao && (
              <p className="mt-1.5 text-[12px] text-muted">{curtaDe(etapas, f.situacao)}</p>
            )}
          </Secao>

          <Secao titulo="Dinheiro">
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="Valor total" dica="texto livre: R$ 1.200, 2x350, a combinar">
                <input
                  value={f.valor_total}
                  onChange={(e) => set('valor_total', e.target.value)}
                  className="input tabular-nums"
                />
              </Campo>
              <Campo rotulo="Já pago" dica="sinal combina em 50%">
                <input
                  value={f.valor_pago}
                  onChange={(e) => set('valor_pago', e.target.value)}
                  className="input tabular-nums"
                />
              </Campo>
            </div>

            {totalNum !== null && (
              <div className="mt-3">
                <div className="mb-1 flex items-baseline justify-between text-[12px]">
                  <span className="text-muted">{dinheiro(pagoNum)} pago</span>
                  <span className="tabular-nums">
                    {saldo && saldo > 0 ? (
                      <b className="text-warn">falta {dinheiro(saldo)}</b>
                    ) : (
                      <b className="text-ok">quitado</b>
                    )}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-panel2">
                  <div
                    className="h-full rounded-full bg-ok transition-all"
                    style={{
                      width: totalNum > 0 ? `${Math.min(100, (pagoNum / totalNum) * 100)}%` : '0%',
                    }}
                  />
                </div>
              </div>
            )}

            {aviso && (
              <p className="mt-2.5 flex items-start gap-1.5 text-[12px] text-warn">
                <TriangleAlert size={13} className="mt-0.5 shrink-0" />
                {aviso}
              </p>
            )}
          </Secao>

          <Secao titulo="Início / Ato 1 (captura)">
            <div className="grid grid-cols-2 gap-2">
              <Campo rotulo="Tema">
                <input value={f.tema} onChange={(e) => set('tema', e.target.value)} className="input" placeholder="ex.: floral, dark, escrita" />
              </Campo>
              <Campo rotulo="Região do corpo">
                <input value={f.regiao_corpo} onChange={(e) => set('regiao_corpo', e.target.value)} className="input" placeholder="ex.: antebraço" />
              </Campo>
              <Campo rotulo="Tamanho aprox.">
                <input value={f.tamanho_aproximado} onChange={(e) => set('tamanho_aproximado', e.target.value)} className="input" placeholder="ex.: 15 cm" />
              </Campo>
              <Campo rotulo="Série">
                <select value={f.serie} onChange={(e) => set('serie', e.target.value)} className="input">
                  <option value="">(sem série)</option>
                  <option value="principal">Principal (a partir de R$ 500)</option>
                  <option value="especial">Especial (R$ 700)</option>
                  <option value="flash">Flash (R$ 300)</option>
                  <option value="duplas_pequenos">Duplas & Pequenos (R$ 300)</option>
                </select>
              </Campo>
              <Campo rotulo="Origem">
                <input value={f.origem} onChange={(e) => set('origem', e.target.value)} className="input" placeholder="DM / WhatsApp / indicação / post" />
              </Campo>
              <Campo rotulo="Data de origem">
                <input type="date" value={f.data_origem} onChange={(e) => set('data_origem', e.target.value)} className="input" />
              </Campo>
            </div>
            <Campo rotulo="Foto da região (link/nota)">
              <input value={f.foto_regiao} onChange={(e) => set('foto_regiao', e.target.value)} className="input" placeholder="link ou referência da foto" />
            </Campo>
            <Campo rotulo="Referências">
              <input value={f.referencias} onChange={(e) => set('referencias', e.target.value)} className="input" placeholder="links / notas de referência" />
            </Campo>
            {!f.ideia.trim() && (
              <p className="mt-2 text-[11px] text-warn">Ficha incompleta: falta a ideia — entra no follow-up de completar, não no ranking de vendas.</p>
            )}
          </Secao>

          <Secao titulo="Conversa e tattoo">
            <Campo rotulo="Ideia da tattoo">
              <input
                value={f.ideia}
                onChange={(e) => set('ideia', e.target.value)}
                className="input"
              />
            </Campo>
            <Campo rotulo="Observação">
              <textarea
                value={f.observacao}
                onChange={(e) => set('observacao', e.target.value)}
                rows={2}
                className="input"
              />
            </Campo>

            <label className="mt-3 flex items-start gap-2 text-[12px]">
              <input
                type="checkbox"
                checked={f.consentimento}
                onChange={(e) => set('consentimento', e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Autorizado a usar imagem/foto deste cliente
                <span className="block text-[11px] text-muted">
                  Registo de autorização de imagem. Esta marcação fica como
                  prova de consentimento.
                </span>
              </span>
            </label>
          </Secao>

          {cliente?.id && (
            <Secao titulo="Histórico">
              <Timeline clienteId={cliente.id} />
            </Secao>
          )}

          {cliente?.id && (
            <Secao titulo="Publicações ligadas">
              {publicacoesLigadas.isLoading ? (
                <p className="text-[11.5px] text-muted">A carregar ligações…</p>
              ) : !publicacoesLigadas.data?.length ? (
                <p className="text-[11.5px] text-muted">Nenhuma publicação ligada ainda.</p>
              ) : (
                <div className="flex flex-col divide-y divide-line/60 text-[11.5px]">
                  {publicacoesLigadas.data.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 py-1.5">
                      <span className="min-w-0 flex-1">
                        <span className="font-mono text-muted">#{p.palacio_id}</span>{' '}
                        <span className="text-txt">{p.texto}</span>{' '}
                        <span className="text-muted">
                          {p.dia}
                          {p.hora ? ` ${p.hora}` : ''} · {p.papel}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          p.estado === 'publicada'
                            ? 'border-ok/40 bg-ok/15 text-ok'
                            : 'border-warn/40 bg-warn/10 text-warn'
                        }`}
                      >
                        {p.estado === 'publicada' ? 'Publicada' : 'Agendada'}
                      </span>
                      <button
                        type="button"
                        disabled={desligarPublicacao.isPending}
                        onClick={() => void desligarPublicacaoLigada(p.palacio_id, p.papel)}
                        className="shrink-0 rounded-[6px] border border-line px-2 py-0.5 text-[10px] text-muted hover:border-err hover:text-err disabled:opacity-50"
                      >
                        Desligar
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  value={pubIdTexto}
                  onChange={(e) => setPubIdTexto(e.target.value)}
                  placeholder="#ID (ex.: 53)"
                  inputMode="numeric"
                  className="input w-[110px]"
                />
                <select
                  value={pubPapel}
                  onChange={(e) => setPubPapel(e.target.value)}
                  className="input w-[130px]"
                >
                  <option value="projeto">Projeto</option>
                  <option value="mencionado">Mencionado</option>
                  <option value="inspiracao">Inspiração</option>
                </select>
                <button
                  type="button"
                  disabled={ligarPublicacao.isPending}
                  onClick={() => void ligarPublicacaoLigada()}
                  className="rounded-[8px] border border-line px-2.5 py-1.5 text-[12px] font-medium text-txt hover:border-accent disabled:opacity-50"
                >
                  Ligar publicação
                </button>
              </div>
              {pubFeedback && (
                <p
                  className={`mt-1.5 text-[11.5px] ${
                    pubFeedback.ok ? 'text-ok' : 'text-err'
                  }`}
                >
                  {pubFeedback.texto}
                </p>
              )}
            </Secao>
          )}

          {cliente?.id && (
            <Secao titulo="Mensagem (Ato 1 · Permissão / Ato 2 · Projetos PDF)">
              <div className="mb-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAto('reabordagem')
                    setEnvio(null)
                  }}
                  className={`rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                    ato === 'reabordagem'
                      ? 'border-accent bg-accent/15 text-txt'
                      : 'border-line text-muted hover:text-txt'
                  }`}
                >
                  Ato 1 · Permissão
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAto('projetos')
                    setEnvio(null)
                  }}
                  className={`flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                    ato === 'projetos'
                      ? 'border-accent bg-accent/15 text-txt'
                      : 'border-line text-muted hover:text-txt'
                  }`}
                >
                  <FileText size={13} />
                  Ato 2 · Enviar Projetos (Drive)
                </button>
              </div>
              {mensagem ? (
                <div className="flex items-start gap-2">
                  <pre className="min-w-0 flex-1 whitespace-pre-wrap rounded-[8px] border border-line bg-panel2 p-3 text-[12px]">
                    {mensagem}
                  </pre>
                  <button
                    type="button"
                    onClick={copiar}
                    className="shrink-0 rounded-[8px] border border-line px-2.5 py-2 text-muted hover:text-txt"
                    title="Copiar mensagem"
                    aria-label="Copiar mensagem"
                  >
                    {copiado ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              ) : (
                <p className="text-[12px] text-muted">
                  Sem mensagem composta para este cliente.
                </p>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={enviar.isPending || !cliente.whats}
                  onClick={() => enviarMensagem('whatsapp')}
                  className="flex items-center gap-1.5 rounded-[8px] bg-accent px-2.5 py-1.5 font-medium text-white disabled:opacity-50"
                  title={cliente.whats ? 'Abrir WhatsApp com a mensagem' : 'Cliente sem WhatsApp'}
                >
                  <MessageCircle size={14} />
                  {enviar.isPending
                    ? 'A abrir…'
                    : ato === 'projetos'
                      ? 'Enviar PDF no WhatsApp'
                      : 'Enviar no WhatsApp'}
                </button>
                <button
                  type="button"
                  disabled={enviar.isPending || !cliente.instagram}
                  onClick={() => enviarMensagem('instagram')}
                  className="flex items-center gap-1.5 rounded-[8px] border border-line px-2.5 py-1.5 text-muted hover:text-txt disabled:opacity-50"
                  title={
                    cliente.instagram
                      ? 'Copiar texto e abrir perfil do Instagram'
                      : 'Cliente sem Instagram'
                  }
                >
                  <AtSign size={14} />
                  {ato === 'projetos' ? 'Copiar + Abrir Instagram' : 'Instagram'}
                </button>
                {envio && (
                  <span className={`text-[12px] ${envio.ok ? 'text-ok' : 'text-err'}`}>
                    {envio.texto}
                  </span>
                )}
              </div>
            </Secao>
          )}

          {cliente?.id && (
            <Secao titulo="Mesclar duplicata">
              {!abertoMesclar ? (
                <button
                  type="button"
                  onClick={() => setAbertoMesclar(true)}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-line px-2.5 py-1.5 text-[12px] text-muted hover:border-accent hover:text-txt"
                >
                  <GitMerge size={13} />
                  <span>Unir esta ficha com outra</span>
                </button>
              ) : (
                <div className="flex flex-col gap-2 rounded-[10px] border border-line bg-panel2/50 p-3 text-[12px]">
                  <p className="text-[11px] text-muted">
                    Transfere @instagram, histórico e sessões para uma ficha única e remove a duplicata.
                  </p>
                  <input
                    type="search"
                    value={buscaMesclar}
                    onChange={(e) => setBuscaMesclar(e.target.value)}
                    placeholder="Buscar outra ficha por nome, @ig ou #ID..."
                    className="input"
                  />
                  <div className="flex max-h-[140px] flex-col gap-1 overflow-y-auto">
                    {candidatosMesclar.map((cand) => {
                      const sel = alvoMesclarId === cand.id
                      return (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => setAlvoMesclarId(cand.id)}
                          className={`flex items-center justify-between rounded-[7px] border px-2.5 py-1.5 text-left ${
                            sel
                              ? 'border-accent bg-accent/15 text-txt'
                              : 'border-line/70 bg-panel text-muted hover:text-txt'
                          }`}
                        >
                          <span className="truncar">
                            #{cand.id} {cand.nome}
                          </span>
                          <span className="shrink-0 text-[11px]">
                            {cand.instagram ? `@${cand.instagram}` : cand.situacao}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  {alvoMesclarId && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={mesclar.isPending}
                        onClick={() =>
                          mesclar.mutate(
                            { origem_id: alvoMesclarId, destino_id: cliente.id },
                            { onSuccess: () => onFechar() },
                          )
                        }
                        className="rounded-[7px] bg-accent px-2.5 py-1 text-[11px] font-semibold text-bg disabled:opacity-50"
                      >
                        Puxar #{alvoMesclarId} para dentro desta (#{cliente.id})
                      </button>
                      <button
                        type="button"
                        disabled={mesclar.isPending}
                        onClick={() =>
                          mesclar.mutate(
                            { origem_id: cliente.id, destino_id: alvoMesclarId },
                            { onSuccess: () => onFechar() },
                          )
                        }
                        className="rounded-[7px] border border-warn/50 bg-warn/15 px-2.5 py-1 text-[11px] font-medium text-warn disabled:opacity-50"
                      >
                        Mover esta (#{cliente.id}) para #{alvoMesclarId}
                      </button>
                    </div>
                  )}
                  {mesclar.error && (
                    <span className="text-[11px] text-err">{String(mesclar.error)}</span>
                  )}
                </div>
              )}
            </Secao>
          )}
        </div>

        <footer className="flex items-center gap-2 border-t border-line px-4 py-3">
          {onExcluir && (
            <button
              type="button"
              onClick={onExcluir}
              className="rounded-[8px] border border-line px-3 py-1.5 text-err hover:bg-err/10"
            >
              Excluir
            </button>
          )}
          <span className="ml-auto flex items-center gap-2">
            {salvar.error && <span className="text-[12px] text-err">{String(salvar.error)}</span>}
            <button
              type="button"
              onClick={onFechar}
              className="rounded-[8px] border border-line px-3 py-1.5 text-muted hover:text-txt"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!f.nome.trim() || salvar.isPending}
              onClick={() =>
                salvar.mutate(
                  { id: cliente?.id, dados: { ...f, nome: f.nome.trim() } },
                  { onSuccess: () => onFechar() },
                )
              }
              className="rounded-[8px] bg-accent px-4 py-1.5 font-medium text-white disabled:opacity-50"
            >
              {salvar.isPending ? 'Salvando…' : 'Salvar'}
            </button>
          </span>
        </footer>
      </div>
    </div>
  )
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">
        {titulo}
      </h3>
      {children}
    </section>
  )
}

function Campo({
  rotulo,
  dica,
  obrigatorio,
  children,
}: {
  rotulo: string
  dica?: string
  obrigatorio?: boolean
  children: React.ReactNode
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-baseline gap-1.5 text-[12px] text-muted">
        {rotulo}
        {obrigatorio && <span className="text-warn">*</span>}
        {dica && <span className="text-[11px] opacity-70">{dica}</span>}
      </span>
      {children}
    </label>
  )
}

/** Situacao -> quanto do total deveria estar pago (igual ao backend). */
const PAGAMENTO_ESPERADO: Partial<Record<Situacao, '0' | 'parcial' | 'total'>> = {
  combinado: '0',
  pago: 'parcial',
  agendado: 'parcial',
  tatuei: 'total',
  fechado: 'total',
}

/** Espelha `clientes.aviso_valor` para dar retorno na hora, antes de salvar. */
function preverAviso(
  situacao: Situacao | '',
  total: number | null,
  pago: number | null,
): string | null {
  const esperado = situacao ? PAGAMENTO_ESPERADO[situacao] : undefined
  if (!esperado) return null
  if (total === null) return 'sem valor anotado'

  const pagoNum = pago ?? 0
  const saldo = total - pagoNum
  if (esperado === '0') {
    return pagoNum > 0
      ? 'pagou, mas a situação ainda não chegou na agenda'
      : null
  }
  if (pago === null)
    return 'situação de agenda, mas o sinal não foi anotado'
  if (esperado === 'total' && saldo > 0)
    return `falta ${dinheiro(saldo)} para quitar`
  return null
}

const curtaDe = (etapas: GrupoEtapa[], id: Situacao): string =>
  etapas.flatMap((e) => e.situacoes).find((s) => s.id === id)?.curta ?? ''