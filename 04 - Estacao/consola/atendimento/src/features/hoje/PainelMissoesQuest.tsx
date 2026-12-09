import { useMemo, useState } from 'react'
import { Award, CheckCircle2, Flame, Layers, Sparkles } from 'lucide-react'
import type { PainelMercurioDados, PublicacaoHojeItem } from '../mercurio/ponteMercurio'

type FiltroCampanha = 'todas' | 'fim_de_ano' | 'aniversario'
type FiltroAgente = 'todos' | 'Raven' | 'Mercurio' | 'Marcus'

function classificarCampanha(p: PublicacaoHojeItem): 'fim_de_ano' | 'aniversario' {
  const titulo = (p.titulo || '').toLowerCase()
  if (p.palacio_id === 53 || titulo.includes('anivers')) return 'aniversario'
  return 'fim_de_ano'
}

function donoDaPeca(p: PublicacaoHojeItem): 'Raven' | 'Mercurio' | 'Marcus' {
  if (p.estado === 'publicado' || p.feito) return 'Marcus'
  if (p.foto || (p.fotos && p.fotos.length > 0)) return 'Raven'
  return 'Mercurio'
}

const COR_ESTADO: Record<string, string> = {
  publicado: 'border-ok/40 bg-ok/15 text-ok',
  agendado: 'border-accent/40 bg-accent/15 text-accent',
  finalizado: 'border-accent2/40 bg-accent2/15 text-accent2',
  planejado: 'border-line bg-bg text-muted',
  ideia: 'border-line bg-bg/60 text-muted',
  arquivado: 'border-line/60 bg-bg/40 text-muted line-through',
}

/**
 * Infográfico de Missões & Quests (Fase 3 e 4 do plano de gamificação):
 * conecta as peças do Palácio (#ID) até 31/12 às conquistas, insígnias e buffs,
 * com filtro por campanha e agente, sem PII e sem scroll infinito.
 */
