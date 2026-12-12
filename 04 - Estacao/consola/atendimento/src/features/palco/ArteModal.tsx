import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useState } from 'react'
import type { DebugArteItem, DebugArtesDados } from '../mercurio/ponteMercurio'
import {
  estadoArteDe,
  fundoArte,
  rotuloEstadoArte,
  type CamadaDraft,
  type VersaoCamadaItem,
} from './arteUtils'
import { ThumbImg } from './ThumbImg'

export type AbaModalArte = 'vincular' | 'compor' | 'arquivo'

interface ArteModalProps {
  dados?: DebugArtesDados
  aberta: DebugArteItem
  abertaGrande: boolean
  setAbertaGrande: (v: boolean) => void
  abaModal: AbaModalArte
  setAbaModal: (v: AbaModalArte) => void
  idxModal: number
  listaModalLen: number
  sugestoesPublicacoes: Array<[number, string]>
  unidadeGuardando: boolean
  unidadeMsg: string
  draftTitulo: string
  setDraftTitulo: (v: string) => void
  draftNomeFicheiro: string
  setDraftNomeFicheiro: (v: string) => void
  draftPapel: string
  setDraftPapel: (v: string) => void
  draftPalacio: string
  setDraftPalacio: (v: string) => void
  draftDia: string
  setDraftDia: (v: string) => void
  draftSerie: string
  setDraftSerie: (v: string) => void
  draftPreco: string
  setDraftPreco: (v: string) => void
  draftArte: string
  setDraftArte: (v: string) => void
  draftValor: string
  setDraftValor: (v: string) => void
  draftFinalidade: string
  setDraftFinalidade: (v: string) => void
  draftCampanha: string
  setDraftCampanha: (v: string) => void
  draftAgente: string
  setDraftAgente: (v: string) => void
  draftPrioChamado: string
  setDraftPrioChamado: (v: string) => void
  draftCorrecao: string
  setDraftCorrecao: (v: string) => void
  draftProvedor: string
  setDraftProvedor: (v: string) => void
  draftPrompt: string
  setDraftPrompt: (v: string) => void
  draftFormatoMontar: string
  setDraftFormatoMontar: (v: string) => void
  draftFundoNome: string
  setDraftFundoNome: (v: string) => void
  camadas: CamadaDraft[]
  setCamadas: (fn: (prev: CamadaDraft[]) => CamadaDraft[]) => void
  novaCamadaTexto: string
  setNovaCamadaTexto: (v: string) => void
  previewCamadasSrc: string
  versoesCamadas: VersaoCamadaItem[]
  onFechar: () => void
  onNavegar: (dir: 1 | -1) => void
  onGuardarUnidade: (criarPublicacao: boolean) => Promise<void>
  onAcaoPublicacao: (acao: 'adicionar' | 'remover' | 'mover', pid: number, dir?: number) => Promise<void>
  onCriarCampanha: () => Promise<void>
  onRenomearECategorizar: () => Promise<void>
  onCopiarAberta: () => Promise<void>
  onApagarAberta: () => Promise<void>
  onExcluirPublicacao: (pid: number, hint?: string) => Promise<void>
  onEnviarCorrecao: () => Promise<void>
  onMontarMoldura: () => Promise<void>
  onEnviarFundo: (f: File | null, comoSobreposicao?: boolean) => void
  onCombinarFundo: () => Promise<void>
  onEnsaiarCamadas: () => Promise<void>
  onSalvarCamadas: () => Promise<void>
  onVerVersoes: () => Promise<void>
  onGerarIa: () => Promise<void>
}

