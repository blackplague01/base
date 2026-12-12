/**
 * Página em pulso do Goblin (Fase 1, item 4 do portão): batimento e diff,
 * emergências do pulso por via, mapa ZPD por tema, lacunas/correções do hub
 * e histórico de ciclos. Plano: goblin/PAGINA-PULSO-PLANO.md.
 */
import { useQuery } from '@tanstack/react-query'
import { get } from '../../lib/api'
import { MalhaConteudos } from './MalhaConteudos'

type PulsoResp = {
  quando?: string
  batidas?: number
  diff?: string
  duracao_s?: number
  estimado_s?: number
  lacuna_tempo?: string
  travessia?: string
  emergencias_pulso?: Record<string, number>
  a_correr?: number
  ultima_pergunta?: string
}

type Lacuna = { pergunta: string; motivo?: string; quando?: string }
type Correcao = { correcao: string; resposta_anterior?: string; quando?: string }
type LacunasResp = { lacunas?: Lacuna[]; correcoes?: Correcao[] }

type Ciclo = {
  data?: string
  ciclo?: string
  total?: number
  ok?: number
  fronteiras?: number | null
  erros_tempo?: number
  lacunas_infiltradas?: number
  nota?: string
}

const ZPD: Array<{ tema: string; zona: string; prova: string }> = [
  { tema: 'Quem é quem', zona: 'Sozinho', prova: 'identidade/função locais verificadas (ciclo de 100)' },
  { tema: 'Widget', zona: 'Sozinho', prova: 'saudação/conversa/estado/som locais ao vivo' },
  { tema: 'Fluxo e placar', zona: 'Sozinho', prova: 'fluxo e placar locais com números certos' },
  { tema: 'Arranque e portas', zona: 'Com andaime', prova: 'acerta com excerto; sem intenção local própria' },
  { tema: 'Ponte e chamados', zona: 'Com andaime', prova: 'acerta com excerto; local só lista abertos' },
  { tema: 'Consola e Admin', zona: 'Com andaime', prova: 'acerta com excerto; sem intenção local' },
  { tema: 'Palco e matrizes', zona: 'Com andaime', prova: 'post/campanha/story locais + camadas com excerto' },
  { tema: 'Agenda e sessões', zona: 'Com andaime', prova: 'contagens locais; detalhe de sessão via retrato' },
  { tema: 'Clientes e financeiro', zona: 'Com andaime', prova: 'fluxo local genérico; saldos via retrato' },
  { tema: 'Segurança e verdade', zona: 'Com andaime', prova: 'boas práticas via provider; local só a regra do não-consta' },
]

const PORTAO: Array<{ item: string; estado: string }> = [
  { item: 'Batida automática da tela (~30s)', estado: 'Feita' },
  { item: 'Travessia estimada por batida', estado: 'Feita' },
  { item: 'Emergência do pulso em todas as vias', estado: 'Feita' },
  { item: 'Diff visível na view', estado: 'Feita (esta página)' },
  { item: 'Reconferência dos 55 inconclusivos', estado: 'Em curso' },
  { item: 'Bateria final da Fase 1', estado: 'Pendente' },
]

const VIAS: Array<{ chave: string; rotulo: string }> = [
  { chave: 'sem_binario', rotulo: 'Sem binário' },
  { chave: 'lancamento', rotulo: 'Falha ao lançar' },
  { chave: 'timeout', rotulo: 'Timeout do provider' },
  { chave: 'cota_modelo', rotulo: 'Cota/modelo' },
  { chave: 'sem_texto', rotulo: 'Sem texto' },
]

function Titulo({ children }: { children: string }) {
  return <h3 className="mb-1.5 text-[12px] font-semibold text-txt">{children}</h3>
}

