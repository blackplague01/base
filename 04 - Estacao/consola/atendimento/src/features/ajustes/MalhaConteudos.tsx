/**
 * Teia Viva do Goblin: malha de conteúdos por assunto (goblin/MALHA-DE-CONTEUDOS.md).
 *
 * Cada nó é uma ficha Markdown curta; o hub (`GET /auditor/malhas`) junta a
 * ficha aos slots vivos do pulso certo. Dois modos visuais sobre os mesmos
 * nós — Ícones (nós sobre fundo de malha) e Pilhas (cartas sobrepostas,
 * como no Palco) — e a ficha completa abre num box ao clicar.
 */
import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  GraduationCap,
  Layers,
  LayoutGrid,
  LayoutList,
  Link2,
  ListChecks,
  MessagesSquare,
  Siren,
  Sparkles,
  Trophy,
  X,
  type LucideIcon,
} from 'lucide-react'
import { get } from '../../lib/api'

type MalhaSlot = { segmento: string; texto: string }
type Malha = {
  id: string
  titulo: string
  icone?: string
  gatilhos?: string
  quando_usar?: string
  fontes?: string
  segmentos?: string[]
  rotina?: string
  passo?: string
  aprovacao?: string
  sugestao?: string
  nao_inventar?: string
  exemplo?: string
  slots_vivos?: MalhaSlot[]
}
type MalhasResp = {
  nome?: string
  quando?: string
  batidas?: number
  ficheiro?: string
  malhas?: Malha[]
}

type PecaBancada = {
  id: string
  titulo: string
  icone?: string
  estado?: string | { quando?: string; batida?: number; segmentos?: string[]; slots?: number }
  diff?: string
  lacunas?: Array<{ tipo?: string; texto?: string; quando?: string }>
  passo?: string
  aprovacao?: string
  sugestao?: string
  quando_usar?: string
}
type BancadaResp = {
  nome?: string
  quando?: string
  batidas?: number
  pecas?: PecaBancada[]
  pecas_externas?: PecaBancada[]
}

const ICONES: Record<string, LucideIcon> = {
  'list-checks': ListChecks,
  siren: Siren,
  'messages-square': MessagesSquare,
  trophy: Trophy,
  'link-2': Link2,
  layers: Layers,
  activity: Activity,
  'graduation-cap': GraduationCap,
}

function iconeDe(m: Malha): LucideIcon {
  return ICONES[m.icone || ''] || ICONES[m.id] || Sparkles
}

function passosDe(rotina: string): string[] {
  const texto = (rotina || '').trim()
  if (!texto) return []
  const partes = texto
    .split(/(?=\b\d+\))\s*/)
    .map((p) => p.replace(/^\d+\)\s*/, '').trim())
    .filter(Boolean)
  if (partes.length > 1) return partes
  return texto
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean)
}

function Chips({ itens, limite = 3 }: { itens: string[]; limite?: number }) {
  if (!itens.length) return <span className="text-[10px] text-muted">sem segmento quente</span>
  return (
    <span className="flex flex-wrap gap-1">
      {itens.slice(0, limite).map((s) => (
        <span
          key={s}
          className="max-w-full truncate rounded-full border border-line bg-panel2 px-1.5 py-0.5 font-mono text-[9px] text-muted"
          title={s}
        >
          {s}
        </span>
      ))}
      {itens.length > limite ? (
        <span className="rounded-full border border-line bg-panel2 px-1.5 py-0.5 text-[9px] text-muted">
          +{itens.length - limite}
        </span>
      ) : null}
    </span>
  )
}

