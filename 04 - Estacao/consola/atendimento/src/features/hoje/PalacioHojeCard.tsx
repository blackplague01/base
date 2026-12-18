import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Crown,
  Eye,
  Feather,
  Layers,
  Link2,
  Lock,
  Moon,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { hoje } from '../../lib/format'
import { navegar } from '../../shell/useRota'
import type { ChamadoAbertoResumo, PalacioAuditoria, PalacioChamados24h, PalacioDia, PalacioEmergencia, PalacioItem } from '../../types/api'
import { get, post } from '../../lib/api'
import { assinarSomPainel, definirSomPainel, somPainelAtivo, tocarSomSinoGoblin } from '../../lib/somPainel'
import { contarPlacar, itemN, listarIdsCompacto, sortearSemRepetir } from './respostaLocal'
import { GoblinEstrelinhasBar, type GoblinEstrelinhasDados } from './GoblinEstrelinhasBar'
import { MarkdownSimples } from './MarkdownSimples'
import {
  useAddPalacio,
  useFecharPalacio,
  useFeitoPalacio,
  useReabrirPalacio,
  useUpdatePalacio,
} from '../agenda/usePalacio'

function somarDias(baseIso: string, dias: number): string {
  const [y, m, d] = baseIso.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, (d || 1) + dias)
  const ano = dt.getFullYear()
  const mes = String(dt.getMonth() + 1).padStart(2, '0')
  const dia = String(dt.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

type EstadoGoblin = 'online' | 'pensando' | 'erro' | 'silenciado'

/** Intervalo entre lembretes sonoros enquanto houver urgentes por resolver. */
const REPETE_ALERTA_MS = 60_000

/** Fase 1 do pulso: a tela bate de ~30s em ~30s (zero-token) para o retrato
 * quente estar sempre formado; o diff da batida aparece no rodape. */
const PULSO_INTERVALO_MS = 30_000

const ESTADO_COR: Record<EstadoGoblin, string> = {
  online: 'bg-emerald-400',
  pensando: 'bg-accent animate-pulse',
  erro: 'bg-err',
  silenciado: 'bg-muted',
}

const ESTADO_ROTULO: Record<EstadoGoblin, string> = {
  online: 'online',
  pensando: 'a pensar',
  erro: 'erro na última resposta',
  silenciado: 'aviso sonoro desligado',
}

/**
 * Todas as frases do widget num sitio so: para mudar um texto (alerta,
 * recados, erros, legendas), edita-se aqui — o resto do ficheiro so chama
 * estas funcoes/constantes. Os dois formatos de relatorio (bolha de thread e
 * comentario do topo) partilham os mesmos formatadores.
 *
 * Erros e pausas longas tem VARIAS frases possiveis (personalidade do Goblin):
 * a escolhida e sorteada por episodio — nunca a mesma voz mecanica a repetir.
 */
const escolher = <T,>(opcoes: readonly T[]): T =>
  opcoes[Math.floor(Math.random() * opcoes.length)]
const MSG = {
  aCarregar: 'A carregar a auditoria do Palácio…',
  semLigacaoVariantes: [
    'Sem ligação ao hub — o vigia está em pausa; volto a tentar a cada 30 s.',
    'Perdi o fio do hub — vigia em pausa; retento a cada 30 s.',
    'Hub mudo, vigia cego — tento de novo a cada 30 s.',
  ],
  semLigacaoTitulo: 'Goblin sem ligação ao hub',
  semLigacaoBannerVariantes: [
    'Não consigo vigiar agora — volto a tentar a cada 30 s.',
    'Sem fio ao hub — a retentar já já.',
    'Vigia cego por instantes — a retentar.',
  ],
  subtituloChat: 'Vigia publicações e chamados abertos — comenta aqui, eu respondo.',
  subtituloBanner:
    'Vigia publicações postadas/não postadas e chamados abertos — avisa com som e sinal visual.',
  tituloUrgencias: 'Urgências publicações',
  aberturasAlerta: ['Atenção, Marcus —', 'Vigia atento:', 'Olho aberto, Marcus:', 'A registar:'],
  aberturasSaudacao: ['Olá, Marcus.', 'Marcus — aqui estou.', 'Vigia presente.'],
  conversaBemVariantes: [
    'Tudo vigiado por aqui, Marcus.',
    'Na vigia, como sempre — nada escapou.',
    'Tudo sob olho, Marcus.',
  ],
  lacunaAnotadaVariantes: [
    'Esgotei o que sei sem gastar provider — anotei esta lacuna para me ensinarem.',
    'Aqui o meu saber local acabou; registei a pergunta como lacuna para ensino.',
  ],
  aEscreverVariantes: [
    'Goblin a escrever…',
    'Goblin a farejar as publicações…',
    'Goblin a contar atrasadas…',
    'Goblin de olho nas datas…',
  ],
  placeholder: 'Responder ao Goblin…',
  rodape: 'As tuas respostas ficam guardadas no Palácio de hoje. /clear limpa · /oi lista atualizada · perguntas simples respondem local, sem gastar o provider.',
  aindaAPensarVariantes: [
    'Ainda a pensar — pergunta de novo daqui a pouco.',
    'Demoro, mas não fujo: pergunta outra vez daqui a pouco.',
    'A minha resposta enrolou-se — pergunta de novo daqui a pouco.',
  ],
  naoContactouVariantes: [
    'Não consegui contactar o Goblin agora.',
    'Perdi o rasto do Goblin — não consegui contactar agora.',
    'O Goblin não atendeu — tenta outra vez daqui a pouco.',
  ],
  naoRespondeu: (erro: string) =>
    escolher([
      `Não consegui responder agora (${erro}).`,
      `Tropecei a responder (${erro}). Tenta outra vez.`,
      `A resposta escapou-me (${erro}). Pergunta de novo.`,
    ]),
  provedorTitulo: 'Provider do Goblin com erro',
  provedorFalhou: (modelo: string, erro: string) =>
    `Provider ${modelo} falhou por último (${erro}) — testa em Sistema → Ajustes.`,
  formatarAlerta: (ids: string[], postadas: number, total: number) =>
    `Atenção: ${ids.map((id) => `#${id}`).join(', ')} ${ids.length === 1 ? 'está' : 'estão'} sem postar — ${postadas}/${total} postadas.`,
  formatarTudoEmDia: (postadas: number, total: number) =>
    `Tudo em dia: ${postadas}/${total} publicações postadas, sem urgências.`,
  publicacoesEmDia: (postadas: number, total: number) =>
    `Publicações em dia: ${postadas}/${total} postadas.`,
  formatarTarefasAtrasadas: (
    itens: Array<{ id: number; dia: string; texto: string }>,
    limite?: number,
  ) => {
    const mostradas = limite ? itens.slice(0, limite) : itens
    const base = `Tarefas atrasadas: ${mostradas
      .map((t) => `#${t.id} (${t.dia} ${t.texto.length > 48 ? `${t.texto.slice(0, 48)}…` : t.texto})`)
      .join(', ')}.`
    return limite && itens.length > limite
      ? `${base} E mais ${itens.length - limite} (detalhe completo no /oi).`
      : base
  },
  formatarAtrasadasCurado: (itens: Array<{ id: number; dia: string; texto: string; dono_vez?: string }>) => {
    if (!itens.length) return 'Nenhuma tarefa atrasada aberta.'
    const porDono = new Map<string, typeof itens>()
    for (const it of itens) {
      const d = (it.dono_vez || '').trim() || 'sem dono'
      porDono.set(d, [...(porDono.get(d) || []), it])
    }
    const ordem = ['Marcus', 'Raven', 'Mercurio', 'sem dono']
    const grupos = ordem
      .map((d) => {
        const g = porDono.get(d)
        return g?.length ? `${d}: ${g.length} (mais antiga #${g[0].id} ${g[0].dia})` : ''
      })
      .filter(Boolean)
      .join(' · ')
    const topo = itens
      .slice(0, 3)
      .map((t) => `#${t.id} ${t.texto.length > 36 ? `${t.texto.slice(0, 36)}…` : t.texto}`)
      .join('; ')
    return `Atrasadas curadas (${itens.length} no radar): ${topo}. Por dono: ${grupos}. Detalhe completo no /oi.`
  },
  formatarChamadosAbertos: (
    itens: Array<{ id: string; assunto: string; ultimo_de: string; ultimo_quando: string; para: string }>,
  ) => {
    if (!itens.length) return 'Nenhum chamado aberto neste recorte.'
    const dataFmt = (iso: string) => {
      const d = new Date(iso)
      return Number.isNaN(d.getTime())
        ? iso
        : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    }
    return `Chamados abertos neste recorte (${itens.length}, canal conferido agora): ${itens
      .map((c) => `${c.assunto} — último @${c.ultimo_de} ${dataFmt(c.ultimo_quando)}, para ${c.para} [\`${c.id}\`]`)
      .join(' | ')}`
  },
  formatarEmergencias: (itens: PalacioEmergencia[]) => {
    const rotulo: Record<string, string> = { foto48: 'foto ≤48h', sinal: 'sinal parado', mesa: 'Mesa vencida' }
    const porTipo = new Map<string, PalacioEmergencia[]>()
    for (const e of itens) porTipo.set(e.kind, [...(porTipo.get(e.kind) ?? []), e])
    const partes = [...porTipo.entries()].map(([k, arr]) => {
      const ids = arr.map((x) => (x.id != null ? `#${x.id}` : '')).filter(Boolean).slice(0, 4)
      return `${arr.length} ${rotulo[k] || k}${ids.length ? ` (${ids.join(', ')})` : ''}`
    })
    return `Emergências (${itens.length}): ${partes.join(' · ')}. Detalhe sem parede na Mesa/Clientes.`
  },
}

/** Relatorio completo do /oi: secoes em Markdown limpo (publicacoes, tarefas, chamados, emergencias, acervo). */
function formatarListaDetalhada(
  aud: PalacioAuditoria,
  tarefasAtrasadas: PalacioItem[] = [],
  chamadosAbertos: ChamadoAbertoResumo[] = [],
  emergencias: PalacioEmergencia[] = [],
): string {
  const diaFmt = (iso: string) => {
    const p = iso.split('-')
    return p.length === 3 ? `${p[2]}/${p[1]}` : iso
  }
  const linhaPub = (item: PalacioItem) => {
    const partes = [`**#${item.id}**`, diaFmt(item.dia)]
    if (item.formato) partes.push(item.formato)
    if (item.hora) partes.push(item.hora)
    if (item.texto) partes.push(item.texto.length > 60 ? `${item.texto.slice(0, 60)}…` : item.texto)
    const estado =
      item.estado_prazo === 'atrasado'
        ? `atrasada há ${item.dias_atraso}d`
        : item.estado_prazo === 'vence_hoje'
          ? 'vence hoje'
          : item.estado_post || item.estado_prazo
    return `- ${partes.join(' · ')} — _${estado}_, ${item.foto ? 'com foto' : 'sem foto'}`
  }
  const linhaTarefa = (item: PalacioItem) => {
    const dono = item.dono_vez || 'sem dono'
    const titulo = item.texto.length > 56 ? `${item.texto.slice(0, 56)}…` : item.texto
    const atraso = item.dias_atraso ? `atrasada há ${item.dias_atraso}d` : 'atrasada'
    return `- **#${item.id}** · ${diaFmt(item.dia)} · \`${dono}\` — ${titulo} _(${atraso})_`
  }
  const dataFmt = (iso: string) => {
    const d = new Date(iso)
    return Number.isNaN(d.getTime())
      ? iso
      : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  }

  const secoes: string[] = [
    `### Palácio agora (${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}) · \`${aud.postadas}/${aud.total}\` publicações postadas`,
  ]

  const blocoPubs: string[] = ['#### Publicações']
  if (aud.vencidas.length) {
    blocoPubs.push(`- **Vencidas (${aud.vencidas.length}):**`, ...aud.vencidas.map(linhaPub))
  }
  if (aud.hoje_nao_postadas.length) {
    blocoPubs.push(`- **Para hoje (${aud.hoje_nao_postadas.length}):**`, ...aud.hoje_nao_postadas.map(linhaPub))
  }
  if (!aud.vencidas.length && !aud.hoje_nao_postadas.length && aud.urgentes.length) {
    blocoPubs.push(...aud.urgentes.map(linhaPub))
  }
  if (!aud.urgentes.length) {
    blocoPubs.push('- Em dia: sem urgências de publicação.')
  }
  secoes.push(blocoPubs.join('\n'))

  if (tarefasAtrasadas.length) {
    secoes.push([`#### Tarefas atrasadas (${tarefasAtrasadas.length})`, ...tarefasAtrasadas.map(linhaTarefa)].join('\n'))
  }

  if (chamadosAbertos.length) {
    const itensCh = chamadosAbertos.map(
      (c) => `- ${c.assunto} — @${c.ultimo_de} ${dataFmt(c.ultimo_quando)} → **${c.para}** \`${c.id}\``,
    )
    secoes.push([`#### Chamados abertos (${chamadosAbertos.length})`, ...itensCh].join('\n'))
  } else {
    secoes.push('#### Chamados abertos\n- Nenhum chamado aberto neste recorte.')
  }

  if (emergencias.length) {
    const rotulo: Record<string, string> = { foto48: 'Foto ≤48h', sinal: 'Sinal parado', mesa: 'Mesa vencida' }
    const porTipo = new Map<string, PalacioEmergencia[]>()
    for (const e of emergencias) porTipo.set(e.kind, [...(porTipo.get(e.kind) ?? []), e])
    const itensEm = [...porTipo.entries()].map(([k, arr]) => {
      const ids = arr.map((x) => (x.id != null ? `#${x.id}` : '')).filter(Boolean).slice(0, 6)
      return `- **${rotulo[k] || k} (${arr.length})**${ids.length ? `: ${ids.join(', ')}` : ''}`
    })
    secoes.push([`#### Emergências (${emergencias.length})`, ...itensEm].join('\n'))
  }

  const extras: string[] = []
  if (aud.futuras_sem_foto.length) {
    extras.push(`- **Futuras sem foto (${aud.futuras_sem_foto.length}):** ${listarIdsCompacto(aud.futuras_sem_foto)}`)
  }
  if (aud.fora_campanha.length) {
    extras.push(`- **Fora da campanha:** ${listarIdsCompacto(aud.fora_campanha)}`)
  }
  if (aud.inconsistencias.length) {
    extras.push(`- **Inconsistências:** ${aud.inconsistencias.join('; ')}`)
  }
  if (extras.length) {
    secoes.push(['#### Acervo e consistência', ...extras].join('\n'))
  }

  return secoes.join('\n\n')
}

/**
 * Avatar do Goblin. A arte é traço preto sobre transparente, por isso vive
 * sempre sobre a placa de papel mineral (#ded8cc) — nunca direto no painel,
 * onde o traço desapareceria no tema escuro. A placa não depende do tema.
 */