export function PulsoGoblin() {
  const pulsoQ = useQuery({
    queryKey: ['auditor-pulso'],
    queryFn: () => get<PulsoResp>('/auditor/pulso?forcar=1'),
    refetchInterval: 30_000,
  })
  const lacunasQ = useQuery({
    queryKey: ['auditor-lacunas-pulso'],
    queryFn: () => get<LacunasResp>('/auditor/lacunas'),
  })
  const ciclosQ = useQuery({
    queryKey: ['auditor-ciclos'],
    queryFn: () => get<{ ciclos?: Ciclo[] }>('/auditor/ciclos'),
  })

  const pulso = pulsoQ.data
  const lacunas = lacunasQ.data?.lacunas || []
  const correcoes = lacunasQ.data?.correcoes || []
  const ciclos = ciclosQ.data?.ciclos || []
  const totalEmerg = Object.values(pulso?.emergencias_pulso || {}).reduce((a, b) => a + b, 0)

  return (
    <div className="space-y-4 text-[12px] text-muted">
      <section>
        <Titulo>Batimento</Titulo>
        {pulsoQ.isPending ? (
          <p>A bater o pulso…</p>
        ) : pulsoQ.isError ? (
          <p className="text-err">Hub sem pulso — tenta recarregar.</p>
        ) : (
          <>
            <p>
              Batida <span className="font-semibold text-txt">#{pulso?.batidas ?? 0}</span> ·{' '}
              {pulso?.quando || 'sem registo'} · travessia {pulso?.duracao_s ?? 0}s de{' '}
              {pulso?.estimado_s ?? 0}s estimados
            </p>
            {pulso?.travessia ? <p className="mt-1">{pulso.travessia}</p> : null}
            {pulso?.lacuna_tempo ? (
              <p className="mt-1 font-semibold text-warn">{pulso.lacuna_tempo}</p>
            ) : null}
            {(pulso?.a_correr ?? 0) > 0 ? (
              <p className="mt-1 font-semibold text-warn">
                A processar agora: “{pulso?.ultima_pergunta || '…'}”
              </p>
            ) : null}
            <p className="mt-2 whitespace-pre-wrap rounded-[8px] border border-line bg-panel2 p-2">
              Diff: {pulso?.diff || 'sem mudanças face à batida anterior'}
            </p>
          </>
        )}
      </section>

      <section>
        <Titulo>Teia Viva do Goblin — malha de conteúdos</Titulo>
        <MalhaConteudos />
      </section>

      <section>
        <Titulo>Emergências do pulso (respostas formadas só do retrato quente)</Titulo>
        <div className="flex flex-wrap gap-1.5">
          {VIAS.map((v) => (
            <span key={v.chave} className="rounded-full border border-line bg-panel2 px-2 py-0.5">
              {v.rotulo}: <span className="font-semibold text-txt">{pulso?.emergencias_pulso?.[v.chave] ?? 0}</span>
            </span>
          ))}
          <span className="rounded-full border border-accent/50 bg-accent/10 px-2 py-0.5 font-semibold text-accent">
            total {totalEmerg}
          </span>
        </div>
      </section>

      <section>
        <Titulo>Mapa de ZPD por tema</Titulo>
        <ul className="space-y-1">
          {ZPD.map((z) => (
            <li key={z.tema} className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-semibold text-txt">{z.tema}</span>
              <span className={z.zona === 'Sozinho' ? 'font-semibold text-emerald-300' : 'text-warn'}>{z.zona}</span>
              <span>— {z.prova}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <Titulo>Lacunas registadas (do widget para o hub)</Titulo>
        {lacunas.length ? (
          <ul className="space-y-1">
            {lacunas.slice(0, 8).map((l, i) => (
              <li key={i}>
                <span className="text-txt">{l.pergunta}</span>
                {l.motivo ? <span> — {l.motivo}</span> : null}
                {l.quando ? <span className="opacity-70"> ({l.quando})</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhuma lacuna registada no hub ainda.</p>
        )}
      </section>

      <section>
        <Titulo>Correções do Marcus/Raven registadas</Titulo>
        {correcoes.length ? (
          <ul className="space-y-1">
            {correcoes.slice(0, 8).map((c, i) => (
              <li key={i}>
                <span className="text-txt">{c.correcao}</span>
                {c.resposta_anterior ? <span className="opacity-70"> ← “{c.resposta_anterior.slice(0, 90)}…”</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhuma correção registada no hub ainda.</p>
        )}
      </section>

      <section>
        <Titulo>Ciclos de destilação</Titulo>
        {ciclos.length ? (
          <ul className="space-y-1">
            {ciclos.slice(-8).map((c, i) => (
              <li key={i}>
                <span className="text-txt">{c.ciclo}</span> — {c.ok ?? '?'}/{c.total ?? '?'} ok
                {c.erros_tempo != null ? ` · ${c.erros_tempo} erros de tempo` : ''}
                {c.lacunas_infiltradas ? ` · ${c.lacunas_infiltradas} lacunas infiltradas` : ''}
              </li>
            ))}
          </ul>
        ) : (
          <p>Sem ciclos registados ainda.</p>
        )}
      </section>

      <section>
        <Titulo>Portão da Fase 1 (Bancada do Pulso)</Titulo>
        <ul className="space-y-1">
          {PORTAO.map((p) => (
            <li key={p.item}>
              <span className={p.estado.startsWith('Feita') ? 'font-semibold text-emerald-300' : 'text-warn'}>
                {p.estado}
              </span>{' '}
              — {p.item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