function Selos({ malha }: { malha: Malha }) {
  const vivos = malha.slots_vivos?.length || 0
  return (
    <span
      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
        vivos
          ? 'bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-300/50'
          : 'bg-sky-300/15 text-sky-200 ring-1 ring-sky-300/40'
      }`}
    >
      {vivos ? `pulso vivo · ${vivos}` : 'rotina'}
    </span>
  )
}

function Rotulo({ children }: { children: string }) {
  return <div className="text-[10px] font-bold uppercase tracking-wide text-accent">{children}</div>
}

function FichaMalha({ malha, aoFechar }: { malha: Malha; aoFechar: () => void }) {
  const Icone = iconeDe(malha)
  const passos = passosDe(malha.rotina || '')
  const slots = malha.slots_vivos || []
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center"
      role="presentation"
      onClick={aoFechar}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={malha.titulo}
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-[14px] border border-accent/50 bg-panel shadow-[0_18px_60px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 bg-gradient-to-r from-accent via-warn to-emerald-300" />
        <div className="p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#ded8cc] text-[#171310] shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
              <Icone size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-mono text-[10px] uppercase tracking-wide text-muted">malha:{malha.id}</div>
              <h4 className="text-[16px] font-bold leading-tight text-txt">{malha.titulo}</h4>
              {malha.gatilhos ? <p className="mt-0.5 text-[11px] text-muted">Gatilhos: {malha.gatilhos}</p> : null}
            </div>
            <Selos malha={malha} />
            <button
              type="button"
              onClick={aoFechar}
              aria-label="Fechar ficha"
              className="touch-alvo shrink-0 rounded-full border border-line bg-panel2 p-1.5 text-muted hover:text-txt"
            >
              <X size={14} />
            </button>
          </div>

          {malha.quando_usar ? (
            <section className="mt-4">
              <Rotulo>Quando usar</Rotulo>
              <p className="mt-1 text-[12px] leading-relaxed text-txt">{malha.quando_usar}</p>
            </section>
          ) : null}

          {malha.fontes ? (
            <section className="mt-3">
              <Rotulo>Fontes</Rotulo>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">{malha.fontes}</p>
            </section>
          ) : null}

          <section className="mt-3">
            <Rotulo>Segmentos do pulso</Rotulo>
            <div className="mt-1.5">
              <Chips itens={malha.segmentos || []} limite={8} />
            </div>
          </section>

          {passos.length ? (
            <section className="mt-3">
              <Rotulo>Rotina</Rotulo>
              <ol className="mt-1 list-decimal space-y-1 pl-5 text-[12px] leading-relaxed text-txt">
                {passos.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ol>
            </section>
          ) : null}

          {malha.passo || malha.aprovacao ? (
            <section className="mt-3 grid gap-2 sm:grid-cols-2">
              {malha.passo ? (
                <div className="rounded-[8px] border border-line bg-panel2 p-2">
                  <Rotulo>Próximo passo</Rotulo>
                  <p className="mt-1 text-[12px] leading-relaxed text-txt">{malha.passo}</p>
                </div>
              ) : null}
              {malha.aprovacao ? (
                <div className="rounded-[8px] border border-line bg-panel2 p-2">
                  <Rotulo>Aprovação</Rotulo>
                  <p className="mt-1 text-[12px] leading-relaxed text-txt">{malha.aprovacao}</p>
                </div>
              ) : null}
            </section>
          ) : null}

          {malha.sugestao ? (
            <section className="mt-3 border-l-2 border-accent pl-3">
              <Rotulo>Sugestão do Goblin</Rotulo>
              <p className="mt-1 text-[12px] italic leading-relaxed text-muted">{malha.sugestao}</p>
            </section>
          ) : null}

          <section className="mt-3">
            <Rotulo>Slots vivos do pulso</Rotulo>
            {slots.length ? (
              <div className="mt-1.5 space-y-1.5">
                {slots.map((s, i) => (
                  <div key={`${s.segmento}-${i}`} className="rounded-[8px] border border-line bg-panel2 p-2">
                    <div className="font-mono text-[9px] font-bold uppercase tracking-wide text-accent">
                      {s.segmento}
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-muted">
                      {s.texto}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-[11px] text-muted">
                Sem segmento quente para este nó — a ficha usa a rotina/contexto e, faltando o slot, o Goblin diz
                “não consta” só sobre essa peça.
              </p>
            )}
          </section>

          {malha.nao_inventar ? (
            <section className="mt-3 rounded-[8px] border border-warn/50 bg-warn/10 p-2">
              <Rotulo>Não inventar</Rotulo>
              <p className="mt-1 text-[12px] leading-relaxed text-txt">{malha.nao_inventar}</p>
            </section>
          ) : null}

          {malha.exemplo ? (
            <section className="mt-3 border-l-2 border-accent pl-3">
              <Rotulo>Exemplo</Rotulo>
              <p className="mt-1 text-[12px] italic leading-relaxed text-muted">“{malha.exemplo}”</p>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function CartaoBancada({ peca }: { peca: PecaBancada }) {
  const Icone = ICONES[peca.icone || ''] || Sparkles
  const estadoTxt =
    typeof peca.estado === 'string'
      ? peca.estado
      : peca.estado
        ? `batida #${peca.estado.batida ?? 0} · ${peca.estado.quando || '—'} · ${peca.estado.slots ?? 0} slot(s) vivo(s)`
        : 'não consta'
  return (
    <div className="rounded-[10px] border border-line bg-panel p-2.5">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent ring-1 ring-accent/40">
          <Icone size={16} />
        </span>
        <div className="min-w-0">
          <div className="truncate text-[12px] font-semibold text-txt">{peca.titulo}</div>
          <div className="truncate font-mono text-[9px] uppercase text-muted">peça:{peca.id}</div>
        </div>
      </div>
      <dl className="mt-2 space-y-1.5 text-[11px] leading-snug">
        <div>
          <dt className="text-[9px] font-bold uppercase tracking-wide text-accent">Estado vivo</dt>
          <dd className="text-muted">{estadoTxt}</dd>
        </div>
        <div>
          <dt className="text-[9px] font-bold uppercase tracking-wide text-accent">Último diff</dt>
          <dd className="whitespace-pre-wrap break-words text-muted">{peca.diff || 'sem diff registado'}</dd>
        </div>
        <div>
          <dt className="text-[9px] font-bold uppercase tracking-wide text-accent">Lacuna aberta</dt>
          <dd className="text-muted">
            {peca.lacunas?.length
              ? peca.lacunas.map((l, i) => (
                  <span key={i} className="block">
                    · {l.texto}
                  </span>
                ))
              : 'sem lacuna ligada nesta foto'}
          </dd>
        </div>
        {peca.passo ? (
          <div>
            <dt className="text-[9px] font-bold uppercase tracking-wide text-accent">Próximo passo</dt>
            <dd className="text-txt">{peca.passo}</dd>
          </div>
        ) : null}
        {peca.aprovacao ? (
          <div>
            <dt className="text-[9px] font-bold uppercase tracking-wide text-accent">Aprovação</dt>
            <dd className="text-muted">{peca.aprovacao}</dd>
          </div>
        ) : null}
        {peca.sugestao ? (
          <div className="border-l-2 border-accent pl-2 italic text-muted">Sugestão do Goblin: {peca.sugestao}</div>
        ) : null}
      </dl>
    </div>
  )
}