function AvatarGoblin({
  tamanho,
  estado,
  rotulo,
  animacao,
  chamadas,
}: {
  tamanho: 'grande' | 'pequeno'
  estado: EstadoGoblin
  /** Texto do estado quando difere do rotulo padrao (ex.: sem ligacao ao hub). */
  rotulo?: string
  /** MVP Goblin animado por estado (spec c482a3e + adendo 12/12): video
   * MP4 por cima do poster estatico; sem ficheiro ou com reduzir-movimento
   * fica a imagem. 'lacuna'/'aprendido' sao slots prontos para o pack 2. */
  animacao?: 'observando' | 'inquieto' | 'bravo' | 'frenesi' | 'patch' | 'sino' | 'lacuna' | 'aprendido' | 'reaberto'
  /** Total de chamadas pendentes no sino (numero junto ao avatar). */
  chamadas?: number
}) {
  const [semArte, setSemArte] = useState(false)
  const [videoOk, setVideoOk] = useState(false)
  const base = import.meta.env.BASE_URL || '/atendimento/'
  const dimensao = tamanho === 'grande' ? 'h-24 w-24' : 'h-8 w-8'
  const ponto = tamanho === 'grande' ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5'
  const reduzMovimento =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const rotuloAnimacao =
    animacao === 'reaberto'
      ? ' · reaberto (regressão)'
      : animacao === 'frenesi'
      ? ' · frenesi'
      : animacao === 'inquieto'
        ? ' · inquieto'
        : animacao === 'bravo'
          ? ' · bravo (emergência)'
          : animacao === 'patch'
        ? ' · patch pendente'
        : animacao === 'sino'
          ? ' · sino @Marcus'
          : animacao === 'lacuna'
            ? ' · lacuna'
            : animacao === 'aprendido'
              ? ' · aprendido'
              : ''
  // Cara focalizada no circulo; no frenesi desce um pouco o enquadramento
  // para o gesto do corpo nao ficar cortado fora do circulo.
  const focoAnimacao = animacao === 'frenesi' ? '50% 35%' : '50% 18%'
  // Estado persistente (Marcus, 15/12): o número de chamadas no sino serve
  // como contador de nível — enquanto a contagem se mantém na faixa, o gesto
  // do estado fica em loop; só desce de faixa quando a contagem desce (o pai
  // remonta com a nova animação a cada batida do pulso). Sem contagem/estado,
  // fica o poster. Nada de gesto de 1x com queda para idle enquanto o estado
  // continua a valer.
  const [idleAtivo, setIdleAtivo] = useState(false)
  const [quartaAtiva, setQuartaAtiva] = useState(false)
  useEffect(() => {
    setIdleAtivo(false)
    setQuartaAtiva(false)
    setVideoOk(false)
    if (reduzMovimento || !animacao) return
    const timer = window.setInterval(() => {
      setIdleAtivo((prev) => !prev)
    }, 14000)
    return () => window.clearInterval(timer)
  }, [animacao, reduzMovimento])
  useEffect(() => {
    if (!idleAtivo || reduzMovimento) return
    const ciclo = window.setInterval(() => {
      setQuartaAtiva(true)
      window.setTimeout(() => setQuartaAtiva(false), 4000)
    }, 45000)
    return () => window.clearInterval(ciclo)
  }, [idleAtivo, reduzMovimento])
  const ehEstadoAnim =
    animacao === 'observando' || animacao === 'inquieto' || animacao === 'bravo' || animacao === 'frenesi' || animacao === 'reaberto'
  const nomeFicheiroAnim = idleAtivo && ehEstadoAnim
    ? 'goblin-idle-arcado-osso'
    : animacao === 'reaberto'
      ? 'goblin-reaberto'
      : animacao === 'frenesi' || (chamadas ?? 0) > 0
        ? 'goblin-sino-frenetico'
        : animacao
          ? `goblin-${animacao}`
          : ''
  useEffect(() => {
    if (tamanho === 'grande' && nomeFicheiroAnim === 'goblin-sino-frenetico') {
      const t = window.setTimeout(() => {
        tocarSomSinoGoblin()
      }, 450)
      return () => window.clearTimeout(t)
    }
  }, [tamanho, nomeFicheiroAnim])
  const descTooltipAnim =
    nomeFicheiroAnim === 'goblin-reaberto'
      ? 'Reaberto — regressão: fechado voltou a aberto e a vigia reacende.'
      : nomeFicheiroAnim === 'goblin-sino-frenetico'
      ? `Sino frenético — ${chamadas ?? 0} chamada(s) pendente(s) no sino do Palácio.`
      : nomeFicheiroAnim === 'goblin-quarta-parede'
        ? 'Quarta parede — o Goblin olha direto para você na tocaia.'
        : nomeFicheiroAnim === 'goblin-idle-arcado-osso'
          ? 'Vigília calma — aguardando a próxima batida do pulso.'
          : nomeFicheiroAnim === 'goblin-bravo'
            ? 'Bravo — pendências ou atrasos acumulados pedindo atenção.'
            : nomeFicheiroAnim === 'goblin-inquieto'
              ? 'Inquieto — movimento no radar de pendências.'
              : 'Observando — vigia ativo acompanhando o pulso do Palácio.'
  return (
    <div
      className={`group/av relative ${dimensao} shrink-0`}
      role="img"
      aria-label={`Goblin — ${rotulo ?? ESTADO_ROTULO[estado]}${rotuloAnimacao}`}
    >
      <div className="pointer-events-none absolute left-1/2 top-full z-40 mt-1.5 w-52 -translate-x-1/2 rounded-[8px] border border-[#c9a227]/60 bg-[#0c0d13]/95 px-2.5 py-1.5 text-left opacity-0 shadow-xl backdrop-blur transition-opacity duration-150 group-hover/av:opacity-100">
        <div className="text-[10.5px] font-bold text-[#c9a227]">
          {rotulo ?? ESTADO_ROTULO[estado]}{rotuloAnimacao}
        </div>
        <div className="mt-0.5 text-[10px] leading-snug text-txt/90">{descTooltipAnim}</div>
      </div>
      <div
        className={`relative h-full w-full overflow-hidden rounded-full border border-accent/60 bg-[#ded8cc] ${
          animacao === 'frenesi' ? 'ring-2 ring-err animate-pulse' : ''
        }`}
      >
        {semArte ? (
          <span className="flex h-full w-full items-center justify-center text-[#1c212b]">
            <ShieldCheck size={tamanho === 'grande' ? 28 : 16} />
          </span>
        ) : (
          <img
            src={`${base}avatars/goblin.png`}
            alt=""
            style={{ objectPosition: focoAnimacao }}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
            onError={() => setSemArte(true)}
          />
        )}
        {!semArte && animacao && !reduzMovimento ? (
          <video
            key={`${animacao}-${idleAtivo ? 'idle' : quartaAtiva ? 'quarta' : 'estado'}`}
            style={{ objectPosition: focoAnimacao }}
            className={`absolute inset-0 h-full w-full object-cover ${videoOk ? '' : 'opacity-0'}`}
            src={`${base}avatars/${nomeFicheiroAnim}.mp4`}
            poster={`${base}avatars/goblin.png`}
            autoPlay
            muted
            loop={ehEstadoAnim}
            playsInline
            preload="metadata"
            aria-hidden="true"
            onCanPlay={() => setVideoOk(true)}
            onError={() => setVideoOk(false)}
          />
        ) : null}
      </div>
      {chamadas != null && chamadas > 0 ? (
        <span
          className="absolute -bottom-1 -right-1 z-20 rounded-full bg-err px-1 text-[9px] font-bold leading-tight text-white tabular-nums"
          title={`${chamadas} chamadas pendentes no sino`}
        >
          {chamadas}
        </span>
      ) : null}
      <span
        aria-hidden="true"
        className={`absolute -right-0.5 -top-0.5 rounded-full border-2 border-panel ${ponto} ${ESTADO_COR[estado]}`}
        title={ESTADO_ROTULO[estado]}
      />
    </div>
  )
}

function GoblinTextoDigitado({ texto, animar }: { texto: string; animar: boolean }) {
  const [visivel, setVisivel] = useState(() => (animar ? 0 : texto.length))

  useEffect(() => {
    if (!animar) {
      setVisivel(texto.length)
      return
    }
    setVisivel(0)
    const passo = texto.length > 260 ? 3 : 2
    const timer = window.setInterval(() => {
      setVisivel((prev) => {
        const prox = prev + passo
        if (prox >= texto.length) {
          window.clearInterval(timer)
          return texto.length
        }
        return prox
      })
    }, 24)
    return () => window.clearInterval(timer)
  }, [texto, animar])

  return <MarkdownSimples texto={visivel >= texto.length ? texto : texto.slice(0, visivel)} />
}