export function ArteModal({
  dados,
  aberta,
  abertaGrande,
  setAbertaGrande,
  abaModal,
  setAbaModal,
  idxModal,
  listaModalLen,
  sugestoesPublicacoes,
  unidadeGuardando,
  unidadeMsg,
  draftTitulo,
  setDraftTitulo,
  draftNomeFicheiro,
  setDraftNomeFicheiro,
  draftPapel,
  setDraftPapel,
  draftPalacio,
  setDraftPalacio,
  draftDia,
  setDraftDia,
  draftSerie,
  setDraftSerie,
  draftPreco,
  setDraftPreco,
  draftArte,
  setDraftArte,
  draftValor,
  setDraftValor,
  draftFinalidade,
  setDraftFinalidade,
  draftCampanha,
  setDraftCampanha,
  draftAgente,
  setDraftAgente,
  draftPrioChamado,
  setDraftPrioChamado,
  draftCorrecao,
  setDraftCorrecao,
  draftProvedor,
  setDraftProvedor,
  draftPrompt,
  setDraftPrompt,
  draftFormatoMontar,
  setDraftFormatoMontar,
  draftFundoNome,
  setDraftFundoNome,
  camadas,
  setCamadas,
  novaCamadaTexto,
  setNovaCamadaTexto,
  previewCamadasSrc,
  versoesCamadas,
  onFechar,
  onNavegar,
  onGuardarUnidade,
  onAcaoPublicacao,
  onCriarCampanha,
  onRenomearECategorizar,
  onCopiarAberta,
  onApagarAberta,
  onExcluirPublicacao,
  onEnviarCorrecao,
  onMontarMoldura,
  onEnviarFundo,
  onCombinarFundo,
  onEnsaiarCamadas,
  onSalvarCamadas,
  onVerVersoes,
  onGerarIa,
}: ArteModalProps) {
  const [confirmandoApagar, setConfirmandoApagar] = useState(false)
  const grupos = dados?.grupos ?? {}
  const fundosExistentes = grupos.fundos?.itens ?? []
  const ehErroMsg = /^(falhou|erro)/i.test(unidadeMsg.trim())
  const est = estadoArteDe(aberta)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4"
      onClick={onFechar}
    >
      <div
        className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-[12px] border border-line bg-panel p-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-txt" title={aberta.titulo || aberta.nome}>
              {aberta.titulo || aberta.nome}
            </div>
            <div className="text-[11px] text-muted">
              {grupos[aberta.grupo]?.rotulo ?? aberta.grupo}
              {(aberta.arte_numero ?? aberta.numero) != null
                ? ` · #${aberta.arte_numero ?? aberta.numero}`
                : ''}
              {idxModal >= 0 ? ` · ${idxModal + 1}/${listaModalLen}` : ''}
              {aberta.post_ref ? ` · ${aberta.post_ref.rotulo}` : ''}
              {aberta.postado ? ' · postado' : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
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
                Sem arquivo local para esta peça.
              </div>
            )}
            {listaModalLen > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => onNavegar(-1)}
                  aria-label="Anterior"
                  className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-black/50 p-1.5 text-white backdrop-blur transition hover:bg-black/70"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => onNavegar(1)}
                  aria-label="Próxima"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-black/50 p-1.5 text-white backdrop-blur transition hover:bg-black/70"
                >
                  <ChevronRight size={16} />
                </button>
              </>
            )}

            <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-[8px] border border-line bg-panel2/35 p-2.5 text-[11.5px] sm:grid-cols-3">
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
                  <div key={k} className="min-w-0">
                    <dt className="text-[10px] uppercase tracking-wide text-muted">{k}</dt>
                    <dd className="truncate text-txt" title={String(v)}>
                      {v}
                    </dd>
                  </div>
                ))}
            </dl>
          </div>

          <div className="w-full shrink-0 space-y-2.5 lg:w-[380px]">
            <div className="rounded-[8px] border border-line bg-panel2/50 p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                  Fluxo
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                    est === 'final'
                      ? 'bg-amber-300/20 text-amber-200'
                      : est === 'formacao'
                        ? 'bg-sky-300/20 text-sky-200'
                        : 'bg-white/10 text-white/85'
                  }`}
                >
                  {rotuloEstadoArte(est)}
                </span>
                {aberta.estado_arte === 'matriz' && aberta.transparente_pct != null && (
                  <span className="text-[10px] text-muted">{aberta.transparente_pct}% transp.</span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px]">
                {(
                  [
                    ['matriz', '1 Arquivo cru'],
                    ['formacao', '2 Post/Story'],
                    ['final', '3 Final'],
                  ] as const
                ).map(([valor, txt], idx, arr) => (
                  <span key={valor} className="flex items-center gap-1">
                    <span className={est === valor ? 'font-bold text-accent' : 'text-muted'}>
                      {txt}
                    </span>
                    {idx < arr.length - 1 && <span className="text-muted">›</span>}
                  </span>
                ))}
              </div>
            </div>

            {abertaGrande ? (
              <button
                type="button"
                onClick={() => setAbertaGrande(false)}
                className="touch-alvo w-full rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1.5 text-[11.5px] font-semibold text-accent"
              >
                Usar esta… — editar unidade e compor
              </button>
            ) : (
              <div className="rounded-[8px] border border-line bg-panel2/50 p-2.5">
                <div className="mb-2.5 flex gap-1 border-b border-line pb-2" role="tablist">
                  {(
                    [
                      ['vincular', 'Vincular & Post'],
                      ['compor', 'Compor & IA'],
                      ['arquivo', 'Arquivo & Correção'],
                    ] as const
                  ).map(([id, rotulo]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={abaModal === id}
                      onClick={() => setAbaModal(id)}
                      className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition ${
                        abaModal === id
                          ? 'border-accent bg-accent/15 text-accent'
                          : 'border-line bg-panel text-muted hover:text-txt'
                      }`}
                    >
                      {rotulo}
                    </button>
                  ))}
                </div>

                {abaModal === 'vincular' && (
                  <div className="space-y-2">
                    {(aberta.publicacoes ?? []).length > 0 && (
                      <div className="space-y-1 rounded-[7px] border border-line bg-panel p-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                          Publicações ligadas
                        </div>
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
                              onClick={() => void onAcaoPublicacao('mover', v.palacio_id, -1)}
                              className="rounded border border-line bg-panel2 px-1.5 py-0.5 text-muted hover:text-txt disabled:opacity-50"
                              title="Subir na ordem"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={unidadeGuardando}
                              onClick={() => void onAcaoPublicacao('mover', v.palacio_id, 1)}
                              className="rounded border border-line bg-panel2 px-1.5 py-0.5 text-muted hover:text-txt disabled:opacity-50"
                              title="Descer na ordem"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              disabled={unidadeGuardando}
                              onClick={() => void onAcaoPublicacao('remover', v.palacio_id)}
                              className="rounded border border-err/40 bg-err/10 px-1.5 py-0.5 text-err hover:bg-err/20 disabled:opacity-50"
                              title="Desvincular"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <input
                      type="text"
                      value={draftTitulo}
                      onChange={(e) => setDraftTitulo(e.target.value)}
                      placeholder="Nome/título da imagem…"
                      className="input"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={draftPapel}
                        onChange={(e) => setDraftPapel(e.target.value)}
                        className="input"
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
                        type="date"
                        value={draftDia}
                        onChange={(e) => setDraftDia(e.target.value)}
                        className="input"
                        title="Dia da publicação"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        id="unidade-palacio-id"
                        type="text"
                        value={draftPalacio}
                        onChange={(e) => setDraftPalacio(e.target.value.replace(/^\D+/, ''))}
                        placeholder="#ID publicação"
                        list="publicacoes-sugestoes"
                        className="input"
                        inputMode="numeric"
                      />
                      <input
                        type="text"
                        value={draftCampanha}
                        onChange={(e) => setDraftCampanha(e.target.value.replace(/^\D+/, ''))}
                        placeholder="Campanha #"
                        list="campanhas-sugestoes"
                        className="input"
                        inputMode="numeric"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={unidadeGuardando}
                        onClick={() => void onGuardarUnidade(false)}
                        className="touch-alvo rounded-[7px] bg-accent px-2.5 py-1 text-[11px] font-semibold text-bg disabled:opacity-50"
                      >
                        Guardar unidade
                      </button>
                      <button
                        type="button"
                        disabled={unidadeGuardando}
                        onClick={() => void onGuardarUnidade(true)}
                        className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                      >
                        Nova publicação
                      </button>
                      <button
                        type="button"
                        disabled={unidadeGuardando || !draftPalacio.trim()}
                        onClick={() => void onAcaoPublicacao('adicionar', Number(draftPalacio))}
                        className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt disabled:opacity-50"
                      >
                        Adicionar ao #{draftPalacio || 'ID'}
                      </button>
                      <button
                        type="button"
                        disabled={unidadeGuardando}
                        onClick={() => void onCriarCampanha()}
                        className="touch-alvo rounded-[7px] border border-dashed border-line bg-panel px-2 py-1 text-[11px] text-muted hover:text-accent disabled:opacity-50"
                      >
                        + Campanha 30 dias
                      </button>
                    </div>

                    {aberta.palacio_id != null && (
                      <div className="border-t border-line pt-2">
                        <button
                          type="button"
                          disabled={unidadeGuardando}
                          onClick={() =>
                            void onExcluirPublicacao(
                              aberta.palacio_id as number,
                              aberta.titulo || aberta.nome,
                            )
                          }
                          className="touch-alvo rounded-[7px] border border-err/60 bg-err/15 px-2.5 py-1 text-[11px] font-semibold text-err hover:bg-err/25 disabled:opacity-50"
                        >
                          Excluir story/post #{aberta.palacio_id} do Palácio
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {abaModal === 'compor' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="text"
                        value={draftSerie}
                        onChange={(e) => setDraftSerie(e.target.value)}
                        placeholder="Série…"
                        list="series-sugestoes"
                        className="input"
                      />
                      <input
                        type="text"
                        value={draftPreco}
                        onChange={(e) => setDraftPreco(e.target.value)}
                        placeholder="Preço…"
                        list="precos-sugestoes"
                        className="input"
                      />
                      <input
                        type="text"
                        value={draftArte}
                        onChange={(e) => setDraftArte(e.target.value.replace(/^\D+/, ''))}
                        placeholder="Arte #"
                        className="input"
                        inputMode="numeric"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="text"
                        value={draftValor}
                        onChange={(e) => setDraftValor(e.target.value.replace(/[^\d.,]/g, ''))}
                        placeholder="Valor R$"
                        className="input"
                        inputMode="decimal"
                      />
                      <select
                        value={draftFinalidade}
                        onChange={(e) => setDraftFinalidade(e.target.value)}
                        className="input"
                        aria-label="Finalidade"
                      >
                        <option value="">Finalidade</option>
                        <option value="fotografia">Fotografia</option>
                        <option value="desenho">Desenho</option>
                        <option value="post">Post</option>
                        <option value="composicao">Composição</option>
                        <option value="textura">Textura (papel)</option>
                        <option value="fundo">Fundo</option>
                        <option value="frame">Frame final</option>
                      </select>
                      <select
                        value={draftFormatoMontar}
                        onChange={(e) => setDraftFormatoMontar(e.target.value)}
                        className="input"
                        aria-label="Formato da montagem"
                      >
                        <option value="post">Post 4:5</option>
                        <option value="story">Story 9:16</option>
                        <option value="reel">Reel 9:16</option>
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={unidadeGuardando}
                        onClick={() => void onMontarMoldura()}
                        className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                      >
                        Montar moldura
                      </button>
                      <label className="touch-alvo cursor-pointer rounded-[7px] border border-dashed border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt">
                        Enviar fundo
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          disabled={unidadeGuardando}
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null
                            e.currentTarget.value = ''
                            onEnviarFundo(f)
                          }}
                        />
                      </label>
                      {fundosExistentes.length > 0 && (
                        <select
                          value={draftFundoNome}
                          onChange={(e) => setDraftFundoNome(e.target.value)}
                          className="input max-w-[160px]"
                          aria-label="Fundo salvo"
                        >
                          <option value="">Escolher fundo…</option>
                          {fundosExistentes.map((f) => (
                            <option key={f.nome} value={f.nome}>
                              {f.titulo || f.nome}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        disabled={unidadeGuardando || !draftFundoNome}
                        onClick={() => void onCombinarFundo()}
                        className="touch-alvo rounded-[7px] bg-accent px-2.5 py-1 text-[11px] font-semibold text-bg disabled:opacity-50"
                      >
                        Combinar com o fundo
                      </button>
                    </div>

                    <div className="space-y-1.5 border-t border-line pt-2">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                        Camadas
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          value={novaCamadaTexto}
                          onChange={(e) => setNovaCamadaTexto(e.target.value)}
                          placeholder="Texto da camada"
                          className="input min-w-[140px] flex-1"
                        />
                        <button
                          type="button"
                          disabled={unidadeGuardando || !novaCamadaTexto.trim()}
                          onClick={() => {
                            setCamadas((prev) => [
                              ...prev,
                              {
                                tipo: 'texto',
                                texto: novaCamadaTexto.trim(),
                                x: 0.5,
                                y: 0.85,
                                tamanho: 54,
                                cor: 'tinta',
                              },
                            ])
                            setNovaCamadaTexto('')
                          }}
                          className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt disabled:opacity-50"
                        >
                          + Texto
                        </button>
                        <label className="touch-alvo cursor-pointer rounded-[7px] border border-dashed border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt">
                          + Sobreposição
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            disabled={unidadeGuardando}
                            onChange={(e) => {
                              const f = e.target.files?.[0] ?? null
                              e.currentTarget.value = ''
                              onEnviarFundo(f, true)
                            }}
                          />
                        </label>
                      </div>
                      {camadas.map((c, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-center gap-1 rounded-[7px] border border-line bg-panel px-1.5 py-1 text-[10.5px]"
                        >
                          <span className="truncate text-muted">
                            {c.tipo === 'imagem' ? `🖼 ${c.nome || ''}` : `T “${(c.texto || '').slice(0, 16)}”`}
                          </span>
                          <label className="text-muted">
                            x{' '}
                            <input
                              type="number"
                              step="0.05"
                              min="0"
                              max="1"
                              value={c.x}
                              onChange={(e) =>
                                setCamadas((prev) =>
                                  prev.map((cc, ci) =>
                                    ci === i ? { ...cc, x: Number(e.target.value) } : cc,
                                  ),
                                )
                              }
                              className="w-12 rounded border border-line bg-panel2 px-1 py-0.5 text-txt"
                            />
                          </label>
                          <label className="text-muted">
                            y{' '}
                            <input
                              type="number"
                              step="0.05"
                              min="0"
                              max="1"
                              value={c.y}
                              onChange={(e) =>
                                setCamadas((prev) =>
                                  prev.map((cc, ci) =>
                                    ci === i ? { ...cc, y: Number(e.target.value) } : cc,
                                  ),
                                )
                              }
                              className="w-12 rounded border border-line bg-panel2 px-1 py-0.5 text-txt"
                            />
                          </label>
                          {c.tipo === 'imagem' ? (
                            <label className="text-muted">
                              larg{' '}
                              <input
                                type="number"
                                step="0.05"
                                min="0.05"
                                max="1"
                                value={c.largura ?? 0.3}
                                onChange={(e) =>
                                  setCamadas((prev) =>
                                    prev.map((cc, ci) =>
                                      ci === i ? { ...cc, largura: Number(e.target.value) } : cc,
                                    ),
                                  )
                                }
                                className="w-12 rounded border border-line bg-panel2 px-1 py-0.5 text-txt"
                              />
                            </label>
                          ) : (
                            <select
                              value={c.cor || 'tinta'}
                              onChange={(e) =>
                                setCamadas((prev) =>
                                  prev.map((cc, ci) =>
                                    ci === i ? { ...cc, cor: e.target.value } : cc,
                                  ),
                                )
                              }
                              className="rounded border border-line bg-panel2 px-1 py-0.5 text-txt"
                            >
                              <option value="tinta">tinta</option>
                              <option value="papel">papel</option>
                              <option value="osso">osso</option>
                            </select>
                          )}
                          <button
                            type="button"
                            onClick={() => setCamadas((prev) => prev.filter((_, ci) => ci !== i))}
                            className="ml-auto rounded border border-line px-1.5 py-0.5 text-muted hover:text-txt"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={unidadeGuardando || !camadas.length}
                          onClick={() => void onEnsaiarCamadas()}
                          className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt disabled:opacity-50"
                        >
                          Ensaio
                        </button>
                        <button
                          type="button"
                          disabled={unidadeGuardando || !camadas.length}
                          onClick={() => void onSalvarCamadas()}
                          className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                        >
                          Salvar camadas
                        </button>
                        <button
                          type="button"
                          disabled={unidadeGuardando}
                          onClick={() => void onVerVersoes()}
                          className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt disabled:opacity-50"
                        >
                          Versões
                        </button>
                      </div>
                      {previewCamadasSrc && (
                        <img
                          src={previewCamadasSrc}
                          alt="Ensaio de camadas"
                          className="max-h-56 w-full rounded-[7px] border border-line object-contain"
                        />
                      )}
                      {versoesCamadas.length > 0 && (
                        <ul className="space-y-0.5 text-[10.5px] text-muted">
                          {versoesCamadas.map((v) => (
                            <li key={v.id} className="flex flex-wrap gap-x-2">
                              <span className="text-txt">{v.arquivo}</span>
                              {v.palacio_id != null && <span>#{v.palacio_id}</span>}
                              <span>{v.autor}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="space-y-1.5 border-t border-line pt-2">
                      <input
                        type="text"
                        value={draftPrompt}
                        onChange={(e) => setDraftPrompt(e.target.value)}
                        placeholder="Prompt IA (Pollinations = principal; Gemini = extra)…"
                        className="input"
                      />
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          value={draftProvedor}
                          onChange={(e) => setDraftProvedor(e.target.value)}
                          className="input max-w-[160px]"
                          aria-label="Provedor de geração"
                        >
                          <option value="gemini">Gemini (pago)</option>
                          <option value="pollinations">Pollinations (grátis)</option>
                        </select>
                        <button
                          type="button"
                          disabled={unidadeGuardando}
                          onClick={() => void onGerarIa()}
                          className="touch-alvo rounded-[7px] border border-dashed border-accent/50 bg-panel px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                        >
                          {draftProvedor === 'pollinations'
                            ? 'Gerar grátis'
                            : 'Gerar com Gemini'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {abaModal === 'arquivo' && (
                  <div className="space-y-2.5">
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted">
                        Ficheiro físico & categoria
                      </label>
                      <input
                        id="unidade-nome-ficheiro"
                        type="text"
                        value={draftNomeFicheiro}
                        onChange={(e) => setDraftNomeFicheiro(e.target.value)}
                        placeholder="ex.: 52_demonio_capela_cruzes.png"
                        className="input"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={unidadeGuardando || !draftNomeFicheiro.trim()}
                          onClick={() => void onRenomearECategorizar()}
                          className="touch-alvo rounded-[7px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent disabled:opacity-50"
                        >
                          Renomear e salvar
                        </button>
                        <button
                          type="button"
                          disabled={unidadeGuardando}
                          onClick={() => void onCopiarAberta()}
                          className="touch-alvo rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-txt hover:border-accent disabled:opacity-50"
                        >
                          Copiar imagem
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 border-t border-line pt-2">
                      <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted">
                        Abrir chamado de correção
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={draftAgente}
                          onChange={(e) => setDraftAgente(e.target.value)}
                          className="input"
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
                          className="input"
                          aria-label="Prioridade do chamado"
                        >
                          <option value="normal">Normal</option>
                          <option value="urgente">Urgente</option>
                        </select>
                      </div>
                      <textarea
                        value={draftCorrecao}
                        onChange={(e) => setDraftCorrecao(e.target.value)}
                        placeholder="Correção pedida (ex.: valor errado, trocar imagem…)"
                        rows={2}
                        className="input"
                      />
                      <button
                        type="button"
                        disabled={unidadeGuardando || !draftCorrecao.trim() || !draftAgente}
                        onClick={() => void onEnviarCorrecao()}
                        className="touch-alvo rounded-[7px] border border-warn/50 bg-warn/10 px-2.5 py-1 text-[11px] font-semibold text-warn disabled:opacity-50"
                      >
                        Enviar correção como chamado
                      </button>
                    </div>

                    <div className="border-t border-line pt-2">
                      {!confirmandoApagar ? (
                        <button
                          type="button"
                          disabled={unidadeGuardando}
                          onClick={() => setConfirmandoApagar(true)}
                          className="touch-alvo rounded-[7px] border border-err/50 bg-err/10 px-2.5 py-1 text-[11px] font-semibold text-err hover:bg-err/20 disabled:opacity-50"
                        >
                          Apagar imagem da pasta
                        </button>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-err">Confirmar remoção física?</span>
                          <button
                            type="button"
                            disabled={unidadeGuardando}
                            onClick={() => {
                              setConfirmandoApagar(false)
                              void onApagarAberta()
                            }}
                            className="rounded-[7px] bg-err px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Confirmar apagar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmandoApagar(false)}
                            className="rounded-[7px] border border-line px-2 py-1 text-[11px] text-muted"
                          >
                            Cancelar
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {unidadeMsg && (
                  <p className={`mt-2 text-[11px] ${ehErroMsg ? 'text-err' : 'text-ok'}`}>
                    {unidadeMsg}
                  </p>
                )}
              </div>
            )}

            {aberta.observacao && (
              <p className="whitespace-pre-wrap text-[11.5px] text-muted">{aberta.observacao}</p>
            )}
          </div>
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
      </div>
    </div>
  )
}