function BancadaLista({ resp, carregando }: { resp?: BancadaResp; carregando: boolean }) {
  if (carregando && !resp) return <p className="mt-3 text-[11px] text-muted">A montar a bancada…</p>
  if (!resp?.pecas?.length)
    return <p className="mt-3 text-[11px] text-warn">Bancada sem peças — verifica `GET /auditor/bancada`.</p>
  return (
    <div className="mt-3 space-y-3">
      <div className="grid gap-2 lg:grid-cols-2">
        {resp.pecas.map((p) => (
          <CartaoBancada key={p.id} peca={p} />
        ))}
      </div>
      {resp.pecas_externas?.length ? (
        <>
          <div className="border-b border-line pb-1 text-[11px] font-bold uppercase tracking-wide text-muted">
            Peças externas (estado consultado)
          </div>
          <div className="grid gap-2 lg:grid-cols-2">
            {resp.pecas_externas.map((p) => (
              <CartaoBancada key={p.id} peca={p} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}

export function MalhaConteudos() {
  const [modo, setModo] = useState<'icones' | 'pilhas' | 'bancada'>('icones')
  const [abertaId, setAbertaId] = useState<string | null>(null)
  const malhasQ = useQuery({
    queryKey: ['auditor-malhas'],
    queryFn: () => get<MalhasResp>('/auditor/malhas'),
    refetchInterval: 30_000,
  })
  const bancadaQ = useQuery({
    queryKey: ['auditor-bancada'],
    queryFn: () => get<BancadaResp>('/auditor/bancada'),
    refetchInterval: 30_000,
  })
  const malhas = useMemo(() => malhasQ.data?.malhas || [], [malhasQ.data])
  const aberta = malhas.find((m) => m.id === abertaId) || null

  useEffect(() => {
    if (!aberta) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbertaId(null)
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aberta])

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="max-w-[430px] text-[11px] leading-relaxed text-muted">
          Nós de conteúdo atualizados pelo pulso
          {malhasQ.data?.batidas ? ` (batida #${malhasQ.data.batidas}` : ''}
          {malhasQ.data?.quando ? ` · ${malhasQ.data.quando})` : malhasQ.data?.batidas ? ')' : ''}. Clica num nó
          para abrir a ficha com os slots vivos. Fonte: <span className="text-txt">{malhasQ.data?.ficheiro || 'goblin/MALHA-DE-CONTEUDOS.md'}</span>.
        </p>
        <div className="flex gap-1.5" role="group" aria-label="Modo visual da Teia Viva">
          {(
            [
              ['icones', 'Ícones', LayoutGrid],
              ['pilhas', 'Pilhas', Layers],
              ['bancada', 'Bancada', LayoutList],
            ] as const
          ).map(([valor, texto, Icone]) => (
            <button
              key={valor}
              type="button"
              onClick={() => setModo(valor)}
              aria-pressed={modo === valor}
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                modo === valor
                  ? 'border-accent/60 bg-accent/15 text-accent'
                  : 'border-line bg-panel text-muted hover:text-txt'
              }`}
            >
              <Icone size={13} />
              {texto}
            </button>
          ))}
        </div>
      </div>

      {malhasQ.isPending ? (
        <p className="mt-3 text-[11px] text-muted">A tecer a malha…</p>
      ) : malhasQ.isError || !malhas.length ? (
        <p className="mt-3 text-[11px] text-warn">
          Teia sem nós — verifica `goblin/MALHA-DE-CONTEUDOS.md` e recarrega.
        </p>
      ) : modo === 'bancada' ? (
        <BancadaLista resp={bancadaQ.data} carregando={bancadaQ.isPending} />
      ) : modo === 'icones' ? (
        <div
          className="mt-3 rounded-[12px] border border-line bg-panel2/40 p-2"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.09) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        >
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-4">
            {malhas.map((m) => {
              const Icone = iconeDe(m)
              const ativa = abertaId === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAbertaId(m.id)}
                  aria-pressed={ativa}
                  title={`Abrir ficha — ${m.titulo}`}
                  className={`group relative rounded-[10px] border bg-panel/95 p-2.5 text-left transition hover:border-accent/60 hover:bg-panel ${
                    ativa ? 'border-accent ring-2 ring-accent/50' : 'border-line'
                  }`}
                >
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent/70" aria-hidden />
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-accent ring-1 ring-accent/40 transition group-hover:scale-105">
                    <Icone size={20} />
                  </span>
                  <span className="mt-2 block truncate text-[12px] font-semibold text-txt" title={m.titulo}>
                    {m.titulo}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block min-h-[28px] text-[10.5px] leading-snug text-muted">
                    {m.quando_usar || m.gatilhos || ''}
                  </span>
                  <span className="mt-2 flex items-center justify-between gap-1.5">
                    <Chips itens={m.segmentos || []} />
                    <Selos malha={m} />
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-4">
          {malhas.map((m, idx) => {
            const Icone = iconeDe(m)
            const ativa = abertaId === m.id
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setAbertaId(m.id)}
                aria-pressed={ativa}
                title={`Abrir ficha — ${m.titulo}`}
                className="group relative min-h-[148px] text-left"
              >
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-[10px] border border-white/10 bg-[#3a0d12] transition-transform duration-200 group-hover:-rotate-3"
                  style={{ transform: `rotate(${(idx % 2 === 0 ? -1 : 1) * 2.5}deg)` }}
                />
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-[10px] border border-accent/25 bg-accent/15 transition-transform duration-200 group-hover:rotate-2"
                  style={{ transform: `rotate(${(idx % 2 === 0 ? 1 : -1) * 1.5}deg)` }}
                />
                <span
                  className={`relative flex h-full flex-col rounded-[10px] border bg-panel p-2.5 transition group-hover:-translate-y-0.5 ${
                    ativa ? 'border-accent ring-2 ring-accent/50' : 'border-line group-hover:border-accent/60'
                  }`}
                >
                  <span className="flex items-start justify-between gap-1.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ded8cc] text-[#171310] shadow-[0_5px_14px_rgba(0,0,0,0.45)]">
                      <Icone size={20} />
                    </span>
                    <Selos malha={m} />
                  </span>
                  <span className="mt-2 block truncate text-[12px] font-semibold text-txt" title={m.titulo}>
                    {m.titulo}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-[10.5px] leading-snug text-muted">
                    {m.quando_usar || m.gatilhos || ''}
                  </span>
                  <span className="mt-auto flex items-center justify-between gap-1.5 pt-2">
                    <span className="font-mono text-[9px] uppercase text-muted">malha:{m.id}</span>
                    <Chips itens={m.segmentos || []} limite={2} />
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      {aberta ? <FichaMalha malha={aberta} aoFechar={() => setAbertaId(null)} /> : null}
    </div>
  )
}