export function PainelMissoesQuest({ mercurio }: { mercurio?: PainelMercurioDados }) {
  const [campanha, setCampanha] = useState<FiltroCampanha>('todas')
  const [agente, setAgente] = useState<FiltroAgente>('todos')
  const [limite, setLimite] = useState(6)

  const pecas = useMemo(() => {
    const bruto = mercurio?.publicacoes_mercurio ?? mercurio?.publicacoes_hoje ?? []
    const unicas = new Map<string, PublicacaoHojeItem>()
    for (const p of bruto) {
      const chave = p.palacio_id ? `pal_${p.palacio_id}` : p.id
      if (!unicas.has(chave)) unicas.set(chave, p)
    }
    return Array.from(unicas.values()).sort((a, b) =>
      (a.dia || '').localeCompare(b.dia || '') || (a.palacio_id ?? 0) - (b.palacio_id ?? 0),
    )
  }, [mercurio?.publicacoes_mercurio, mercurio?.publicacoes_hoje])

  const filtradas = useMemo(
    () =>
      pecas.filter((p) => {
        if (campanha !== 'todas' && classificarCampanha(p) !== campanha) return false
        if (agente !== 'todos' && donoDaPeca(p) !== agente) return false
        return true
      }),
    [pecas, campanha, agente],
  )

  const concluidasQuest = pecas.filter(
    (p) => p.estado === 'publicado' || p.estado === 'finalizado' || p.feito,
  ).length
  const pctQuest = pecas.length > 0 ? Math.round((concluidasQuest / pecas.length) * 100) : 0

  const insignias = mercurio?.placar_agentes?.raven?.insignias ?? []
  const buffs = mercurio?.placar_agentes?.raven?.buffs ?? []
  const placarRaven = mercurio?.placar_agentes?.raven
  const placarMerc = mercurio?.placar_agentes?.mercurio
  const metaRaven = mercurio?.meta_do_turno?.raven
  const metaMerc = mercurio?.meta_do_turno?.mercurio
  const pendQuestRaven = pecas.filter((p) => p.estado !== 'publicado' && !p.feito && donoDaPeca(p) === 'Raven').length
  const pendQuestMerc = pecas.filter((p) => p.estado !== 'publicado' && !p.feito && donoDaPeca(p) === 'Mercurio').length
  const pendQuestMarcus = pecas.filter((p) => p.estado !== 'publicado' && !p.feito && donoDaPeca(p) === 'Marcus').length

  return (
    <div className="rounded-[10px] border border-accent/35 bg-panel/95 p-3 text-[11px]">
      {/* Cabeçalho do Infográfico */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2">
        <div className="flex items-center gap-2">
          <Layers size={14} className="text-accent" />
          <div>
            <div className="font-semibold text-txt">
              Quest 1 · Condição Especial de Fim de Ano
            </div>
            <div className="text-[10px] text-muted">
              {concluidasQuest}/{pecas.length} missões avançadas até 31/12 ({pctQuest}%) · +25 XP por peça publicada
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 text-[10px]">
          {(
            [
              ['todas', 'Todas'],
              ['fim_de_ano', 'Fim de Ano'],
              ['aniversario', 'Aniv. #53'],
            ] as const
          ).map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setCampanha(id)
                setLimite(6)
              }}
              className={`rounded-full border px-2 py-0.5 transition ${
                campanha === id
                  ? 'border-accent bg-accent/15 font-semibold text-accent'
                  : 'border-line bg-bg text-muted hover:text-txt'
              }`}
            >
              {rotulo}
            </button>
          ))}
          {(['todos', 'Raven', 'Mercurio', 'Marcus'] as const).map((ag) => (
            <button
              key={ag}
              type="button"
              onClick={() => {
                setAgente(ag)
                setLimite(6)
              }}
              className={`rounded-full border px-2 py-0.5 transition ${
                agente === ag
                  ? 'border-accent2 bg-accent2/15 font-semibold text-accent2'
                  : 'border-line bg-bg text-muted hover:text-txt'
              }`}
            >
              {ag === 'todos' ? 'Todos' : ag === 'Mercurio' ? 'Mercúrio' : ag}
            </button>
          ))}
        </div>
      </div>

      {/* Estado ao vivo dos Agentes (dinâmico do /muse/index) */}
      <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {[
          { nome: 'Raven', cor: 'text-accent2', p: placarRaven, meta: metaRaven, qPend: pendQuestRaven },
          { nome: 'Mercúrio', cor: 'text-accent', p: placarMerc, meta: metaMerc, qPend: pendQuestMerc },
        ].map(({ nome, cor, p, meta, qPend }) => {
          const estouradas = p?.sla?.estouradas ?? 0
          const abertas = p?.abertas ?? 0
          const estado = estouradas > 0
            ? `Atraso SLA (${estouradas})`
            : abertas >= 4 || qPend >= 10
              ? `Carregado · ${abertas} abertas`
              : abertas > 0
                ? `Em missão · ${abertas} aberta(s)`
                : 'Livre · fila zerada'
          return (
            <div key={nome} className="rounded-[8px] border border-line bg-bg/85 p-2 text-[10px]">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className={`font-semibold ${cor}`}>
                  {nome} · {estado}
                </span>
                <span className="font-mono text-txt">
                  {p?.concluidas ?? 0}✓ · {abertas} abertas · {p?.combo ?? 1}x
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-muted">
                <span>
                  SLA: <b className="text-ok">{p?.sla?.no_prazo ?? 0} no prazo</b> /{' '}
                  <b className={estouradas > 0 ? 'text-err' : 'text-txt'}>{estouradas} estouradas</b>
                </span>
                <span>Quest: <b className="text-txt">{qPend} pendentes</b> (Marcus: {pendQuestMarcus})</span>
              </div>
              {meta && (
                <div className="mt-1 truncate border-t border-line/40 pt-1 text-[9.5px] text-accent">
                  Meta do turno: {meta.assunto} (+{meta.recompensa_xp} XP{meta.prazo_em ? ` · até ${meta.prazo_em.slice(11, 16)}` : ''})
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Trilha visual Infográfico: Missões -> Conquistas/Insígnias -> Buffs */}
      <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-[8px] border border-line bg-bg/80 p-2">
          <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-accent">
            <span>1. MISSÕES DA QUEST</span>
            <span>{pctQuest}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-panel">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pctQuest}%` }} />
          </div>
          <div className="mt-1 text-[10px] text-muted">
            {pecas.length} peças mapeadas com #ID no Palácio
          </div>
        </div>

        <div className="rounded-[8px] border border-line bg-bg/80 p-2">
          <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-accent2">
            <Award size={11} />
            <span>2. CONQUISTAS &amp; INSÍGNIAS (+50 XP)</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {insignias.map((ins) => (
              <span
                key={ins.codigo}
                title={ins.criterio}
                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9.5px] ${
                  ins.desbloqueada
                    ? 'border-ok/40 bg-ok/15 text-ok'
                    : 'border-line bg-panel text-muted'
                }`}
              >
                <CheckCircle2 size={9} />
                {ins.nome}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-[8px] border border-line bg-bg/80 p-2">
          <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-accent">
            <Flame size={11} />
            <span>3. BUFFS ATIVOS (REGISTRO)</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {buffs.filter((b) => b.ativo).map((b) => (
              <span
                key={b.codigo}
                title={b.efeito}
                className="inline-flex items-center gap-1 rounded border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[9.5px] text-accent"
              >
                <Sparkles size={9} />
                {b.nome}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Cards de Missão (#ID) paginados */}
      {filtradas.length === 0 ? (
        <p className="py-2 text-center text-[10.5px] text-muted">
          Nenhuma peça neste filtro.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {filtradas.slice(0, limite).map((p) => {
              const dono = donoDaPeca(p)
              const estado = p.estado || 'planejado'
              return (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-1 rounded-[8px] border border-line bg-bg/75 px-2.5 py-1.5"
                >
                  <div className="flex items-center justify-between gap-1.5 text-[10px]">
                    <span className="font-mono font-semibold text-accent">
                      #{p.palacio_id ?? p.id}
                    </span>
                    <span className="text-muted">
                      {p.dia ? p.dia.slice(5).split('-').reverse().join('/') : '—'} · {p.formato}
                    </span>
                    <span className={`rounded border px-1.5 py-0.2 text-[9px] ${COR_ESTADO[estado] ?? COR_ESTADO.planejado}`}>
                      {estado}
                    </span>
                  </div>
                  <div className="line-clamp-2 text-[10.5px] font-medium text-txt" title={p.titulo}>
                    {p.titulo}
                  </div>
                  <div className="flex items-center justify-between text-[9.5px] text-muted">
                    <span>Dono: <b className="text-txt">{dono}</b></span>
                    <span>{p.foto ? 'arte anexada' : 'sem foto'}</span>
                  </div>
                </div>
              )
            })}
          </div>
          {filtradas.length > limite && (
            <button
              type="button"
              onClick={() => setLimite((n) => n + 6)}
              className="mt-2 text-[10.5px] font-medium text-accent hover:underline"
            >
              Ver mais missões ({filtradas.length - limite} restantes)
            </button>
          )}
        </>
      )}
    </div>
  )
}