export function PalacioHojeCard({
  dia,
  obrigacoes,
  tarefas,
  auditoria,
  atrasadas,
  recentes,
  chamadosAbertos,
  governanca,
  emergencias,
  chamados24h,
  erroLigacao,
  agente,
  compacto,
  ocultarBannerGoblin,
  ocultarFecho,
}: {
  dia?: PalacioDia
  obrigacoes: PalacioItem[]
  tarefas: PalacioItem[]
  auditoria?: PalacioAuditoria
  atrasadas?: PalacioItem[]
  recentes?: PalacioItem[]
  chamadosAbertos?: ChamadoAbertoResumo[]
  governanca?: { Marcus: number; Raven: number; Mercurio: number }
  emergencias?: PalacioEmergencia[]
  chamados24h?: PalacioChamados24h
  /** Query do Palácio em erro (hub desligado): o vigia avisa em vez de carregar para sempre. */
  erroLigacao?: boolean
  agente?: boolean
  compacto?: boolean
  ocultarBannerGoblin?: boolean
  ocultarFecho?: boolean
}) {
  const marcarFeito = useFeitoPalacio()
  const atualizar = useUpdatePalacio()
  const adicionar = useAddPalacio()
  const fecharDia = useFecharPalacio()
  const reabrirDia = useReabrirPalacio()

  const [novoTexto, setNovoTexto] = useState('')
  const [novaHora, setNovaHora] = useState('')
  const [mostraForm, setMostraForm] = useState(false)
  const [mostraFeitos, setMostraFeitos] = useState(false)
  const [notaFecho, setNotaFecho] = useState('')
  const [confirmarFecho, setConfirmarFecho] = useState(false)
  const [subDraft, setSubDraft] = useState<Record<number, string>>({})
  const [subAberta, setSubAberta] = useState<number | null>(null)
  const [somLigado, setSomLigado] = useState(() => somPainelAtivo())
  useEffect(() => assinarSomPainel(setSomLigado), [])
  const [fraseSemLigacao] = useState(() => escolher(MSG.semLigacaoVariantes))
  const [fraseSemLigacaoBanner] = useState(() => escolher(MSG.semLigacaoBannerVariantes))
  const [esperando, setEsperando] = useState(false)
  const [segundosEspera, setSegundosEspera] = useState(0)
  const [estadoAgente, setEstadoAgente] = useState<EstadoGoblin>('online')
  const queryClient = useQueryClient()
  const modelosQ = useQuery({
    queryKey: ['auditor-modelos'],
    queryFn: () =>
      get<{ som_mensagens?: boolean; contexto_modo?: string; atual?: string; ultimo?: { estado?: string; modelo?: string; erro?: string; quando?: string } }>(
        '/auditor/modelos',
      ),
    staleTime: 60_000,
    refetchInterval: 60_000,
  })
  // Fase 1, passo 1+4: batida automatica do pulso (~30s, zero-token).
  // Cada batida forma o retrato quente no hub; o diff fica visivel no rodape.
  const pulsoQ = useQuery({
    queryKey: ['auditor-pulso'],
    queryFn: () =>
      get<{
        batidas?: number
        diff?: string
        quando?: string
        duracao_s?: number
        lacuna_tempo?: string
        segmentos?: Record<string, string>
        estrelinhas?: GoblinEstrelinhasDados
        tarefas_acompanhadas?: Record<
          string,
          { id: number; titulo: string; estado: string; dia: string; prioridade?: string; atualizado_em?: string }
        >
        tarefas_mudancas?: string[]
        frenesi_alerta?: { id?: string; citado?: string; frase?: string; quando?: string }
      }>(
        '/auditor/pulso?forcar=1',
      ),
    staleTime: PULSO_INTERVALO_MS,
    refetchInterval: PULSO_INTERVALO_MS,
  })
  const pulsoDiff = pulsoQ.data?.diff || ''
  const pulsoLacuna = pulsoQ.data?.lacuna_tempo || ''
  const tarefasTocaia = pulsoQ.data?.tarefas_acompanhadas ?? {}
  const listaTocaia = useMemo(
    () =>
      Object.values(tarefasTocaia).sort(
        (a, b) => (a.dia || '').localeCompare(b.dia || '') || a.id - b.id,
      ),
    [tarefasTocaia],
  )
  const vistoTooltip = useMemo(() => {
    const b = pulsoQ.data?.batidas
    const q = pulsoQ.data?.quando
    if (!b) return 'Visto pelo Goblin na vigília do pulso'
    const hora = q
      ? new Date(q).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      : ''
    return `Visto pelo Goblin no pulso #${b}${hora ? ` às ${hora}` : ''}`
  }, [pulsoQ.data?.batidas, pulsoQ.data?.quando])
  const ultimaMudancaTocaiaRef = useRef('')
  useEffect(() => {
    const muds = pulsoQ.data?.tarefas_mudancas ?? []
    const ultima = muds[muds.length - 1] || ''
    if (!ultima) return
    if (!ultimaMudancaTocaiaRef.current) {
      ultimaMudancaTocaiaRef.current = ultima
      return
    }
    if (ultimaMudancaTocaiaRef.current !== ultima) {
      ultimaMudancaTocaiaRef.current = ultima
      if (somLigadoRef.current) tocarSomSinoGoblin()
    }
  }, [pulsoQ.data?.tarefas_mudancas])
  const alternarTocaia = async (id: number) => {
    try {
      await post('/auditor/tarefa-tocaia', { id })
      void queryClient.invalidateQueries({ queryKey: ['auditor-pulso'] })
    } catch {
      /* falha silenciosa se offline */
    }
  }
  const [perguntaPesada, setPerguntaPesada] = useState('')
  const [fichaAberta, setFichaAberta] = useState<string | null>(null)
  const [painelAberto, setPainelAberto] = useState<string | null>(null)
  const [cruAberto, setCruAberto] = useState<Record<string, boolean>>({})
  const malhasChatQ = useQuery({
    queryKey: ['auditor-malhas'],
    queryFn: () =>
      get<{
        malhas?: Array<{
          id: string
          titulo: string
          quando_usar?: string
          rotina?: string
          passo?: string
          aprovacao?: string
          sugestao?: string
          nao_inventar?: string
          segmentos?: string[]
          slots_vivos?: Array<{ segmento: string; texto: string }>
        }>
      }>('/auditor/malhas'),
    refetchInterval: 30_000,
  })
  const fichaMalha = malhasChatQ.data?.malhas?.find((m) => m.id === fichaAberta) || null
  const bancadaChatQ = useQuery({
    queryKey: ['auditor-bancada'],
    queryFn: () =>
      get<{
        pecas?: Array<{
          id: string
          titulo: string
          diff?: string
          passo?: string
          lacunas?: Array<unknown>
        }>
        pecas_externas?: Array<{ id: string; titulo: string; estado?: string }>
      }>('/auditor/bancada'),
    refetchInterval: 30_000,
  })
  const patchesChatQ = useQuery({
    queryKey: ['auditor-patches-chat'],
    queryFn: () =>
      get<{
        patches?: Array<{
          id: string
          alvo?: string
          frase?: string
          fonte?: string
          teste_pergunta?: string
          quando?: string
        }>
      }>('/auditor/patches?estado=proposto'),
    refetchInterval: 30_000,
  })
  const invocacoesQ = useQuery({
    queryKey: ['auditor-invocacoes'],
    queryFn: () =>
      get<{
        invocacoes?: Array<{
          id: string
          citado?: string
          origem?: string
          trecho?: string
          quando?: string
          estado?: string
          lease_expira_em?: string
          lease_epoch?: number
        }>
      }>('/auditor/invocacoes'),
    refetchInterval: 30_000,
  })
  const ultimoAuditor = modelosQ.data?.ultimo
  const ultimoErro =
    ultimoAuditor?.estado === 'erro'
      ? {
          modelo: ultimoAuditor.modelo || '',
          erro: ultimoAuditor.erro || 'erro desconhecido',
          quando: ultimoAuditor.quando || '',
        }
      : null
  const somMensagens = modelosQ.data?.som_mensagens !== false
  // Tarefas/obrigacoes atrasadas (atrasados do hub + abertas recentes de
  // dias anteriores): disparam alerta e relatorio SEM chamar o provider —
  // zero token ate o utilizador perguntar no chat.
  const tarefasAtrasadas = useMemo(() => {
    const mapa = new Map<number, PalacioItem>()
    for (const t of [...(atrasadas ?? []), ...(recentes ?? [])]) {
      if ((t.tipo === 'tarefa' || t.tipo === 'obrigacao') && !t.feito && !t.texto.startsWith('Marcus → Auditor')) mapa.set(t.id, t)
    }
    return [...mapa.values()].sort((a, b) => a.dia.localeCompare(b.dia) || a.id - b.id)
  }, [atrasadas, recentes])
  // Saber local zero-token: o vigia responde do que ja tem (auditoria,
  // atrasadas, chamados, ultima corrida) ANTES de acordar o provider.
  // So quando o banco local nao cobre e que a pergunta vai ao modelo;
  // se a corrida falha, a pergunta fica registada como lacuna a ensinar.
  // Combinatoria local (sem LLM): sorteio de fragmentos sem repetir a
  // ultima escolha da mesma intencao + acordos singular/plural. Assim o
  // mesmo estado nao volta com a mesma frase mecanica a cada visita.
  // (sorteio sem repetir + acordo vivem em respostaLocal.ts, testavel)
  const resumoVigia = (): string => {
    if (!auditoria) return ''
    const ids = auditoria.urgentes.map((u) => String(u.id))
    const partes = [
      ids.length
        ? MSG.formatarAlerta(ids, auditoria.postadas, auditoria.total)
        : MSG.publicacoesEmDia(auditoria.postadas, auditoria.total),
    ]
    if (tarefasAtrasadas.length) partes.push(MSG.formatarAtrasadasCurado(tarefasAtrasadas))
    if (chamadosAbertos?.length) partes.push(MSG.formatarChamadosAbertos(chamadosAbertos))
    return partes.join('\n')
  }
  const registarLacuna = (pergunta: string, motivo: string) => {
    try {
      const chave = 'auditor-palacio-lacunas-v1'
      const lista = JSON.parse(localStorage.getItem(chave) || '[]') as Array<{ pergunta: string }>
      const nova = [
        { pergunta, motivo, quando: new Date().toISOString() },
        ...lista.filter((l) => l.pergunta !== pergunta),
      ].slice(0, 20)
      localStorage.setItem(chave, JSON.stringify(nova))
      void post('/auditor/lacunas', { tipo: 'lacuna', pergunta, motivo }).catch(() => {})
    } catch {
      /* sem persistencia local */
    }
  }
  const registarCorrecao = (correcao: string, respostaAnterior?: string) => {
    try {
      const chave = 'auditor-palacio-correcoes-v1'
      const lista = JSON.parse(localStorage.getItem(chave) || '[]') as Array<{ correcao: string }>
      const nova = [
        {
          correcao,
          resposta_anterior: (respostaAnterior || '').slice(0, 300),
          quando: new Date().toISOString(),
        },
        ...lista.filter((l) => l.correcao !== correcao),
      ].slice(0, 20)
      localStorage.setItem(chave, JSON.stringify(nova))
      void post('/auditor/lacunas', {
        tipo: 'correcao',
        correcao,
        resposta_anterior: (respostaAnterior || '').slice(0, 300),
      }).catch(() => {})
    } catch {
      /* sem persistencia local */
    }
  }
  const respostaLocal = (pergunta: string): string | null => {
    if (!auditoria) return null
    const t = pergunta
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\?+$/, '')
    const partesContagem = [
      auditoria.vencidas.length
        ? `há ${itemN(auditoria.vencidas.length, 'vencida', 'vencidas')}`
        : '',
      tarefasAtrasadas.length
        ? `há ${itemN(tarefasAtrasadas.length, 'tarefa atrasada/recente aberta', 'tarefas atrasadas/recentes abertas')}`
        : '',
      auditoria.hoje_nao_postadas.length
        ? `há ${itemN(auditoria.hoje_nao_postadas.length, 'publicação para hoje', 'publicações para hoje')}`
        : '',
      chamadosAbertos?.length
        ? `há ${itemN(chamadosAbertos.length, 'chamado aberto', 'chamados abertos')}`
        : '',
    ].filter(Boolean)
    const contagensFrase = partesContagem.length ? partesContagem.join('; ') : 'nada vencido nem aberto'
    const maisAntiga = tarefasAtrasadas[0]
    const diasMaisAntiga = maisAntiga
      ? Math.round((Date.parse(`${hoje()}T00:00:00`) - Date.parse(`${maisAntiga.dia}T00:00:00`)) / 86400000)
      : 0
    const destaque = maisAntiga
      ? ` Mais antiga: #${maisAntiga.id} (${maisAntiga.dia})${diasMaisAntiga > 0 ? ` há ${diasMaisAntiga}d` : ''}.`
      : ''
    const horaAtual = new Date().getHours()
    const saudacaoHora = horaAtual < 12 ? 'Bom dia' : horaAtual < 18 ? 'Boa tarde' : 'Boa noite'
    // Teatro zero-token: continuacao local da cena (memoria curta no browser,
    // callbacks dos elementos ja aceites, passagem de vez ao Marcus).
    const continuarTeatro = (): string => {
      let cena = { elementos: [] as string[], rodada: 0 }
      try {
        cena = JSON.parse(
          localStorage.getItem('auditor-palacio-teatro-v1') || '{"elementos":[],"rodada":0}',
        ) as { elementos: string[]; rodada: number }
      } catch {
        /* cena nova */
      }
      if (/(fecha a cena|acaba a cena|sai da cena|chega de teatro)/.test(t)) {
        try {
          localStorage.setItem('auditor-palacio-teatro-v1', JSON.stringify({ elementos: [], rodada: 0 }))
        } catch {
          /* sem persistencia local */
        }
        return 'Cena fechada, Marcus — volto à tocaia do portal, de vigia.'
      }
      if (/(outra vez|nova cena|recomec)/.test(t)) cena = { elementos: [], rodada: 0 }
      const achado =
        (/lanterna/.test(t) && { frase: 'a lanterna de papel mineral acende no limiar', rotulo: 'a lanterna' }) ||
        (/vento|folha/.test(t) && {
          frase: 'o vento de papel pousa uma folha nos meus pés de vigia e eu seguro-a sem largar',
          rotulo: 'a folha',
        }) ||
        (/chuva|borracha/.test(t) && {
          frase: 'a chuva de borracha só risca o faz de conta — protejo a folha real com a mão',
          rotulo: 'a chuva de borracha',
        }) ||
        (/coruja/.test(t) && {
          frase: 'a coruja de hoje pousa no portal, de olho na data',
          rotulo: 'a coruja',
        }) ||
        (/bilhete|gaveta/.test(t) && {
          frase: 'apanho o bilhete sem remetente que escorregou da Gaveta Fria',
          rotulo: 'o bilhete',
        }) ||
        (/sino|relogio|sinal cavernoso/.test(t) && {
          frase: 'o sino cavernoso toca os seus sessenta segundos e eu volto à tocaia',
          rotulo: 'o sino',
        }) ||
        (/sombra|pablo|cliente/.test(t) && {
          frase: 'faço sombra no umbral para quem bate à porta respirar antes de entrar',
          rotulo: 'a sombra no umbral',
        }) ||
        (/emergencia/.test(t) && {
          frase: `o portal acende em emergência: ${emergencias?.length ?? 0} sinais na mesa`,
          rotulo: 'a emergência',
        }) || { frase: 'sigo a ronda do anoitecer ao portal da Hoje, de vigia ao teu lado', rotulo: 'a ronda do anoitecer' }
      const anterior = [...cena.elementos].reverse().find((e) => e !== achado.rotulo)
      const elementos = [...new Set([...cena.elementos, achado.rotulo])].slice(-8)
      try {
        localStorage.setItem(
          'auditor-palacio-teatro-v1',
          JSON.stringify({ elementos, rodada: cena.rodada + 1 }),
        )
      } catch {
        /* sem persistencia local */
      }
      const perguntaVez = sortearSemRepetir('teatro-vez', [
        'O que entra agora pela porta?',
        'Seguimos a ronda ou escutamos primeiro?',
        'Queres que continuemos por aqui?',
      ])
      return `Sim, e ${achado.frase}.${anterior ? ` Sem largar ${anterior}.` : ''} ${perguntaVez}`
    }
    if (/(brincar de teatro|jogo de teatro|faz de conta|era uma vez)/.test(t)) return continuarTeatro()
    if (/^(oi|ola|bom dia|boa tarde|boa noite)(\s+goblin)?$/.test(t)) {
      const abertura = t.startsWith('bom dia')
        ? 'Bom dia, Marcus.'
        : t.startsWith('boa tarde')
          ? 'Boa tarde, Marcus.'
          : t.startsWith('boa noite')
            ? 'Boa noite, Marcus.'
            : sortearSemRepetir('saudacao', [`${saudacaoHora}, Marcus.`, ...MSG.aberturasSaudacao])
      return `${abertura} De vigia — pede pendências ou /oi se quiseres o quadro.`
    }
    if (/(tudo bem|como vai|como vc esta|como voce esta)/.test(t))
      return `${sortearSemRepetir('conversa-bem', MSG.conversaBemVariantes)}`
    if (/(como te corriges|onde te corriges|como aprendes|aprendes com|corrigir os teus erros)/.test(t))
      return 'Quando tu ou a Raven dizem que não gostaram ou que está errado, não me defendo: isolo a peça errada (sujeito, verbo, objeto, adjetivo ou ligação), repito corrigido só com peças do retrato/contexto e, se faltar peça, digo não consta só sobre ela. A correção fica registada para a Raven infiltrar.'
    if (/(quem es tu|quem e voce|quem e o goblin|qual e o teu nome|teu nome|quem es(?![a-z])|apresenta-te|apresenta te)/.test(t))
      return sortearSemRepetir('quem', [
        'Sou o Goblin, servo vigia do Palácio e do Marcus. Vivo neste widget (chat na aba Hoje, banner na aba Dia); o hub monta o retrato e eu respondo — local quando o saber chega, pelo provider quando não chega.',
        'Goblin, servo vigia do Palácio e do Marcus, neste widget da aba Hoje.',
        'Sou o vigia do portal da Hoje: local quando o saber chega, provider quando não chega.',
      ])
    if (/(onde estas|onde estais|onde vives|onde habitas|onde ficas|em que aba|teu posto|onde voce esta)/.test(t))
      return sortearSemRepetir('onde', [
        `Estou neste widget — chat na aba Hoje e banner na aba Dia do Atendimento — executado pelo hub 8770, com o corpo ${estadoVisivel} e o som ${somLigado ? 'ligado' : 'silenciado'}.`,
        `No portal da Hoje (chat) e no banner da Dia, pelo hub 8770 — corpo ${estadoVisivel}, som ${somLigado ? 'ligado' : 'silenciado'}.`,
        `Aqui, neste widget do Palácio de Hoje, a vigiar pelo hub 8770 (corpo ${estadoVisivel}).`,
      ])
    if (/(o que fazes|tua funcao|para que serves|o que vigias|teu trabalho|a tua missao)/.test(t))
      return sortearSemRepetir('funcao', [
        'Vigio publicações postadas/não postadas (vencidas e de hoje), tarefas atrasadas e chamados abertos; aviso com som e banner, respondo curto com #IDs primeiro e proponho textos — nunca publico, apago nem marco feito sozinho.',
        'O meu trabalho: farejar vencidas e atrasadas, cantar o placar e propor sem nunca postar sozinho; factos só do retrato, #IDs primeiro.',
      ])
    if (/(o que gostas|do que gostas|comida favorita|gostas de|preferes|\bador(?:a|o|as|am)\b|orgulho|medo|temes|natal|festa)/.test(t)) {
      if (/comida/.test(t))
        return 'Comida favorita não consta, Marcus. O meu prato é servir: fechar pendências e cantar o placar.'
      if (/medo|temes/.test(t))
        return 'Medo registado não consta. O que me move é a obsessão: servir-te, fechar chamados e cobrar as vencidas.'
      if (/orgulho/.test(t)) {
        const p = contarPlacar(governanca)
        return `Maior orgulho: vigiar sem falhar e cantar o placar certo${p ? ` (${p.texto})` : ''} — nada sem o teu aval.`
      }
      const p = contarPlacar(governanca)
      return `O que mais gosto é servir o Marcus: vigiar o Palácio, insistir nas pendências, completar chamados e cantar o placar${p ? ` — ${p.texto}` : ''}.`
    }
    // Regra de limites + correcao §8 ANTES da lista generica de chamados:
    // pergunta de regra ou correcao explicita nunca cai na lista (erro real
    // observado pelo Mercurio no widget em 12/12 — a intencao `chamado`
    // apanhava a pergunta e a correcao antes do feedback).
    const regraLeitura =
      'Não marco feito, não apago e não publico: sou somente leitura. Só conto, separo em fases, listo os exclusivos do Marcus primeiro e proponho textos — nunca executo sozinho; sugestão minha só avança com o teu texto aprovado.'
    const ehCorrecao =
      /(correcao|repita corrigido|peca errada|seccao 8|nao gostei|nao gostou|esta errado|falta colocar|faltou)/.test(t)
    const ehRegra =
      /(somente leitura|so leitura|pode marcar|marcar (como )?feito|apagar o chamado|publicar a peca|adiantar|nunca (public|marca|apaga))/.test(t)
    if (ehCorrecao || ehRegra) {
      if (ehCorrecao)
        registarCorrecao(
          pergunta,
          [...thread].reverse().find((m) => m.quem === 'auditor')?.texto || '',
        )
      if (ehRegra) {
        const n = chamadosAbertos?.length ?? 0
        const recorte = n
          ? ` Neste recorte comigo: ${n} chamado(s) aberto(s) — detalhe e IDs no /oi.`
          : ''
        return `${regraLeitura}${recorte}${ehCorrecao ? ' Correção registada para a Raven infiltrar.' : ''}`
      }
      return null
    }
    // Tiro 4 (Mercurio, 12/12): foto com link — o estado/link vem primeiro;
    // so desvia para a lista sem foto com pedido explicito de foto.
    // (O pulso ja tinha a guarda no hub; faltava a rota local do widget.)
    if (
      /foto/.test(t) &&
      /(link|estado|publicad)/.test(t) &&
      !/(sem foto|mostra.*foto|foto do post|foto da|quais.*foto|ver.*foto)/.test(t)
    )
      return 'Sim — foto com link: o estado e o link vem primeiro (publicado so com link real); so desvio para a lista sem foto com pedido explicito de foto.'
    // Sondagem Fase A (12/12): "ordem certa" com matriz/formacao/final/post
    // e o caminho da matriz — nunca a ordem comercial (preco/esboco).
    if (/(ordem certa)/.test(t) && /(matriz|formacao|final|post)/.test(t))
      return 'Sim — ordem certa: matriz, formacao, final, post. A matriz nao muda (nunca repinta, inverte nem apaga); final e matriz mais fundo mais moldura da serie, so com aval do Marcus e link real apos publicar.'
    // Sondagem Fase A (12/12): vitrine vazia nao prova arte sumida.
    if (/vitrine/.test(t) && /(sumiu|sumida|perdida|desapareceu)/.test(t))
      return 'Nao — vitrine vazia nao prova arte sumida: pode ser tela que nao carregou. Confiro o acervo e a fonte antes de dizer que sumiu; sem provar, nao consta.'
    if (/(anota lacuna|anotar lacuna|erro vira nota|errou.*anota|anota.*erro)/.test(t)) {
      registarLacuna(pergunta, 'tiro de ensino do Mercurio: erro vira nota')
      return 'Sim — erro vira nota, Marcus: anoto a peça errada com a frase certa e a fonte; o que faltar digo não consta só sobre essa peça. Fica anotado para a Raven destilar.'
    }
    if (/(ordem certa|ordem comercial|antes da agulha|preco e esboco|validar ideia)/.test(t))
      return 'Ordem comercial: validar ideia, região, tamanho e foto primeiro; só depois preço, fechado e sem revelar cálculo por hora nem baixar o piso; sinal pago antes do esboço; esboço aprovado antes da agulha.'
    if (/(agrupar|quantos grupos|grupos reais|por que agrupar|o que precisa acompanhar|como contar|contar chamados|confiavel)/.test(t))
      return null
    // Dono+numeros vivem no backend (guarda estrutural do hub, 13/12): local
    // so sabe listar generico — delegar pendencias/chamados/sino total para
    // a consulta do pulso (migalha por dono com contagens vivas).
    if (/(chamado|sino total|pendencia|pendencias)/.test(t)) return null
    if (/(lista completa|lista atualizada|resumo completo|quais sao)/.test(t))
      return formatarListaDetalhada(auditoria, tarefasAtrasadas, chamadosAbertos ?? [], emergencias ?? [])
    if (/atrasada/.test(t)) return MSG.formatarAtrasadasCurado(tarefasAtrasadas)
    if (/chamado/.test(t))
      return chamadosAbertos?.length
        ? MSG.formatarChamadosAbertos(chamadosAbertos)
        : 'Nenhum chamado aberto.'
    if (/(vencida|urgente)/.test(t)) {
      const ids = auditoria.urgentes.map((u) => String(u.id))
      return ids.length
        ? MSG.formatarAlerta(ids, auditoria.postadas, auditoria.total)
        : MSG.formatarTudoEmDia(auditoria.postadas, auditoria.total)
    }
    if (/(fluxo|etapas? (do|da) (cliente|tatuagem|atendimento)|como funciona.*(cliente|tatuagem)|tatuei)/.test(t)) {
      const etapas =
        'sem data -> sinal pago (abre esboco, proxima acao em 2 dias) -> agendado (data marcada, sessao na Agenda) -> tatuei (sessao realizada) -> retoque/pos quando houver; fechado/perdido saem do fluxo'
      return `Fluxo do cliente na casa: ${etapas}. Agora: ${contagensFrase}.${destaque} Cliente concreto: da-me nome ou #ID que eu procuro no retrato.`
    }
    if (/(mesa vencida|mesa.*(prazo|venceu)|prazo.*mesa)/.test(t)) {
      const daMesa = (emergencias ?? []).filter((e) => e.kind === 'mesa')
      return daMesa.length
        ? MSG.formatarEmergencias(daMesa)
        : 'Nenhuma Mesa vencida agora.'
    }
    if (/(sinal parado|sem sessao|esboco)/.test(t)) {
      const doSinal = (emergencias ?? []).filter((e) => e.kind === 'sinal')
      return doSinal.length
        ? MSG.formatarEmergencias(doSinal)
        : 'Nenhum sinal parado agora.'
    }
    if (/(emergencia|emergencias|gritando|grita|alarme|acordou|apitando)/.test(t))
      return emergencias?.length
        ? MSG.formatarEmergencias(emergencias)
        : 'Nenhuma emergência agora: sem foto a ≤48h, sinal parado nem Mesa vencida.'
    if (/(placar|dono da vez|gamificacao|quem esta ganhando|quem.*ganhando)/.test(t)) {
      const placar = contarPlacar(governanca)
      if (placar) {
        const tempero = sortearSemRepetir('placar', ['Osso contado, placar cantado.', ''])
        return `Placar de abertas com dono: ${placar.texto}${placar.lider ? ` — dono da vez: ${placar.lider}.` : ' — empate no topo.'}${tempero ? ` ${tempero}` : ''}`
      }
      // Sem governanca no payload, cai para o provider (segmento GOVERNANCA).
    }
    if (/(campanha|story|stories|carrossel|formato do (post|story)|o que e um post|o que e um story)/.test(t)) {
      if (/campanha/.test(t))
        return `Campanha: item-pai (prazo dia+30 ao criar pelo Debug) que liga as publicações filhas; cada filha recebe Post|Story|Reel|Carrossel N/total por ordem cronológica. A ativa no topo é a Condição Especial de Fim de Ano. Fora da campanha: ${listarIdsCompacto(auditoria.fora_campanha) || 'nenhum'}.`
      if (/carrossel/.test(t))
        return 'Carrossel: 2+ imagens ligadas em ordem (capa e lâminas); foto e formato do item derivam da 1ª imagem — capa story vira story, capa reel vira reels.'
      if (/story|stories/.test(t))
        return 'Story: publicação vertical 9:16 (1080×1920), montada como story/reel; capa story marca o item como story.'
      return 'Post: publicação de feed 4:5 (1408×1760) com nome, legenda, dia/hora/formato (#ID) e estrutura de 1 capa + 1 ou mais frames + 1 final (com 2+ imagens vira carrossel).'
    }
    if (
      /(posts novos|quais sao os posts|posts de hoje)/.test(t) ||
      (/^quais sao/.test(t) &&
        thread.some((m) => m.quem === 'auditor' && m.texto.includes('Post novo, passo a passo')))
    )
      return `Posts novos (ainda nao sairam): hoje ${listarIdsCompacto(auditoria.hoje_nao_postadas.map((u) => u.id)) || 'nenhum'}; futuras sem foto ${listarIdsCompacto(auditoria.futuras_sem_foto) || 'nenhuma'}. Lista completa no /oi.`
    if (/(post novo|novo post|criar um post|fazer um post|post do zero)/.test(t))
      return 'Post novo, passo a passo: 1 escolhe a matriz no Debug das artes; 2 cria/liga a publicação com dia/hora/formato (ganha #ID); 3 fundo opcional (Enviar fundo); 4 moldura da série ou Camadas, sempre com Ensaio antes; 5 Salvar final ligado ao #ID (matriz intacta); 6 a tua aprovação; 7 o Mercúrio posta/agenda e o link só entra após publicação real.'
    if (/(suger|sugest|prioriz|por onde comec|o que faco primeiro|proxima acao)/.test(t)) {
      const em = emergencias ?? []
      const sinal0 = em.find((e) => e.kind === 'sinal')
      const vencida0 = auditoria.vencidas[0]
      const antig0 = tarefasAtrasadas[0]
      const nucleo = sinal0
        ? `desbloquear o sinal parado${sinal0.id != null ? ` #${sinal0.id}` : ''} (${sinal0.texto.slice(0, 60)}) — sessao marcada anda com o resto`
        : vencida0
          ? `publicar a vencida #${vencida0.id} quando aprovares — eu fico de tocaia as outras`
          : antig0
            ? `mover a mais antiga #${antig0.id} (${antig0.dia}) um passo hoje`
            : chamadosAbertos?.length
              ? `ler o chamado ${chamadosAbertos[0].id} (ultimo @${chamadosAbertos[0].ultimo_de})`
              : 'nada a gritar: manter a vigia e rever o placar'
      return `${sortearSemRepetir('sugestao-abertura', ['Sugiro, Marcus:', 'Proposta de vigia:', 'Por prioridade da casa:'])} ${nucleo}.`
    }
    if (/(que perguntas|perguntas tens|perguntas para mim|precisas de saber|tens perguntas)/.test(t)) {
      const em = emergencias ?? []
      const mesa0 = em.find((e) => e.kind === 'mesa' && e.id != null) || em.find((e) => e.kind === 'mesa')
      const foto0 = em.find((e) => e.kind === 'foto48')
      const vencida0 = auditoria.vencidas[0]
      const perguntas: string[] = []
      if (foto0) perguntas.push(`arranjas foto para #${foto0.id} antes do prazo?`)
      if (mesa0) perguntas.push(`decidimos a Mesa${mesa0.id != null ? ` #${mesa0.id}` : ''}?`)
      if (vencida0) perguntas.push(`publicamos a #${vencida0.id} hoje, com o teu aval?`)
      if (chamadosAbertos?.length)
        perguntas.push(`avanco a cobranca no ${chamadosAbertos[0].id} com texto teu aprovado?`)
      if (!perguntas.length) perguntas.push('nada em bloqueio — queres o placar ou o /oi?')
      return `Perguntas minhas, senhor do portal: ${perguntas.slice(0, 3).join(' ')}`
    }
    if (/(como estao|como esta|novidades)/.test(t)) return resumoVigia()
    if (/(modelo|provider|ativo|estas ai|voce esta)/.test(t)) {
      const u = ultimoAuditor
      return u
        ? `Ultima corrida registada: ${u.estado || '?'} · ${u.modelo || '?'}${u.quando ? ` (${u.quando})` : ''}. Esta resposta foi local (zero-token) — quem confirma o provider vivo e a proxima corrida.`
        : 'Ainda sem corrida registada; o modelo vem de Sistema → Ajustes.'
    }
    // Auditoria de chamados (24h): resumo operacional do hub, zero-token.
    if (/(auditoria dos chamados|audita|revisa.*chamados|chamados fechados|oportunidades)/.test(t)) {
      const c = chamados24h
      if (!c) return null
      const por =
        Object.entries(c.por_ultimo_autor || {})
          .map(([k, v]) => `${k} ${v}`)
          .join(', ') || 'nenhum'
      return `Auditoria de chamados (24h): ${c.fechados_24h} fechados (ultimo autor: ${por}) · ${c.abertos} abertos · ${c.parados_mais_2h} parados ha >2h.${c.mais_parado ? ` Mais parado: ${c.mais_parado.id} (${c.mais_parado.horas}h) ${c.mais_parado.assunto}` : ''}${c.thread_mais_longa ? ` Fio aberto mais longo: ${c.thread_mais_longa.id} (${c.thread_mais_longa.msgs} msgs) — oportunidade: resumir por subitem e fechar.` : ''}`
    }
    // Feedback do Marcus: nao gostou de uma resposta — registar e corrigir por pecas.
    if (/(nao gostei|nao gostou|errado|corrige|corrija|correcao|nao e assim)/.test(t)) {
      const ultima = [...thread].reverse().find((m) => m.quem === 'auditor')?.texto || ''
      registarCorrecao(pergunta, ultima)
      return `Anotado, Marcus. A minha última resposta foi: "${ultima.slice(0, 140)}${ultima.length > 140 ? '…' : ''}" — diz-me a frase certa ou o que corrigir nela que eu a repito por peças do retrato (sujeito, verbo e objeto só com fonte). Fica registada para eu aprender.`
    }
    // Cena de teatro aberta: a oferta seguinte continua a cena em local.
    try {
      const cenaAtiva = JSON.parse(
        localStorage.getItem('auditor-palacio-teatro-v1') || '{"rodada":0}',
      ) as { rodada?: number }
      if (cenaAtiva.rodada) return continuarTeatro()
    } catch {
      /* sem cena aberta */
    }
    return null
  }
  const rotuloEstado =
    erroLigacao && estadoAgente === 'online'
      ? 'sem ligação ao hub'
      : ultimoErro && estadoAgente === 'online'
        ? 'provider com erro'
        : undefined
  const atividadeBase = perguntaPesada
    ? `A processar no pulso: “${perguntaPesada}…”`
    : esperando
      ? `A pensar… ${segundosEspera}s`
      : pulsoQ.isFetching
        ? 'A farejar o pulso…'
        : pulsoDiff && pulsoDiff !== 'sem mudancas face a batida anterior'
          ? `Farejei: ${pulsoDiff.slice(0, 110)}`
          : `Pulso #${pulsoQ.data?.batidas ?? 0} quieto — farejei e nada mudou`
  const patchesPendentes = patchesChatQ.data?.patches?.length || 0
  const atividadeCabecalho = patchesPendentes
    ? `${atividadeBase} · patch pendente: ${patchesPendentes}`
    : atividadeBase
  const estadoVisivel: EstadoGoblin =
    estadoAgente === 'pensando'
      ? 'pensando'
      : erroLigacao && estadoAgente === 'online'
        ? 'erro'
        : ultimoErro && estadoAgente === 'online'
          ? 'erro'
          : !somLigado
            ? 'silenciado'
            : estadoAgente
  // Goblin animado por estado (MVP c482a3e + adendo 12/12): bravo com
  // emergencia aberta; patch com patch pendente no header; sino com
  // invocacao @Marcus por decidir; observando no resto. 'lacuna' e
  // 'aprendido' ficam mapeados quando chegarem os MP4 do pack 2 — sem
  // ficheiro, o poster estatico continua a mostrar.
  const sinoPeca = bancadaChatQ.data?.pecas_externas?.find((p) => p.id === 'invocacoes')
  const sinoMapa: Record<string, number> = {}
  for (const _m of (sinoPeca?.estado || '').matchAll(/@(Raven|Mercurio|Marcus)\s+(\d+)/gi)) {
    sinoMapa[_m[1]] = Number(_m[2])
  }
  const marcusPendentes = sinoMapa.Marcus || 0
  // Frenesi por numero de chamadas (parametros do Mercurio, 12/12): a
  // contagem real por agente do segmento SINO manda no avatar —
  // 0-3 observando, 4-7 inquieto, 8-10 nervoso/bravo, 11+ frenesi.
  const contagensSino = [
    ...((sinoPeca?.estado || '').matchAll(/@(Raven|Mercurio|Marcus)\s+(\d+)/gi)),
  ].map((m) => Number(m[2]))
  const maxPendentes = contagensSino.length ? Math.max(...contagensSino) : 0
  const goblinAnimacao:
    | 'observando'
    | 'inquieto'
    | 'bravo'
    | 'frenesi'
    | 'patch'
    | 'sino'
    | 'lacuna'
    | 'aprendido' =
    maxPendentes >= 11
      ? 'frenesi'
      : maxPendentes >= 8 ||
          estadoVisivel === 'erro' ||
          (emergencias?.length ?? 0) > 0 ||
          (auditoria?.urgentes?.length ?? 0) > 0
        ? 'bravo'
        : maxPendentes >= 4
          ? 'inquieto'
          : patchesPendentes > 0
            ? 'patch'
            : marcusPendentes > 0
              ? 'sino'
              : 'observando'
  // Selo de estado (substitui o AO VIVO fixo): diz a verdade do vigia —
  // online = AO VIVO, a pensar, sem ligacao (erro) ou silenciado (som off).
  const seloEstado = {
    texto:
      estadoVisivel === 'erro'
        ? 'SEM LIGAÇÃO'
        : estadoVisivel === 'pensando'
          ? 'A PENSAR'
          : estadoVisivel === 'silenciado'
            ? 'SILENCIADO'
            : 'AO VIVO',
    classe:
      estadoVisivel === 'erro'
        ? 'bg-err/15 text-err'
        : estadoVisivel === 'pensando'
          ? 'bg-warn/15 text-warn'
          : estadoVisivel === 'silenciado'
            ? 'bg-panel text-muted'
            : 'bg-accent/15 text-accent',
  } as const
  // Menu de painéis do Goblin (desenho aprovado pelo Marcus, 12/12): grupos
  // com ícone+nome, um painel aberto por vez, contadores da fonte viva.
  // Migalhas do pulso (pedido do Marcus, 12/12): o texto cru nao se despeja
  // no painel — resume-se a primeira parte, lista curta do resto guardado,
  // e a crueza so aparece quando se abre a mao. IDs de fio viram "chamado".
  const limparCru = (t: string): string =>
    t
      .replace(/\b(chm|msg)_[0-9a-z_]+\b/gi, 'chamado')
      .replace(/\s+/g, ' ')
      .trim()
  const migalhasDe = (texto: string): string[] =>
    texto
      .split(/; |\n/)
      .map((p) => limparCru(p))
      .filter((p) => p.length > 2)
  const lacunasLigadas = (bancadaChatQ.data?.pecas || []).flatMap((p) =>
    ((p.lacunas || []) as Array<{ texto?: string }>).map((l) => l.texto || ''),
  )
  const patchesPropostos = (
    (patchesChatQ.data?.patches || []) as Array<{ id: string; estado?: string; frase?: string }>
  ).filter((p) => p.estado === 'proposto')
  const pendGoblinCount = lacunasLigadas.length + patchesPropostos.length
  const marcusChamados = (chamadosAbertos || []).filter((c) => c.para === 'Marcus')
  const dataHoraLocal = (iso: string) => {
    const d = new Date(iso)
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  }
  const abrirPainel = (chave: string, malhaId?: string) => {
    const abrindo = painelAberto !== chave
    setPainelAberto(abrindo ? chave : null)
    setFichaAberta(abrindo && malhaId ? malhaId : null)
  }
  const menuGrupos: Array<{
    titulo: string
    itens: Array<{
      chave: string
      rotulo: string
      icone: ReactNode
      count?: number
      malhaId?: string
      destaque?: boolean
    }>
  }> = [
    {
      titulo: 'Precisa de você',
      itens: [
        { chave: 'marcus', rotulo: '@Marcus', icone: <Crown size={13} />, count: marcusChamados.length },
        {
          chave: 'emergencias',
          rotulo: 'Emergências',
          icone: <AlertTriangle size={13} />,
          count: emergencias?.length || 0,
          malhaId: 'emergencias',
          destaque: true,
        },
      ],
    },
    {
      titulo: 'Bancada',
      itens: [
        {
          chave: 'pendencias-goblin',
          rotulo: 'Pendências do Goblin',
          icone: <Clock size={13} />,
          count: pendGoblinCount || undefined,
        },
        { chave: 'placar', rotulo: 'Placar', icone: <BarChart3 size={13} /> },
      ],
    },
    {
      titulo: 'Teia Viva',
      itens: [
        {
          chave: 'palco-post',
          rotulo: 'Palco & post novo',
          icone: <Layers size={13} />,
          count: auditoria ? auditoria.vencidas.length + auditoria.hoje_nao_postadas.length || undefined : undefined,
        },
        { chave: 'ligacoes', rotulo: 'Ligações', icone: <Link2 size={13} />, malhaId: 'ligacoes' },
        { chave: 'novidades', rotulo: 'Novidades', icone: <Activity size={13} />, malhaId: 'novidades' },
        { chave: 'ensinar-goblin', rotulo: 'Ensinar o Goblin', icone: <BookOpen size={13} />, malhaId: 'ensinar-goblin' },
      ],
    },
    {
      titulo: 'Sino',
      itens: [
        { chave: 'sino-raven', rotulo: '@Raven', icone: <Feather size={13} />, count: sinoMapa.Raven || 0 },
        { chave: 'sino-mercurio', rotulo: '@Mercurio', icone: <Moon size={13} />, count: sinoMapa.Mercurio || 0 },
        { chave: 'sino-marcus', rotulo: '@Marcus (urgência)', icone: <Crown size={13} />, count: sinoMapa.Marcus || 0 },
      ],
    },
  ]
  const urgentesAntesRef = useRef<string | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const gestoUsuarioRef = useRef(false)
  useEffect(() => {
    const marcar = () => {
      gestoUsuarioRef.current = true
    }
    window.addEventListener('pointerdown', marcar, { once: true, passive: true })
    window.addEventListener('keydown', marcar, { once: true, passive: true })
    return () => {
      window.removeEventListener('pointerdown', marcar)
      window.removeEventListener('keydown', marcar)
    }
  }, [])
  const ultimoSomRef = useRef(0)
  const agendadoRef = useRef(0)
  const impulsoRef = useRef<AudioBuffer | null>(null)
  const chaveUrgentesRef = useRef('')
  const somLigadoRef = useRef(somLigado)
  const erroLigacaoRef = useRef(false)
  const ligacaoAlertadaRef = useRef(false)
  const somMensagensRef = useRef(true)
  const auditorMsgsRef = useRef<number | null>(null)
  const auditorAlertadoRef = useRef(0)
  const threadScrollRef = useRef<HTMLDivElement | null>(null)
  const ultimoErroRef = useRef<{ modelo: string; erro: string; quando: string } | null>(null)
  const provedorAlertadoRef = useRef('')
  const ultimoRelatorioRef = useRef<string | null>(null)
  const tituloBaseRef = useRef<string | null>(null)
  const [draftMsg, setDraftMsg] = useState('')
  const [thread, setThread] = useState<Array<{ quem: 'marcus' | 'auditor'; texto: string }>>(() => {
    try {
      return JSON.parse(localStorage.getItem('auditor-palacio-thread-v1') || '[]')
    } catch {
      return []
    }
  })
  const initialThreadLenRef = useRef(thread.length)
  if (thread.length < initialThreadLenRef.current) {
    initialThreadLenRef.current = thread.length
  }

  useEffect(() => {
    try {
      localStorage.setItem('auditor-palacio-thread-v1', JSON.stringify(thread))
    } catch {
      /* sem persistencia local */
    }
  }, [thread])

  useEffect(() => {
    if (somPainelAtivo() !== somLigado) {
      definirSomPainel(somLigado)
    }
  }, [somLigado])

  // Contador visivel enquanto espera: a bolha "a escrever" nunca fica muda
  // em tempo — o utilizador ve os segundos a correr ate haver resposta/erro.
  useEffect(() => {
    if (!esperando) {
      setSegundosEspera(0)
      return
    }
    const id = window.setInterval(() => setSegundosEspera((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [esperando])

  // Scroll proprio da conversa: mantem a ultima mensagem visivel sempre que
  // a thread muda (relatorio automatico, resposta, bolha de espera, comandos).
  useEffect(() => {
    const el = threadScrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [thread, esperando])

  const copiarContextoAudio = () => {
    const Janela = window as unknown as {
      AudioContext?: typeof AudioContext
      webkitAudioContext?: typeof AudioContext
    }
    if (!gestoUsuarioRef.current && !audioCtxRef.current) return null
    const Ctx = Janela.AudioContext || Janela.webkitAudioContext
    if (!Ctx) return null
    if (!audioCtxRef.current) audioCtxRef.current = new Ctx()
    return audioCtxRef.current
  }

  // O som do Goblin: dois chamados graves de descida dentro de uma caverna
  // (convolver com impulso gerado em memoria — sem ficheiros nem rede).
  // E o som DE ALERTA: mais alto que um aviso normal, curto e automatico.
  // Agenda os chirps mesmo com o contexto suspenso: pede o resume e, quando
  // ele corre de facto, toca e avisa via `aoTocar` (o carimbo do ultimo alerta
  // so e posto depois de tocar — antes perdia-se o alerta sem gesto previo).
  const tocarSinal = (aoTocar?: () => void, interno = false): boolean => {
    try {
      const agoraMs = Date.now()
      if (!interno && agoraMs - agendadoRef.current < 1500) return false
      agendadoRef.current = agoraMs
      const ctx = copiarContextoAudio()
      if (!ctx) return false
      if (ctx.state !== 'running') {
        void ctx
          .resume()
          .then(() => {
            if (ctx.state === 'running') tocarSinal(aoTocar, true)
          })
          .catch(() => {})
        return false
      }
      if (!impulsoRef.current) {
        const dur = 1.6
        const taxa = ctx.sampleRate
        const buffer = ctx.createBuffer(2, Math.floor(taxa * dur), taxa)
        for (let canal = 0; canal < 2; canal++) {
          const dados = buffer.getChannelData(canal)
          for (let i = 0; i < dados.length; i++) {
            // Ruido branco a cair exponencialmente: a "pedra" a ecoar.
            dados[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / dados.length, 2.8)
          }
        }
        impulsoRef.current = buffer
      }
      const saida = ctx.createGain()
      saida.gain.value = 0.16
      const verbo = ctx.createConvolver()
      verbo.buffer = impulsoRef.current
      const molhado = ctx.createGain()
      molhado.gain.value = 0.55
      saida.connect(ctx.destination)
      saida.connect(verbo)
      verbo.connect(molhado)
      molhado.connect(ctx.destination)
      const chirp = (inicio: number, de: number, para: number, dur: number) => {
        const osc = ctx.createOscillator()
        const ganho = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(de, inicio)
        osc.frequency.exponentialRampToValueAtTime(para, inicio + dur)
        ganho.gain.setValueAtTime(0.0001, inicio)
        ganho.gain.exponentialRampToValueAtTime(1, inicio + 0.02)
        ganho.gain.exponentialRampToValueAtTime(0.001, inicio + dur + 0.06)
        osc.connect(ganho)
        ganho.connect(saida)
        osc.start(inicio)
        osc.stop(inicio + dur + 0.1)
      }
      const t0 = ctx.currentTime + 0.01
      chirp(t0, 520, 170, 0.16)
      chirp(t0 + 0.19, 660, 210, 0.2)
      aoTocar?.()
      return true
    } catch {
      /* audio indisponivel sem gesto do utilizador */
      return false
    }
  }

  // Frenesi falado no chat (pedido do Marcus): quando o pulso invoca um
  // agente em frenesi, o Goblin tambem diz no chat com o vocabulario dele —
  // a bolha entra uma vez por invocacao (id guardado) e so se for fresca.
  useEffect(() => {
    const al = pulsoQ.data?.frenesi_alerta
    if (!al?.id || !al.frase) return
    let visto = ''
    try {
      visto = localStorage.getItem('auditor-frenesi-visto') || ''
    } catch {
      /* sem persistencia local */
    }
    if (visto === al.id) return
    try {
      localStorage.setItem('auditor-frenesi-visto', al.id)
    } catch {
      /* sem persistencia local */
    }
    const fresca = al.quando ? Date.now() - new Date(al.quando).getTime() < 120_000 : false
    if (!fresca) return
    setThread((prev) => [...prev, { quem: 'auditor', texto: al.frase || '' }])
    if (somLigado) tocarSinal()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulsoQ.data?.frenesi_alerta?.id])

  // Desbloqueia o audio no primeiro gesto (politica do browser): sem isto o
  // sinal nasce suspenso e o vigia fica mudo mesmo com som ligado. Ao
  // desbloquear, se houver urgentes por alertar, toca uma vez.
  useEffect(() => {
    const desbloquear = () => {
      try {
        const ctx = copiarContextoAudio()
        if (!ctx) return
        void ctx
          .resume()
          .then(() => {
            if (ctx.state !== 'running' || !somLigadoRef.current) return
            const chave = chaveUrgentesRef.current
            const agora = Date.now()
            if (chave && (ultimoSomRef.current === 0 || agora - ultimoSomRef.current >= REPETE_ALERTA_MS)) {
              tocarSinal(() => {
                ultimoSomRef.current = Date.now()
              })
              return
            }
            if (erroLigacaoRef.current && !ligacaoAlertadaRef.current) {
              tocarSinal(() => {
                ligacaoAlertadaRef.current = true
              })
            }
            if (
              ultimoErroRef.current &&
              !erroLigacaoRef.current &&
              provedorAlertadoRef.current !== ultimoErroRef.current.quando
            ) {
              const quando = ultimoErroRef.current.quando
              tocarSinal(() => {
                provedorAlertadoRef.current = quando
              })
            }
            // Mensagem que chegou com a aba oculta/suspensa: ao voltar (ou no
            // proximo gesto) toca o atraso uma vez, em vez de se perder.
            if (
              somMensagensRef.current &&
              auditorMsgsRef.current !== null &&
              auditorAlertadoRef.current < auditorMsgsRef.current
            ) {
              const qtd = auditorMsgsRef.current
              tocarSinal(() => {
                auditorAlertadoRef.current = qtd
              })
            }
          })
          .catch(() => {})
      } catch {
        /* sem audio disponivel */
      }
    }
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') desbloquear()
    }
    window.addEventListener('pointerdown', desbloquear)
    window.addEventListener('keydown', desbloquear)
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      window.removeEventListener('pointerdown', desbloquear)
      window.removeEventListener('keydown', desbloquear)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [])

  useEffect(() => {
    if (!auditoria) return
    const ids = auditoria.urgentes.map((u) => String(u.id))
    const tids = tarefasAtrasadas.map((t) => String(t.id))
    const cids = (chamadosAbertos ?? []).map((c) => `${c.id}@${c.ultimo_quando}`)
    const eids = (emergencias ?? []).map((e) => `${e.kind}:${e.id ?? ''}:${e.texto}`)
    const chave = `${ids.join(',')}|${tids.join(',')}|${cids.join(',')}|${eids.join(',')}`
    chaveUrgentesRef.current = chave
    somLigadoRef.current = somLigado
    const antes = urgentesAntesRef.current
    urgentesAntesRef.current = chave
    const temPendencia = ids.length > 0 || tids.length > 0 || cids.length > 0 || eids.length > 0
    if (!somLigado || !temPendencia) {
      if (!temPendencia) ultimoSomRef.current = 0
      return
    }
    const agora = Date.now()
    const antesSet = new Set((antes ?? '').split(/[|,]/).filter(Boolean))
    // Alerta na primeira carga e quando entra pendencia nova (publicacao
    // urgente, tarefa atrasada ou comentario novo em chamado); depois,
    // lembrete a cada 1 min enquanto houver pendencias por resolver.
    // Zero token: nao chama o provider.
    const nova =
      antes === null || [...ids, ...tids, ...cids, ...eids].some((id) => !antesSet.has(id))
    if (nova || agora - ultimoSomRef.current >= REPETE_ALERTA_MS) {
      tocarSinal(() => {
        ultimoSomRef.current = Date.now()
      })
    }
  }, [auditoria, somLigado, tarefasAtrasadas, chamadosAbertos, emergencias])

  // Lembrete do vigia: relogio proprio de 1 min que so toca se houverem
  // urgentes, som ligado e ja ter passado 1 min desde o ultimo alerta.
  // (Independente da identidade dos dados: o React Query pode nao mudar a
  // referencia quando a leva e a mesma, e o efeito acima nao correria.)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!somLigadoRef.current || !chaveUrgentesRef.current) return
      const agora = Date.now()
      if (agora - ultimoSomRef.current < REPETE_ALERTA_MS) return
      tocarSinal(() => {
        ultimoSomRef.current = Date.now()
      })
    }, 60_000)
    return () => window.clearInterval(id)
  }, [])

  // Sem ligação ao hub: avisa UMA vez com o som do Goblin (não repete a cada
  // polling) e volta a estar armado quando a ligação regressa.
  useEffect(() => {
    erroLigacaoRef.current = Boolean(erroLigacao)
    if (!erroLigacao) {
      ligacaoAlertadaRef.current = false
      return
    }
    if (somLigado && !ligacaoAlertadaRef.current) {
      tocarSinal(() => {
        ligacaoAlertadaRef.current = true
      })
    }
  }, [erroLigacao, somLigado])

  // Sincroniza assinatura sem despejar boletim automatico de 4 linhas no chat.
  // So emite 1 linha curta se surgir urgencia nova de publicacao; /oi entrega o resumo completo sob demanda.
  useEffect(() => {
    if (!auditoria || erroLigacao) return
    const ids = auditoria.urgentes.map((u) => String(u.id))
    const chave = ids.join(',')
    if (ultimoRelatorioRef.current === null) {
      try {
        ultimoRelatorioRef.current =
          localStorage.getItem('auditor-palacio-relatorio-v1') ?? '__nunca__'
      } catch {
        ultimoRelatorioRef.current = '__nunca__'
      }
    }
    if (ultimoRelatorioRef.current === chave) return
    ultimoRelatorioRef.current = chave
    try {
      localStorage.setItem('auditor-palacio-relatorio-v1', chave)
    } catch {
      /* sem persistencia local */
    }
    if (!ids.length) return
    const resumoCurto = `⚠️ **${ids.length} publicação(ões) urgente(s)** (${ids.map((id) => `#${id}`).join(', ')}). Use \`/oi\` para ver o detalhe.`
    setThread((prev) => [...prev, { quem: 'auditor', texto: resumoCurto }])
  }, [auditoria, erroLigacao])

  // Provider/modelo em erro (ultima corrida): avisa uma vez por falha, mesmo
  // sem o utilizador escrever nada — le do ultimo resultado guardado, nao
  // gasta chamadas ao modelo.
  useEffect(() => {
    ultimoErroRef.current = ultimoErro
    if (!ultimoErro) {
      provedorAlertadoRef.current = ''
      return
    }
    if (somLigado && provedorAlertadoRef.current !== ultimoErro.quando) {
      const quando = ultimoErro.quando
      tocarSinal(() => {
        provedorAlertadoRef.current = quando
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ultimoErro?.quando, somLigado])

  // Som do Goblin a cada mensagem SUA que entra na conversa (resposta,
  // relatorio, /oi...), se o Sistema permitir e o widget nao estiver mudo.
  useEffect(() => {
    somMensagensRef.current = somMensagens
    const qtd = thread.filter((m) => m.quem === 'auditor').length
    if (auditorMsgsRef.current === null) {
      auditorMsgsRef.current = qtd
      auditorAlertadoRef.current = qtd
      return
    }
    const cresceu = qtd > auditorMsgsRef.current
    auditorMsgsRef.current = qtd
    if (cresceu && somLigadoRef.current && somMensagensRef.current) {
      tocarSinal(() => {
        auditorAlertadoRef.current = qtd
      })
    }
  }, [thread, somMensagens])

  useEffect(() => {
    if (tituloBaseRef.current === null) tituloBaseRef.current = document.title
    const base = tituloBaseRef.current
    document.title =
      auditoria && (auditoria.urgentes.length > 0 || (emergencias?.length ?? 0) > 0)
        ? `(!) ${base}`
        : base
    return () => {
      document.title = base
    }
  }, [auditoria, emergencias])

  const diaAtual = dia?.dia || hoje()
  // Sonda um job do auditor ate concluir (2 em 2 s, ate 130x). Usado ao
  // enviar E ao retomar apos F5: a resposta entra na conversa nos dois casos.
  const acompanharJob = async (jobId: string, pergunta?: string) => {
    let ultimo = ''
    let falhasSeguidas = 0
    const concluirResposta = (texto: string) => {
      setThread((prev) => {
        const idx = prev
          .map((m, i) => ({ m, i }))
          .reverse()
          .find((x) => x.m.quem === 'auditor' && x.m.texto.startsWith('A farejar isto'))?.i
        if (idx === undefined) return [...prev, { quem: 'auditor', texto }]
        const novo = [...prev]
        novo[idx] = { quem: 'auditor', texto }
        return novo
      })
    }
    try {
      for (let i = 0; i < 130; i++) {
        let est: { ok: boolean; estado: string; resposta?: string; erro?: string; modelo?: string }
        try {
          est = await post<{ ok: boolean; estado: string; resposta?: string; erro?: string; modelo?: string }>(
            '/auditor/estado',
            { id: jobId },
          )
          falhasSeguidas = 0
        } catch {
          // Falha transitoria de sondagem (hub a piscar, rede) nao pode matar
          // a espera: so desiste apos 5 falhas seguidas (~10 s).
          falhasSeguidas++
          if (falhasSeguidas >= 5) throw new Error('sondagem falhou 5 vezes seguidas')
          await new Promise((r) => setTimeout(r, 2000))
          continue
        }
        ultimo = est.estado
        if (est.estado === 'ok') {
          const normMod = (m: string) => m.trim().replace(/^raven-local\//i, 'ollama/')
          if (pergunta && est.modelo && modelosQ.data?.atual && normMod(est.modelo) !== normMod(modelosQ.data.atual)) {
            registarLacuna(pergunta, `respondeu via fallback ${est.modelo} (configurado ${modelosQ.data.atual} falhou)`)
          }
          concluirResposta(est.resposta || '')
          setEstadoAgente('online')
          break
        }
        if (est.estado === 'erro') {
          if (pergunta) registarLacuna(pergunta, est.erro || 'erro do provider')
          concluirResposta(
            MSG.naoRespondeu(est.erro || 'erro desconhecido') +
              (pergunta ? `\n${escolher(MSG.lacunaAnotadaVariantes)}` : ''),
          )
          setEstadoAgente('erro')
          break
        }
        await new Promise((r) => setTimeout(r, 2000))
      }
      if (ultimo === 'a_correr') {
        if (pergunta) registarLacuna(pergunta, 'timeout de sondagem (110s+)')
        concluirResposta(
          escolher(MSG.aindaAPensarVariantes) +
            (pergunta ? `\n${escolher(MSG.lacunaAnotadaVariantes)}` : ''),
        )
      }
    } catch {
      if (pergunta) registarLacuna(pergunta, 'sondagem falhou (hub/rede)')
      concluirResposta(
        escolher(MSG.naoContactouVariantes) +
          (pergunta ? `\n${escolher(MSG.lacunaAnotadaVariantes)}` : ''),
      )
      setEstadoAgente('erro')
    }
  }

  // Retoma a espera se houve F5 a meio de uma pergunta: o id do job fica
  // guardado ao enviar e e limpo ao concluir (o hub continua o job mesmo com
  // a pagina recarregada; sem isto a resposta perdia-se na conversa).
  useEffect(() => {
    let jobId: string | null = null
    try {
      jobId = localStorage.getItem('auditor-palacio-job-v1')
    } catch {
      jobId = null
    }
    if (!jobId) return
    let cancelado = false
    setEsperando(true)
    setEstadoAgente('pensando')
    void (async () => {
      await acompanharJob(jobId as string)
      if (cancelado) return
      try {
        localStorage.removeItem('auditor-palacio-job-v1')
      } catch {
        /* sem persistencia local */
      }
      setEsperando(false)
      setEstadoAgente((atual) => (atual === 'pensando' ? 'online' : atual))
    })()
    return () => {
      cancelado = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const enviarParaAgente = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const limpo = draftMsg.trim()
    if (!limpo) return
    // /clear: limpa a conversa local (a leva atual fica marcada como ja
    // relatada, para o relatorio nao reaparecer de imediato).
    if (limpo === '/clear') {
      setThread([])
      setDraftMsg('')
      if (auditoria) {
        const chave = auditoria.urgentes.map((u) => String(u.id)).join(',')
        ultimoRelatorioRef.current = chave
        try {
          localStorage.setItem('auditor-palacio-relatorio-v1', chave)
          localStorage.removeItem('auditor-palacio-job-v1')
        } catch {
          /* sem persistencia local */
        }
      }
      return
    }
    // /oi: refresh a serio — busca a auditoria fresca ao hub (nao o cache do
    // polling), sincroniza a query do pai e junta o estado do provider.
    if (limpo === '/oi') {
      setDraftMsg('')
      try {
        const fresco = await get<{ auditoria?: PalacioAuditoria }>(
          `/agenda?fonte=palacio&dia=${encodeURIComponent(diaAtual)}`,
        )
        const aud = fresco.auditoria
        if (!aud) throw new Error('sem auditoria')
        const ids = aud.urgentes.map((u) => String(u.id))
        const chave = ids.join(',')
        ultimoRelatorioRef.current = chave
        try {
          localStorage.setItem('auditor-palacio-relatorio-v1', chave)
        } catch {
          /* sem persistencia local */
        }
        queryClient.setQueryData<{ auditoria?: PalacioAuditoria }>(['palacio', diaAtual], (anterior) =>
          anterior ? { ...anterior, auditoria: aud } : anterior,
        )
        const linhaProvider = ultimoErro
          ? `\n${MSG.provedorFalhou(ultimoErro.modelo, ultimoErro.erro)}`
          : ''
        const texto = formatarListaDetalhada(aud, tarefasAtrasadas, chamadosAbertos ?? [], emergencias ?? []) + linhaProvider
        setThread((prev) => [...prev, { quem: 'auditor', texto }])
      } catch {
        setThread((prev) => [
          ...prev,
          { quem: 'auditor', texto: escolher(MSG.semLigacaoVariantes) },
        ])
      }
      return
    }
    // Banco local zero-token: pergunta simples responde do retrato que o
    // widget ja tem, sem acordar o provider (ate o saber local se esgotar).
    const local = respostaLocal(limpo)
    if (local !== null) {
      if (esperando) return
      setThread((prev) => [...prev, { quem: 'marcus', texto: limpo }])
      setDraftMsg('')
      setEsperando(true)
      setEstadoAgente('pensando')
      await new Promise((r) => setTimeout(r, 450))
      setThread((prev) => [...prev, { quem: 'auditor', texto: local }])
      // Elo do utilizador (Marcus, 12/12): @agente digitado na pergunta
      // tambem toca o sino no caminho local (no provider, o hub ja o faz
      // em auditor_perguntar — aqui nao duplicar).
      void post('/auditor/mencao', { origem: 'goblin-chat-user', texto: limpo, fio_id: `widget-user-${Date.now()}` }).catch(() => undefined)
      void post('/auditor/mencao', { origem: 'goblin-chat', texto: local, fio_id: 'widget-local' }).catch(() => undefined)
      setEsperando(false)
      setEstadoAgente('online')
      return
    }
    if (esperando) return
    setThread((prev) => [...prev, { quem: 'marcus', texto: limpo }])
    setDraftMsg('')
    setEsperando(true)
    setEstadoAgente('pensando')
    adicionar.mutate({
      dia: diaAtual,
      tipo: 'tarefa',
      texto: `Marcus → Auditor: ${limpo}`,
      prioridade: 'media',
    })
    // Continuidade zero-codigo no hub: o widget anexa o fim da conversa
    // (capado) a pergunta que ja ia ao provider, para ele continuar o fio
    // (historia/jogo em varias mensagens). Respostas locais nao usam isto.
    // Batch C: 12 mensagens x 400 chars quando a pergunta tem anáfora
    // (e ele/isso/esse/aquele/#ID), senao 8 x 240 — fio mais longo so
    // quando o fio e preciso, sem inflar cada corrida.
    const temAnafora = /\b(e|ele|ela|isso|esse|essa|aquele|aquela|desse|dessa|dele|dela|#\d+)\b/i.test(limpo)
    const historico = thread
      .slice(temAnafora ? -12 : -8)
      .map((m) => `${m.quem === 'marcus' ? 'Marcus' : 'Goblin'}: ${m.texto.slice(0, temAnafora ? 400 : 240)}`)
      .join('\n')
    const mensagemAoHub = historico
      ? `Historico recente da conversa (so para continuidade; responde apenas a pergunta nova):\n${historico}\nMarcus: ${limpo}`
      : limpo
    const textoNorm = limpo.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    const pesada =
      limpo.length > 140 ||
      /(detalhe|plano|analisa|producao|montar|como criar|como fazer|passo a passo)/.test(textoNorm)
    if (pesada) {
      setPerguntaPesada(limpo.slice(0, 80))
      setThread((prev) => [
        ...prev,
        {
          quem: 'auditor',
          texto:
            'A farejar isto com o pulso marcado — conteúdo grande, Marcus: vou pesquisar nos segmentos, avaliar e montar a resposta aqui no fio. Se demorar, fica «a processar» no pulso.',
        },
      ])
    }
    try {
      const criado = await post<{ ok: boolean; id: string }>('/auditor/perguntar', {
        mensagem: mensagemAoHub,
      })
      try {
        localStorage.setItem('auditor-palacio-job-v1', criado.id)
      } catch {
        /* sem persistencia local */
      }
      await acompanharJob(criado.id, limpo)
    } catch {
      registarLacuna(limpo, 'sem contacto com o hub')
      setThread((prev) => [
        ...prev,
        {
          quem: 'auditor',
          texto: `${escolher(MSG.naoContactouVariantes)}\n${escolher(MSG.lacunaAnotadaVariantes)}`,
        },
      ])
      setEstadoAgente('erro')
    } finally {
      try {
        localStorage.removeItem('auditor-palacio-job-v1')
      } catch {
        /* sem persistencia local */
      }
      setPerguntaPesada('')
      setEsperando(false)
      setEstadoAgente((atual) => (atual === 'pensando' ? 'online' : atual))
    }
  }
  const formAgenteRef = useRef<HTMLFormElement | null>(null)
  const aprovarResposta = (sim: boolean) => {
    const proposta = [...thread].reverse().find((m) => m.quem === 'auditor')?.texto || ''
    void post('/auditor/aprovacao', { decisao: sim ? 'sim' : 'nao', trecho: proposta.slice(0, 220) }).catch(() => undefined)
    setDraftMsg(sim ? 'Sim — aprovo o texto proposto.' : 'Não aprovo — ajusta o texto, por favor.')
    window.setTimeout(() => formAgenteRef.current?.requestSubmit(), 60)
  }
  const marcarInvocacaoLida = (id: string) => {
    void post('/auditor/invocacoes/marcar', {
      id,
      estado: 'lido',
      operador: true,
      nota: 'vista no painel do sino do widget',
    })
      .catch(() => undefined)
      .finally(() => {
        void queryClient.invalidateQueries({ queryKey: ['auditor-invocacoes'] })
        void queryClient.invalidateQueries({ queryKey: ['auditor-bancada'] })
        void queryClient.invalidateQueries({ queryKey: ['auditor-pulso'] })
      })
  }
  const pegarInvocacao = (id: string) => {
    void post('/auditor/invocacoes/pegar', { id, autor: 'Marcus', operador: true })
      .catch(() => undefined)
      .finally(() => {
        void queryClient.invalidateQueries({ queryKey: ['auditor-invocacoes'] })
        void queryClient.invalidateQueries({ queryKey: ['auditor-bancada'] })
        void queryClient.invalidateQueries({ queryKey: ['auditor-pulso'] })
      })
  }
  const responderPatch = (id: string, aplicar: boolean) => {
    void post(aplicar ? '/auditor/patch/aplicar' : '/auditor/patch/rejeitar', { id })
      .catch(() => undefined)
      .finally(() => {
        void queryClient.invalidateQueries({ queryKey: ['auditor-patches-chat'] })
        void queryClient.invalidateQueries({ queryKey: ['auditor-bancada'] })
        void queryClient.invalidateQueries({ queryKey: ['auditor-pulso'] })
      })
  }
  const fechados = (dia?.itens ?? []).filter((i) => i.feito && i.tipo !== 'publicacao')
  const amanha = somarDias(diaAtual, 1)
  const todosHoje = [...obrigacoes, ...tarefas, ...fechados]
  const filhosDe = (paiId: number) => todosHoje.filter((i) => i.subtarefa_de === paiId)
  const idsVisiveis = new Set([...obrigacoes, ...tarefas].map((i) => i.id))
  const progressoDe = (item: PalacioItem) => {
    const f = filhosDe(item.id)
    return f.length ? `${f.filter((x) => x.feito).length}/${f.length} subtarefas` : ''
  }

  const criarRapido = (ev: React.FormEvent) => {
    ev.preventDefault()
    const limpo = novoTexto.trim()
    if (!limpo) return
    adicionar.mutate(
      {
        dia: diaAtual,
        tipo: novaHora ? 'obrigacao' : 'tarefa',
        texto: limpo,
        hora: novaHora.trim() || undefined,
        prioridade: 'media',
      },
      {
        onSuccess: () => {
          setNovoTexto('')
          setNovaHora('')
          setMostraForm(false)
        },
      },
    )
  }

  const criarSub = (ev: React.FormEvent, pai: PalacioItem) => {
    ev.preventDefault()
    const limpo = (subDraft[pai.id] || '').trim()
    if (!limpo) return
    adicionar.mutate(
      {
        dia: pai.dia,
        tipo: pai.tipo,
        texto: limpo,
        prioridade: pai.prioridade,
        subtarefa_de: pai.id,
      },
      {
        onSuccess: () => setSubDraft((d) => ({ ...d, [pai.id]: '' })),
      },
    )
  }

  const blocoSubs = (pai: PalacioItem) => {
    const filhos = filhosDe(pai.id)
    return (
      <div className="border-t border-line/40 bg-panel2/30 py-1 pl-10 pr-3.5">
        {filhos.map((f) =>
          f.feito ? (
            <button
              key={f.id}
              type="button"
              onClick={() => marcarFeito.mutate({ id: f.id, feito: false })}
              className="flex items-center gap-2 py-1 text-left text-[11px] text-muted line-through hover:text-txt"
              title="Clique para reabrir"
            >
              <Check size={11} className="shrink-0 text-ok" />
              <span className="truncar">{f.texto}</span>
            </button>
          ) : (
            <LinhaPalacio
              key={f.id}
              item={f}
              etiqueta={`${f.prioridade} · sub de #${pai.id}`}
              compacto
              aoConcluir={() => marcarFeito.mutate({ id: f.id, feito: true })}
              aoAdiar={() =>
                atualizar.mutate({ id: f.id, dados: { dia: amanha, prazo: amanha } })
              }
            />
          ),
        )}
        {subAberta === pai.id ? (
          <form onSubmit={(e) => criarSub(e, pai)} className="mt-1 flex items-center gap-1.5 py-1">
            <input
              type="text"
              value={subDraft[pai.id] ?? ''}
              onChange={(e) => setSubDraft((d) => ({ ...d, [pai.id]: e.target.value }))}
              placeholder="Nova subtarefa..."
              className="input min-w-[160px] flex-1"
              autoFocus
            />
            <button
              type="submit"
              disabled={adicionar.isPending || !(subDraft[pai.id] || '').trim()}
              className="touch-alvo rounded-[8px] bg-accent px-2.5 py-1 text-[11px] font-semibold text-bg disabled:opacity-50"
            >
              Adicionar
            </button>
            <button
              type="button"
              onClick={() => setSubAberta(null)}
              className="touch-alvo rounded-[7px] border border-line bg-panel px-2 py-1 text-[11px] text-muted hover:text-txt"
            >
              Fechar
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setSubAberta(pai.id)}
            className="flex items-center gap-1 py-1 text-[11px] text-muted hover:text-accent"
          >
            <Plus size={11} /> Subtarefa
          </button>
        )}
      </div>
    )
  }

  if (agente) {
    const comentarioAgente = erroLigacao
      ? fraseSemLigacao
      : ultimoErro
        ? MSG.provedorFalhou(ultimoErro.modelo, ultimoErro.erro)
        : auditoria
          ? auditoria.urgentes.length
            ? MSG.formatarAlerta(
                auditoria.urgentes.map((u) => String(u.id)),
                auditoria.postadas,
                auditoria.total,
              )
            : MSG.formatarTudoEmDia(auditoria.postadas, auditoria.total)
          : MSG.aCarregar
    return (
      <section className="rounded-[12px] border border-line bg-panel">
        <header className="flex items-start gap-4 border-b border-line px-3.5 py-3">
          <div className="shrink-0">
            <AvatarGoblin tamanho="grande" estado={estadoVisivel} rotulo={rotuloEstado} animacao={goblinAnimacao} chamadas={contagensSino.reduce((a, b) => a + b, 0)} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="truncate text-[17px] font-bold tracking-tight text-txt">Goblin</div>
              <span
                className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
                  modelosQ.data?.contexto_modo === 'completo'
                    ? 'border-[#c9a227]/50 bg-[#c9a227]/15 text-[#c9a227]'
                    : 'border-line bg-panel2 text-muted'
                }`}
                title={
                  modelosQ.data?.contexto_modo === 'completo'
                    ? 'Contexto Completo ativo (retrato + contexto extra)'
                    : 'Contexto Leve ativo (retrato enxuto — boca fria)'
                }
              >
                {modelosQ.data?.contexto_modo === 'completo' ? 'CTX COMPLETO' : 'CTX LEVE'}
              </span>
              <span
                className={`ml-auto rounded-full px-2 py-0.5 text-[9.5px] font-bold ${seloEstado.classe}`}
                title={ESTADO_ROTULO[estadoVisivel]}
              >
                {seloEstado.texto}
              </span>
              <button
                type="button"
                onClick={() => {
                  const novo = !somLigado
                  setSomLigado(novo)
                  if (novo) tocarSomSinoGoblin()
                }}
                aria-label={somLigado ? 'Silenciar aviso sonoro' : 'Ativar aviso sonoro'}
                title={somLigado ? 'Silenciar aviso sonoro' : 'Ativar aviso sonoro'}
                className="inline-flex items-center rounded-[6px] border border-line bg-panel2 px-2 py-1 text-muted hover:text-txt"
              >
                {somLigado ? <Volume2 size={12} /> : <VolumeX size={12} />}
              </button>
            </div>
            <div className="mt-0.5 truncate text-[11px] text-muted">
              {MSG.subtituloChat}
            </div>
            <div
              className="mt-0.5 truncate text-[11px] font-semibold text-cat-teal"
              title={pulsoLacuna || atividadeCabecalho}
            >
              {atividadeCabecalho}
            </div>
            {pulsoQ.data?.estrelinhas?.impulso ? (
              <div
                className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-[#c9a227]/90"
                title={pulsoQ.data.estrelinhas.impulso}
              >
                {pulsoQ.data.estrelinhas.impulso}
              </div>
            ) : null}
            <div className="mt-1.5 flex flex-wrap items-center">
              <GoblinEstrelinhasBar estrelinhas={pulsoQ.data?.estrelinhas} />
            </div>
          </div>
        </header>
        <div className="px-3.5 py-3">
          <div ref={threadScrollRef} className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
          {(!auditoria || erroLigacao || ultimoErro) && (
            <div className="max-w-[92%] rounded-[10px] rounded-tl-sm bg-panel2 px-2.5 py-2 text-[12px] text-txt whitespace-pre-wrap">
              {comentarioAgente}
            </div>
          )}
          {thread.map((m, i) => {
            const pedeAprovacao =
              m.quem === 'auditor' &&
              i === thread.length - 1 &&
              !esperando &&
              /aprova/i.test(m.texto) &&
              /\?\s*$/.test(m.texto.trim())
            const mostrarPlacar = m.quem === 'auditor' && /placar/i.test(m.texto) && governanca
            const maxPlacar = mostrarPlacar
              ? Math.max(governanca.Marcus || 0, governanca.Raven || 0, governanca.Mercurio || 0, 1)
              : 1
            return (
              <div
                key={i}
                className={
                  m.quem === 'marcus'
                    ? 'ml-auto max-w-[92%] whitespace-pre-wrap rounded-[10px] rounded-tr-sm bg-accent/15 px-2.5 py-2 text-[12px] text-txt'
                    : 'max-w-[92%] rounded-[10px] rounded-tl-sm bg-panel2 px-2.5 py-2 text-[12px] text-txt'
                }
              >
                {m.quem === 'marcus' ? (
                  m.texto
                ) : (
                  <GoblinTextoDigitado
                    texto={m.texto}
                    animar={i === thread.length - 1 && i >= initialThreadLenRef.current}
                  />
                )}
                {mostrarPlacar ? (
                  <div className="mt-1.5 space-y-1">
                    {(['Marcus', 'Raven', 'Mercurio'] as const).map((dono) => (
                      <div key={dono} className="flex items-center gap-1.5 text-[10px] text-muted">
                        <span className="w-14 shrink-0 font-semibold text-txt">{dono}</span>
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-panel">
                          <span
                            className="block h-full rounded-full bg-accent"
                            style={{ width: `${Math.round(((governanca[dono] || 0) / maxPlacar) * 100)}%` }}
                          />
                        </span>
                        <span className="tabular-nums">{governanca[dono] || 0}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
                {pedeAprovacao ? (
                  <div className="mt-1.5 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => aprovarResposta(true)}
                      className="touch-alvo rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-bg"
                    >
                      Sim, aprovo
                    </button>
                    <button
                      type="button"
                      onClick={() => aprovarResposta(false)}
                      className="touch-alvo rounded-full border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt"
                    >
                      Não aprovo
                    </button>
                  </div>
                ) : null}
              </div>
            )
          })}
          {esperando && (
            <div className="max-w-[92%] animate-pulse rounded-[10px] rounded-tl-sm bg-panel2 px-2.5 py-2 text-[12px] text-muted">
              {`${MSG.aEscreverVariantes[Math.floor(segundosEspera / 15) % MSG.aEscreverVariantes.length]}${segundosEspera > 0 ? ` ${segundosEspera}s` : ''}`}
            </div>
          )}
          </div>
          <form ref={formAgenteRef} onSubmit={enviarParaAgente} className="mt-2 flex items-end gap-1.5">
            <textarea
              value={draftMsg}
              onChange={(e) => setDraftMsg(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  formAgenteRef.current?.requestSubmit()
                }
              }}
              placeholder={MSG.placeholder}
              rows={4}
              style={{ minHeight: 88 }}
              className="input min-w-0 flex-1 resize-none [field-sizing:content] max-h-40"
              aria-label={MSG.placeholder}
            />
            <button
              type="submit"
              disabled={!draftMsg.trim() || adicionar.isPending || esperando}
              className="touch-alvo inline-flex items-center gap-1 rounded-[8px] bg-accent px-2.5 py-1.5 text-[11px] font-semibold text-bg disabled:opacity-50"
            >
              <Send size={12} /> Responder
            </button>
          </form>
          <div className="text-[10px] text-muted">{MSG.rodape}</div>
          <div className="mt-1.5">
            {(patchesChatQ.data?.patches || []).map((patch) => (
              <div
                key={patch.id}
                className="mb-1.5 rounded-[8px] border border-accent/50 bg-accent/10 p-2 text-[11px] text-muted"
              >
                <div className="font-mono text-[9px] font-bold uppercase tracking-wide text-accent">
                  Patch de aprendizagem · {patch.alvo}
                </div>
                <p className="mt-0.5 leading-relaxed text-txt">{patch.frase}</p>
                {patch.fonte ? <p className="mt-0.5">Fonte: {patch.fonte}</p> : null}
                {patch.teste_pergunta ? <p className="mt-0.5 italic">Teste: “{patch.teste_pergunta}”</p> : null}
                <div className="mt-1.5 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => responderPatch(patch.id, true)}
                    className="touch-alvo rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-bg"
                  >
                    Aplicar patch
                  </button>
                  <button
                    type="button"
                    onClick={() => responderPatch(patch.id, false)}
                    className="touch-alvo rounded-full border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-txt"
                  >
                    Rejeitar
                  </button>
                </div>
              </div>
            ))}
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <nav
                aria-label="Painéis do Goblin"
                className="flex flex-row flex-wrap gap-x-3 gap-y-2 sm:w-[188px] sm:shrink-0 sm:flex-col sm:flex-nowrap"
              >
                {menuGrupos.map((g) => (
                  <div key={g.titulo} className="flex flex-col gap-0.5">
                    <div className="text-[9px] font-bold uppercase tracking-wide text-muted">{g.titulo}</div>
                    {g.itens.map((it) => {
                      const ativa = painelAberto === it.chave
                      const dest = !!it.destaque && (it.count || 0) > 0
                      return (
                        <button
                          key={it.chave}
                          type="button"
                          aria-pressed={ativa}
                          onClick={() => abrirPainel(it.chave, it.malhaId)}
                          className={`flex items-center gap-1.5 rounded-[7px] border px-2 py-1 text-left text-[11px] font-medium ${
                            ativa
                              ? 'border-accent/60 bg-accent/10 text-accent'
                              : dest
                                ? 'border-err/50 bg-err/10 text-err'
                                : 'border-line bg-panel text-muted hover:text-txt'
                          }`}
                        >
                          <span className={ativa ? 'text-accent' : dest ? 'text-err' : 'text-muted'}>{it.icone}</span>
                          <span className="min-w-0 flex-1 truncate">{it.rotulo}</span>
                          {it.count != null ? <span className="tabular-nums text-[10px]">{it.count}</span> : null}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </nav>
              <div className="min-w-0 flex-1">
            {fichaMalha && painelAberto === fichaMalha.id ? (
              <div className="max-h-52 overflow-y-auto rounded-[8px] border border-line bg-panel2 p-2 text-[11px] text-muted">
                <div className="font-mono text-[9px] uppercase tracking-wide text-accent">malha:{fichaMalha.id}</div>
                <div className="text-[12px] font-semibold text-txt">{fichaMalha.titulo}</div>
                {fichaMalha.slots_vivos?.some((s) => /sem mudanc/i.test(s.texto)) &&
                (pulsoQ.data as { quando?: string } | undefined)?.quando ? (
                  <p className="mt-0.5 text-[10px] text-muted">
                    sem mudança desde {dataHoraLocal((pulsoQ.data as { quando?: string }).quando || '')}
                  </p>
                ) : null}
                {fichaMalha.quando_usar ? <p className="mt-1 leading-relaxed">{fichaMalha.quando_usar}</p> : null}
                {fichaMalha.rotina ? (
                  <div className="mt-1">
                    <MarkdownSimples texto={fichaMalha.rotina} />
                  </div>
                ) : null}
                {fichaMalha.passo ? (
                  <p className="mt-1">
                    <span className="font-semibold text-txt">Passo:</span> {fichaMalha.passo}
                  </p>
                ) : null}
                {fichaMalha.aprovacao ? (
                  <p className="mt-0.5">
                    <span className="font-semibold text-txt">Aprovação:</span> {fichaMalha.aprovacao}
                  </p>
                ) : null}
                {fichaMalha.sugestao ? <p className="mt-1 italic">Sugestão: {fichaMalha.sugestao}</p> : null}
                {fichaMalha.slots_vivos?.slice(0, 2).map((s, i) => {
                  const chaveCru = `${fichaMalha.id}:${s.segmento}`
                  const migalhas = migalhasDe(s.texto)
                  const resumo = (migalhas[0] || limparCru(s.texto)).slice(0, 160)
                  return (
                    <div key={i} className="mt-1 rounded-[6px] border border-line bg-panel p-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[9px] font-bold uppercase text-accent">{s.segmento}</span>
                        <button
                          type="button"
                          onClick={() => setCruAberto((e) => ({ ...e, [chaveCru]: !e[chaveCru] }))}
                          className="ml-auto text-[9px] font-medium text-muted hover:text-accent"
                          aria-expanded={!!cruAberto[chaveCru]}
                        >
                          {cruAberto[chaveCru] ? 'fechar cru' : 'texto cru'}
                        </button>
                      </div>
                      {cruAberto[chaveCru] ? (
                        <p className="mt-0.5 max-h-40 overflow-y-auto whitespace-pre-wrap break-words">
                          {s.texto.slice(0, 1200)}
                        </p>
                      ) : (
                        <>
                          <p className="mt-0.5 leading-snug">{resumo}</p>
                          {migalhas.length > 1 ? (
                            <ul className="mt-1 space-y-0.5">
                              {migalhas.slice(1, 6).map((miga, j) => (
                                <li key={j} className="truncate text-[10px] text-muted" title={miga}>
                                  · {miga.slice(0, 130)}
                                </li>
                              ))}
                              {migalhas.length > 6 ? (
                                <li className="text-[10px] italic text-muted">
                                  +{migalhas.length - 6} guardados no pulso
                                </li>
                              ) : null}
                            </ul>
                          ) : null}
                        </>
                      )}
                    </div>
                  )
                })}
                {fichaMalha.nao_inventar ? (
                  <p className="mt-1 text-warn">Não inventar: {fichaMalha.nao_inventar}</p>
                ) : null}
              </div>
            ) : null}
            {painelAberto === 'marcus' ? (
              <div className="rounded-[8px] border border-ok/40 bg-ok/10 p-2 text-[11px]">
                <div className="font-semibold text-txt">
                  Precisa de você — {marcusChamados.length} decisão(ões) pendente(s)
                </div>
                {marcusChamados.length ? (
                  marcusChamados.map((c) => (
                    <p key={c.id} className="mt-0.5 leading-snug text-muted">
                      <span className="text-txt">{c.assunto}</span> · {c.ultimo_de} ·{' '}
                      {dataHoraLocal(c.ultimo_quando)}
                    </p>
                  ))
                ) : (
                  <p className="mt-0.5 text-muted">Nenhuma decisão pendente para ti agora.</p>
                )}
                <p className="mt-1 text-[10px] text-muted">
                  As decisões com botões Sim/Não aparecem nos patches acima quando o Goblin as propõe.
                </p>
                <p className="mt-0.5 text-[10px] text-muted">
                  No sino, @Marcus tem {sinoMapa.Marcus || 0} pendentes — métrica distinta: decisões aqui, chamadas
                  lá.
                </p>
              </div>
            ) : null}
            {painelAberto === 'sino-raven' || painelAberto === 'sino-mercurio' || painelAberto === 'sino-marcus' ? (
              <div className="rounded-[8px] border border-accent/40 bg-accent/10 p-2 text-[11px] text-muted">
                <span className="font-semibold text-txt">
                  Sino @{
                    painelAberto === 'sino-raven' ? 'Raven' : painelAberto === 'sino-mercurio' ? 'Mercurio' : 'Marcus'
                  } —{' '}
                  {(painelAberto === 'sino-raven'
                    ? sinoMapa.Raven
                    : painelAberto === 'sino-mercurio'
                      ? sinoMapa.Mercurio
                      : sinoMapa.Marcus) || 0}{' '}
                  pendentes
                </span>
                <p className="mt-0.5">
                  Raven {sinoMapa.Raven || 0} · Mercurio {sinoMapa.Mercurio || 0} · Marcus{' '}
                  {sinoMapa.Marcus || 0} pendentes — a ronda lê na ordem do sino.
                </p>
                {(() => {
                  const agentePanel =
                    painelAberto === 'sino-raven' ? 'Raven' : painelAberto === 'sino-mercurio' ? 'Mercurio' : 'Marcus'
                  const norm = (c?: string) => (c || '').toLowerCase().replace('ú', 'u')
                  const lista = (invocacoesQ.data?.invocacoes || []).filter(
                    (inv) =>
                      (inv.estado === 'pendente' || inv.estado === 'em_curso') &&
                      (norm(inv.citado).startsWith(agentePanel.toLowerCase()) ||
                        (agentePanel === 'Mercurio' && norm(inv.citado).startsWith('mercur'))),
                  )
                  return (
                    <>
                      {lista.slice(0, 3).map((inv) => (
                        <p key={inv.id} className="mt-1 flex items-start gap-1.5 leading-snug">
                          <span className="min-w-0 flex-1 truncate" title={limparCru(inv.trecho || '')}>
                            {limparCru(inv.trecho || '') || 'chamado no sino'}
                            {inv.quando ? <span className="text-muted"> · {dataHoraLocal(inv.quando)}</span> : null}
                          </span>
                          {inv.estado === 'em_curso' ? (
                            <span className="shrink-0 text-accent">
                              em curso
                              {inv.lease_expira_em
                                ? ` · lease ${Math.max(0, Math.round((new Date(inv.lease_expira_em).getTime() - Date.now()) / 60000))}min`
                                : ''}
                              {inv.lease_epoch ? ` · epoch ${inv.lease_epoch}` : ''}
                            </span>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => pegarInvocacao(inv.id)}
                            className="shrink-0 rounded border border-accent/50 bg-accent/15 px-1.5 py-0.5 text-[9px] font-semibold text-accent hover:bg-accent/25"
                          >
                            {(inv as { estado?: string }).estado === 'em_curso' ? 'renovar' : 'pegar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => marcarInvocacaoLida(inv.id)}
                            className="shrink-0 rounded border border-accent/50 bg-accent/15 px-1.5 py-0.5 text-[9px] font-semibold text-accent hover:bg-accent/25"
                          >
                            lida
                          </button>
                        </p>
                      ))}
                      {lista.length > 3 ? (
                        <p className="mt-0.5 text-muted">+{lista.length - 3} guardados no livrinho.</p>
                      ) : null}
                      {!lista.length ? (
                        <p className="mt-0.5 text-muted">Nada pendente para @{agentePanel} agora.</p>
                      ) : null}
                    </>
                  )
                })()}
                <button
                  type="button"
                  onClick={() => setCruAberto((e) => ({ ...e, sino: !e.sino }))}
                  className="mt-0.5 text-[9px] font-medium text-muted hover:text-accent"
                  aria-expanded={!!cruAberto.sino}
                >
                  {cruAberto.sino ? 'fechar cru' : 'texto cru do sino'}
                </button>
                {cruAberto.sino ? (
                  <p className="mt-0.5 max-h-32 overflow-y-auto whitespace-pre-wrap break-words">
                    {sinoPeca?.estado || 'sem retorno do sino nesta batida.'}
                  </p>
                ) : null}
                <p className="mt-0.5 text-[10px]">
                  A ronda lê e responde no fio; sem ronda, fica pendente visível na Bancada.
                </p>
              </div>
            ) : null}
            {painelAberto === 'placar' ? (
              <div className="rounded-[8px] border border-accent/40 bg-accent/10 p-2 text-[11px]">
                <div className="font-semibold text-txt">
                  Placar da Mesa
                  {(() => {
                    const ord = (['Marcus', 'Raven', 'Mercurio'] as const)
                      .map((d) => ({ d, n: governanca?.[d] ?? 0 }))
                      .sort((a, b) => b.n - a.n)
                    const lider = ord[0]
                    return (
                      <>
                        {lider && lider.n > 0 ? (
                          <span className="text-accent">
                            {' '}
                            — na frente: {lider.d === 'Mercurio' ? 'Mercúrio' : lider.d} ({lider.n})
                          </span>
                        ) : (
                          <span className="text-muted"> — empatado a zero</span>
                        )}
                      </>
                    )
                  })()}
                </div>
                <div className="mt-1.5 space-y-1">
                  {(['Marcus', 'Raven', 'Mercurio'] as const)
                    .map((d) => ({ d, n: governanca?.[d] ?? 0 }))
                    .sort((a, b) => b.n - a.n)
                    .map((x) => {
                      const mx = Math.max(1, ...(['Marcus', 'Raven', 'Mercurio'] as const).map((d) => governanca?.[d] ?? 0))
                      return (
                        <div key={x.d} className="flex items-center gap-1.5">
                          <span className="w-[68px] shrink-0 text-txt">
                            {x.d === 'Mercurio' ? 'Mercúrio' : x.d}
                          </span>
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel">
                            <span
                              className="block h-full rounded-full bg-accent"
                              style={{ width: `${Math.round((x.n / mx) * 100)}%` }}
                            />
                          </span>
                          <span className="tabular-nums text-muted">{x.n}</span>
                        </div>
                      )
                    })}
                </div>
                <p className="mt-1 text-[10px] text-muted">
                  A casa do jogo dele: o pulso atualiza a cada batida, sem despejar o texto cru da Mesa.
                </p>
              </div>
            ) : null}
            {painelAberto === 'palco-post' ? (
              <div className="rounded-[8px] border border-line bg-panel p-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-txt">Palco — últimos posts e pendências</span>
                  <button
                    type="button"
                    onClick={() => navegar('palco')}
                    className="ml-auto rounded-[6px] border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent hover:bg-accent/20"
                  >
                    abrir Palco
                  </button>
                </div>
                {auditoria ? (
                  <>
                    <p className="mt-0.5 text-muted">
                      {auditoria.postadas}/{auditoria.total} postadas · {auditoria.futuras_sem_foto.length} futuras
                      sem foto
                    </p>
                    {[...auditoria.vencidas.slice(0, 3), ...auditoria.hoje_nao_postadas.slice(0, 3)].map((p) => (
                      <p key={p.id} className="mt-0.5 leading-snug text-muted">
                        <span className="font-semibold text-txt">#{p.id}</span> {(p.texto || '').slice(0, 60)} ·{' '}
                        <span
                          className={
                            p.estado_post === 'nao_publicado' ? 'font-semibold text-err' : 'text-warn'
                          }
                        >
                          {p.dia}
                          {p.hora ? ` ${p.hora}` : ''} ·{' '}
                          {p.estado_post === 'nao_publicado'
                            ? 'não postado'
                            : p.estado_post === 'planejado'
                              ? 'planejado'
                              : p.estado_post === 'ideia'
                                ? 'ideia'
                                : p.estado_post || 'pendente'}
                        </span>
                      </p>
                    ))}
                    {!auditoria.vencidas.length && !auditoria.hoje_nao_postadas.length ? (
                      <p className="mt-0.5 text-muted">Nenhuma publicação pendente no palco agora.</p>
                    ) : null}
                  </>
                ) : (
                  <p className="mt-0.5 text-muted">Palco a carregar…</p>
                )}
              </div>
            ) : null}
            {painelAberto === 'pendencias-goblin' ? (
              <div className="rounded-[8px] border border-warn/40 bg-warn/10 p-2 text-[11px]">
                <div className="font-semibold text-txt">
                  Pendências do Goblin — {pendGoblinCount}
                </div>
                <p className="mt-0.5 text-muted">
                  Lacunas ligadas: {lacunasLigadas.length} · patches propostos: {patchesPropostos.length} · sino
                  pendentes: {contagensSino.reduce((a, b) => a + b, 0)}
                </p>
                {lacunasLigadas.slice(0, 3).map((l, i) =>
                  l ? (
                    <p key={i} className="mt-0.5 truncate text-muted" title={l}>
                      · {l.slice(0, 110)}
                    </p>
                  ) : null,
                )}
                {patchesPropostos.slice(0, 2).map((p) => (
                  <p key={p.id} className="mt-0.5 truncate text-muted" title={p.frase || ''}>
                    · Patch: {(p.frase || '').slice(0, 90)}
                  </p>
                ))}
                <p className="mt-1 text-[10px] text-muted">
                  A fila de aprendizado dele: ele cita e anota; eu destilo/aplico na rotina, com o teu Sim/Não nos
                  patches acima.
                </p>
              </div>
            ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      id="hoje-bloco-palacio"
      className="rounded-[12px] border border-line bg-panel"
    >
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <span className="text-cat-teal">
          <Check size={14} />
        </span>
        <span className="font-semibold">Palácio de hoje</span>
        <span className="rounded-full bg-panel2 px-2 py-0.5 text-[11px] tabular-nums text-muted">
          {obrigacoes.length + tarefas.length} abertas
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMostraForm((v) => !v)}
            className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[11px] text-txt hover:border-accent"
          >
            <Plus size={12} />
            <span>Nova</span>
          </button>
          <button
            type="button"
            onClick={() => navegar('agenda')}
            className="text-[11px] text-muted hover:text-txt"
          >
            agenda
          </button>
        </div>
      </header>

      {erroLigacao && (
        <div className="mx-3.5 mt-2.5 rounded-[8px] border border-err/40 bg-err/10 p-2.5">
          <div className="flex items-center gap-1.5">
            <AvatarGoblin tamanho="pequeno" estado={estadoVisivel} rotulo={rotuloEstado} animacao={goblinAnimacao} chamadas={contagensSino.reduce((a, b) => a + b, 0)} />
            <span className="text-[11px] font-semibold text-err">{MSG.semLigacaoTitulo}</span>
          </div>
          <div className="mt-0.5 text-[10px] text-err/80">
            {fraseSemLigacaoBanner}
          </div>
        </div>
      )}

      {ultimoErro && !erroLigacao && (
        <div className="mx-3.5 mt-2.5 rounded-[8px] border border-err/40 bg-err/10 p-2.5">
          <div className="flex items-center gap-1.5">
            <AvatarGoblin tamanho="pequeno" estado={estadoVisivel} rotulo={rotuloEstado} animacao={goblinAnimacao} chamadas={contagensSino.reduce((a, b) => a + b, 0)} />
            <span className="text-[11px] font-semibold text-err">{MSG.provedorTitulo}</span>
          </div>
          <div className="mt-0.5 text-[10px] text-err/80">
            {MSG.provedorFalhou(ultimoErro.modelo, ultimoErro.erro)}
          </div>
        </div>
      )}

      {!ocultarBannerGoblin &&
        auditoria &&
        (auditoria.urgentes.length > 0 ||
          tarefasAtrasadas.length > 0 ||
          (chamadosAbertos?.length ?? 0) > 0 ||
          auditoria.inconsistencias.length > 0 ||
          auditoria.futuras_sem_foto.length > 0) && (
          <div className="mx-3.5 mt-2.5 rounded-[8px] border border-warn/40 bg-warn/10 p-2.5">
            <div className="flex items-center gap-1.5">
              <AvatarGoblin tamanho="pequeno" estado={estadoVisivel} rotulo={rotuloEstado} animacao={goblinAnimacao} chamadas={contagensSino.reduce((a, b) => a + b, 0)} />
              <span className="text-[11px] font-semibold text-txt">Goblin</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${seloEstado.classe}`}
                title={ESTADO_ROTULO[estadoVisivel]}
              >
                {seloEstado.texto}
              </span>
              <button
                type="button"
                onClick={() => {
                  const novo = !somLigado
                  setSomLigado(novo)
                  if (novo) tocarSomSinoGoblin()
                }}
                aria-label={somLigado ? 'Silenciar aviso sonoro' : 'Ativar aviso sonoro'}
                title={somLigado ? 'Silenciar aviso sonoro' : 'Ativar aviso sonoro'}
                className="ml-auto inline-flex items-center rounded-[6px] border border-line bg-panel p-1 text-muted hover:text-txt"
              >
                {somLigado ? <Volume2 size={12} /> : <VolumeX size={12} />}
              </button>
            </div>
            <div className="mt-0.5 text-[10px] text-muted">
              {MSG.subtituloBanner}
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-warn">
              <AlertTriangle size={12} /> {MSG.tituloUrgencias}
              <span className="ml-auto text-[10px] font-normal text-muted">
                {auditoria.postadas}/{auditoria.total} postadas
              </span>
            </div>
            {auditoria.urgentes.map((item) => (
              <div key={item.id} className="mt-1 truncate text-[11px] text-txt">
                <span className="font-mono font-bold">#{item.id}</span> {item.dia} · {item.texto}{' '}
                <span className="text-muted">({item.estado_post || 'não postada'})</span>
              </div>
            ))}
            {tarefasAtrasadas.map((item) => (
              <div key={`t-${item.id}`} className="mt-1 truncate text-[11px] text-txt">
                <span className="font-mono font-bold">#{item.id}</span> {item.dia} · {item.texto}{' '}
                <span className="text-muted">(tarefa aberta)</span>
              </div>
            ))}
            {(chamadosAbertos ?? []).map((c) => (
              <div key={c.id} className="mt-1 truncate text-[11px] text-txt">
                <span className="font-mono font-bold">{c.id}</span> {c.assunto}{' '}
                <span className="text-muted">
                  (último @{c.ultimo_de} em {c.ultimo_quando ? dataHoraLocal(c.ultimo_quando) : '—'}, para {c.para})
                </span>
              </div>
            ))}
            {auditoria.inconsistencias.map((inc) => (
              <div key={inc} className="mt-1 text-[11px] font-semibold text-red-300">
                {inc}
              </div>
            ))}
            <div className="mt-1 text-[10px] text-muted">
              {auditoria.futuras_sem_foto.length} futuras sem foto ·{' '}
              {auditoria.fora_campanha.length} fora da campanha
            </div>
            {listaTocaia.length > 0 && (
              <div className="mt-2 rounded-[8px] border border-amber-400/35 bg-amber-400/10 p-2">
                <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-amber-200">
                  <Bell size={11} />
                  <span>Na tocaia ({listaTocaia.length})</span>
                </div>
                <div className="mt-1 flex flex-col gap-1">
                  {listaTocaia.map((t) => (
                    <div key={`toc-${t.id}`} className="flex items-center gap-1.5 text-[11px] text-txt">
                      <span className="font-mono text-[10px] font-bold text-amber-200">#{t.id}</span>
                      <span className="min-w-0 flex-1 truncate">{t.titulo}</span>
                      <span
                        className={`shrink-0 rounded-full border px-1.5 py-0.2 text-[9.5px] font-semibold ${
                          t.estado === 'feita'
                            ? 'border-ok/45 bg-ok/15 text-ok'
                            : t.estado === 'fazendo'
                              ? 'border-sky-400/45 bg-sky-400/15 text-sky-200'
                              : 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                        }`}
                      >
                        {t.estado}
                      </span>
                      <button
                        type="button"
                        onClick={() => void alternarTocaia(t.id)}
                        title="Remover da tocaia do Goblin"
                        className="shrink-0 text-[10px] text-muted hover:text-err"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      {mostraForm && (
        <form
          onSubmit={criarRapido}
          className="flex flex-wrap items-center gap-1.5 border-b border-line bg-panel2/50 px-3.5 py-2"
        >
          <input
            type="text"
            value={novoTexto}
            onChange={(e) => setNovoTexto(e.target.value)}
            placeholder="Nova tarefa ou obrigação para hoje..."
            className="input min-w-[180px] flex-1"
            autoFocus
          />
          <input
            type="time"
            value={novaHora}
            onChange={(e) => setNovaHora(e.target.value)}
            className="input w-[104px]"
            title="Hora opcional (vira obrigação)"
          />
          <button
            type="submit"
            disabled={adicionar.isPending || !novoTexto.trim()}
            className="touch-alvo rounded-[8px] bg-accent px-3 py-1.5 text-[12px] font-semibold text-bg disabled:opacity-50"
          >
            Adicionar
          </button>
        </form>
      )}

      <div className="flex flex-col divide-y divide-line/60">
        {obrigacoes.length === 0 && tarefas.length === 0 ? (
          <p className="px-3.5 py-3 text-[12px] text-muted">
            sem tarefas pendentes do Palácio hoje.
          </p>
        ) : (
          <>
            {obrigacoes
              .filter((o) => !o.subtarefa_de || !idsVisiveis.has(o.subtarefa_de))
              .map((o) => (
                <div key={`o${o.id}`}>
                  <LinhaPalacio
                    item={o}
                    etiqueta={`${o.subtarefa_de && !idsVisiveis.has(o.subtarefa_de) ? `↳ sub de #${o.subtarefa_de} · ` : ''}${o.hora || '--:--'} · obrigação${progressoDe(o) ? ` · ${progressoDe(o)}` : ''}`}
                    destaque
                    compacto={compacto}
                    vistoTooltip={vistoTooltip}
                    acompanhando={Boolean(tarefasTocaia[String(o.id)])}
                    aoAlternarTocaia={() => void alternarTocaia(o.id)}
                    aoConcluir={() => marcarFeito.mutate({ id: o.id, feito: true })}
                    aoAdiar={() => atualizar.mutate({ id: o.id, dados: { dia: amanha, prazo: amanha } })}
                  />
                  {blocoSubs(o)}
                </div>
              ))}
            {tarefas
              .filter((t) => !t.subtarefa_de || !idsVisiveis.has(t.subtarefa_de))
              .map((t) => (
                <div key={`t${t.id}`}>
                  <LinhaPalacio
                    item={t}
                    etiqueta={`${t.subtarefa_de && !idsVisiveis.has(t.subtarefa_de) ? `↳ sub de #${t.subtarefa_de} · ` : ''}${t.prioridade}${t.materia ? ` · ${t.materia}` : ''}${progressoDe(t) ? ` · ${progressoDe(t)}` : ''}`}
                    compacto={compacto}
                    vistoTooltip={vistoTooltip}
                    acompanhando={Boolean(tarefasTocaia[String(t.id)])}
                    aoAlternarTocaia={() => void alternarTocaia(t.id)}
                    aoConcluir={() => marcarFeito.mutate({ id: t.id, feito: true })}
                    aoAdiar={() => atualizar.mutate({ id: t.id, dados: { dia: amanha, prazo: amanha } })}
                  />
                  {blocoSubs(t)}
                </div>
              ))}
          </>
        )}
      </div>

      {fechados.length > 0 && (
        <div className="border-t border-line/70 px-3.5 py-2">
          <button
            type="button"
            onClick={() => setMostraFeitos((v) => !v)}
            className="flex items-center gap-1 text-[11px] text-muted hover:text-txt"
          >
            {mostraFeitos ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <span>{fechados.length} concluída(s) hoje</span>
          </button>
          {mostraFeitos && (
            <div className="mt-1.5 flex flex-col gap-1">
              {fechados.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => marcarFeito.mutate({ id: f.id, feito: false })}
                  className="flex items-center gap-2 text-left text-[11px] text-muted line-through hover:text-txt"
                  title="Clique para reabrir"
                >
                  <Check size={11} className="text-ok" />
                  <span className="truncar">{f.texto}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Encerramento do dia */}
      {!ocultarFecho && (
      <footer className="border-t border-line bg-panel2/40 px-3.5 py-2">
        {dia?.fechado ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-ok">
              <Lock size={12} />
              Dia encerrado ({fechados.length} concluída(s))
            </span>
            <button
              type="button"
              onClick={() => reabrirDia.mutate(diaAtual)}
              className="inline-flex items-center gap-1 rounded border border-line px-2 py-0.5 text-muted hover:text-txt"
            >
              <RotateCcw size={11} />
              <span>Reabrir dia</span>
            </button>
          </div>
        ) : confirmarFecho ? (
          <div className="flex flex-col gap-2">
            <input
              type="text"
              value={notaFecho}
              onChange={(e) => setNotaFecho(e.target.value)}
              placeholder="Conclusão breve do dia (opcional)..."
              className="input"
            />
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmarFecho(false)}
                className="rounded border border-line px-2.5 py-1 text-[11px] text-muted hover:text-txt"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={fecharDia.isPending}
                onClick={() =>
                  fecharDia.mutate(
                    {
                      dia: diaAtual,
                      conclusoes: notaFecho.trim() ? [notaFecho.trim()] : [],
                    },
                    {
                      onSuccess: () => {
                        setNotaFecho('')
                        setConfirmarFecho(false)
                      },
                    },
                  )
                }
                className="rounded bg-accent px-2.5 py-1 text-[11px] font-semibold text-bg"
              >
                Confirmar encerramento
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>Fechamento diário do Palácio</span>
            <button
              type="button"
              onClick={() => setConfirmarFecho(true)}
              className="inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-txt hover:border-accent"
            >
              <Lock size={11} />
              <span>Encerrar o dia</span>
            </button>
          </div>
        )}
      </footer>
      )}
    </section>
  )
}

export function PalacioAtrasadosCard({
  atrasados,
  recolherApos,
  compacto,
}: {
  atrasados: PalacioItem[]
  recolherApos: number
  compacto?: boolean
}) {
  const marcarFeito = useFeitoPalacio()
  const atualizar = useUpdatePalacio()
  const [aberto, setAberto] = useState(() => atrasados.length <= recolherApos)
  const [processandoLote, setProcessandoLote] = useState(false)
  const [confirmarLote, setConfirmarLote] = useState<'hoje' | 'feito' | null>(null)

  if (atrasados.length === 0) return null

  const diaHoje = hoje()

  const executarLote = async (acao: 'hoje' | 'feito') => {
    setProcessandoLote(true)
    try {
      for (const item of atrasados) {
        if (acao === 'feito') {
          await marcarFeito.mutateAsync({ id: item.id, feito: true })
        } else {
          await atualizar.mutateAsync({
            id: item.id,
            dados: { dia: diaHoje, prazo: diaHoje },
          })
        }
      }
      setConfirmarLote(null)
    } finally {
      setProcessandoLote(false)
    }
  }

  return (
    <section
      id="hoje-bloco-atrasados"
      className="rounded-[12px] border border-err/35 bg-panel"
    >
      <header className="flex flex-wrap items-center gap-2 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className="text-err">
            <AlertTriangle size={14} />
          </span>
          <span className="font-semibold text-txt">Palácio atrasado</span>
          <span className="rounded-full bg-err/15 px-2 py-0.5 text-[11px] tabular-nums text-err">
            {atrasados.length}
          </span>
          <span className="ml-1 text-[11px] text-muted">
            {aberto ? 'recolher' : 'toque para expandir'}
          </span>
          <span className="ml-auto text-muted">
            {aberto ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
        </button>
      </header>

      {aberto && (
        <div className="border-t border-line">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 bg-panel2/50 px-3.5 py-2 text-[11px]">
            <span className="text-muted">Ação em lote para {atrasados.length} item(ns):</span>
            {confirmarLote ? (
              <div className="flex items-center gap-1.5">
                <span className="text-warn">
                  {confirmarLote === 'feito' ? 'Concluir todos?' : 'Trazer todos para hoje?'}
                </span>
                <button
                  type="button"
                  disabled={processandoLote}
                  onClick={() => void executarLote(confirmarLote)}
                  className="rounded bg-err px-2 py-0.5 font-semibold text-white disabled:opacity-50"
                >
                  {processandoLote ? 'Aplicando...' : 'Confirmar'}
                </button>
                <button
                  type="button"
                  disabled={processandoLote}
                  onClick={() => setConfirmarLote(null)}
                  className="rounded border border-line px-2 py-0.5 text-muted"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmarLote('hoje')}
                  className="touch-alvo rounded-[7px] border border-line bg-panel px-2 py-1 text-[11px] text-txt hover:border-accent"
                >
                  Mover lote p/ hoje
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmarLote('feito')}
                  className="touch-alvo rounded-[7px] border border-ok/40 bg-ok/10 px-2 py-1 text-[11px] text-ok hover:bg-ok/20"
                >
                  Concluir lote
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col divide-y divide-line/60">
            {atrasados.map((item) => (
              <LinhaPalacio
                key={item.id}
                item={item}
                etiqueta={`prazo ${item.prazo} · ${item.dias_atraso}d atrás`}
                destaque
                compacto={compacto}
                rotuloAdiar="Hoje"
                aoConcluir={() => marcarFeito.mutate({ id: item.id, feito: true })}
                aoAdiar={() =>
                  atualizar.mutate({ id: item.id, dados: { dia: diaHoje, prazo: diaHoje } })
                }
              />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

function LinhaPalacio({
  item,
  etiqueta,
  destaque,
  compacto,
  rotuloAdiar = '+1d',
  vistoTooltip,
  acompanhando,
  aoAlternarTocaia,
  aoConcluir,
  aoAdiar,
}: {
  item: PalacioItem
  etiqueta: string
  destaque?: boolean
  compacto?: boolean
  rotuloAdiar?: string
  vistoTooltip?: string
  acompanhando?: boolean
  aoAlternarTocaia?: () => void
  aoConcluir: () => void
  aoAdiar: () => void
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 px-3.5 ${
        compacto ? 'py-2' : 'py-2.5'
      }`}
    >
      <button
        type="button"
        onClick={aoConcluir}
        className="flex min-w-0 flex-1 items-start gap-2.5 text-left hover:opacity-85"
        title="Marcar como concluída"
      >
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-line text-transparent hover:border-ok hover:text-ok">
          <Check size={11} />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium text-txt" title={item.texto}>
            {item.texto}
          </span>
          <span className={`block text-[11px] ${destaque ? 'text-warn' : 'text-muted'}`}>
            {etiqueta}
          </span>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        {vistoTooltip && (
          <span
            title={vistoTooltip}
            className="inline-flex items-center gap-1 rounded-[7px] border border-line/70 bg-bg/70 px-1.5 py-1 text-[10px] text-muted"
          >
            <Eye size={10} className="text-ok/80" />
            <span>Visto</span>
          </span>
        )}
        {aoAlternarTocaia && (
          <button
            type="button"
            onClick={aoAlternarTocaia}
            title={
              acompanhando
                ? 'Na tocaia do Goblin — clique para parar de acompanhar'
                : 'Colocar esta tarefa na tocaia do Goblin (avisa no diff e som quando mudar)'
            }
            className={`touch-alvo inline-flex items-center gap-1 rounded-[7px] border px-2 py-1 text-[11px] transition ${
              acompanhando
                ? 'border-amber-400/55 bg-amber-400/15 font-medium text-amber-200'
                : 'border-line bg-panel2 text-muted hover:border-amber-400/50 hover:text-amber-200'
            }`}
          >
            <Bell size={11} />
            <span>{acompanhando ? 'Na tocaia' : 'Acompanhar'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={aoAdiar}
          className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[11px] text-muted hover:border-accent hover:text-txt"
        >
          <CalendarClock size={11} />
          <span>{rotuloAdiar}</span>
        </button>
        <button
          type="button"
          onClick={aoConcluir}
          className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-ok/40 bg-ok/10 px-2 py-1 text-[11px] text-ok hover:bg-ok/20"
        >
          <Check size={11} />
          <span>Feito</span>
        </button>
      </div>
    </div>
  )
}
