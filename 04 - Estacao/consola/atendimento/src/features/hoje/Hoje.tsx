/**
 * Hoje V2: mesa de comando matinal do Marcus.
 *
 * Agrupa execucao imediata (para falar, urgencias, sessoes, confirmacoes)
 * e pulso de contexto (Palacio, Mercurio, Financeiro) com layout e ordem
 * personalizaveis e sincronizados entre PC, Mobile e iPad.
 */

import { useMemo, useState, type ReactNode, type DragEvent } from 'react'
import { hoje } from '../../lib/format'
import { navegar } from '../../shell/useRota'
import type { Cliente } from '../../types/api'
import { useAgenda } from '../agenda/useAgenda'
import { usePalacioDia } from '../agenda/usePalacio'
import { ClienteModal } from '../clientes/ClienteModal'
import { useClientes } from '../clientes/useClientes'
import { usePainelMercurio } from '../mercurio/ponteMercurio'
import { BriefingHoje, type FiltroFocoHoje } from './BriefingHoje'
import { CirculoAgentes } from './CirculoAgentes'
import { FilaFalarHoje } from './FilaFalarHoje'
import { PalacioAtrasadosCard, PalacioHojeCard } from './PalacioHojeCard'
import { PersonalizarHojeDrawer } from './PersonalizarHojeDrawer'
import {
  usePreferenciasPainel,
  ORDEM_BLOCOS_PADRAO,
  type BlocoHojeId,
  type ColunaBloco,
} from './preferenciasHoje'
import {
  AAgendarCard,
  FinanceiroHojeCard,
  LembretesHojeCard,
  PulsoMercurioCard,
  RadarUrgenciasCard,
  RetoquesHojeCard,
  SessoesHojeCard,
} from './PulsoEstudioCard'
import {
  AtividadesAgentesHojeCard,
  PublicacoesHojeCard,
} from './PublicacoesAtividadesHoje'

const BLOCOS_ESQUERDA_PADRAO = new Set<BlocoHojeId>([
  'urgencias',
  'publicacoes',
  'falar',
  'lembretes',
  'sessoes',
  'agendar',
])

const FILTRO_BLOCOS: Record<FiltroFocoHoje, Set<BlocoHojeId> | null> = {
  tudo: null,
  urgente: new Set<BlocoHojeId>(['urgencias', 'falar', 'lembretes', 'atrasados']),
  estudio: new Set<BlocoHojeId>(['sessoes', 'lembretes', 'agendar', 'retoques', 'financeiro']),
  palacio: new Set<BlocoHojeId>(['palacio', 'atrasados']),
  mercurio: new Set<BlocoHojeId>(['urgencias', 'publicacoes', 'atividades', 'mercurio']),
}

const CASA_DO_BLOCO: Record<
  BlocoHojeId,
  { nome: string; area: string; vista?: string }
> = {
  urgencias: { nome: 'Mesa', area: 'mesa' },
  atividades: { nome: 'Mesa', area: 'mesa' },
  mercurio: { nome: 'Mesa', area: 'mesa' },
  publicacoes: { nome: 'Palco', area: 'palco' },
  falar: { nome: 'Clientes', area: 'clientes', vista: 'lista' },
  lembretes: { nome: 'Clientes', area: 'clientes', vista: 'sessoes' },
  sessoes: { nome: 'Clientes', area: 'clientes', vista: 'sessoes' },
  agendar: { nome: 'Clientes', area: 'clientes', vista: 'sessoes' },
  retoques: { nome: 'Clientes', area: 'clientes', vista: 'sessoes' },
  financeiro: { nome: 'Clientes', area: 'clientes', vista: 'financeiro' },
  palacio: { nome: 'Dia', area: 'dia' },
  atrasados: { nome: 'Dia', area: 'dia' },
}

export function Hoje({ aoAbrirBusca }: { aoAbrirBusca?: () => void }) {
  const clientes = useClientes()
  const diaHoje = hoje()
  const agenda = useAgenda({ vista: 'dia', referencia: diaHoje })
  const palacio = usePalacioDia(diaHoje)
  const mercurio = usePainelMercurio()
  const {
    prefs,
    sincronizando,
    atualizadoEm,
    atualizarHoje,
    restaurarPadrao,
  } = usePreferenciasPainel()

  const [filtro, setFiltro] = useState<FiltroFocoHoje>('tudo')
  const [personalizarAberto, setPersonalizarAberto] = useState(false)
  const [clienteModalId, setClienteModalId] = useState<number | null>(null)

  const fichas = clientes.data?.clientes ?? []
  const porId = useMemo(() => new Map(fichas.map((c) => [c.id, c])), [fichas])

  const vencidos = useMemo(
    () =>
      (clientes.data?.vencidos ?? [])
        .map((id) => porId.get(id))
        .filter((c): c is Cliente => !!c),
    [clientes.data?.vencidos, porId],
  )

  const toquesHoje = useMemo(
    () =>
      fichas.filter((c) => (c.interacoes?.ultima || '').slice(0, 10) === diaHoje)
        .length,
    [fichas, diaHoje],
  )

  const sessoesHoje = agenda.data?.dia?.sessoes ?? []
  const horasHoje = agenda.data?.dia?.horas ?? 0
  const horasPorDia = agenda.data?.horas_por_dia ?? 8
  const aAgendar = agenda.data?.a_agendar ?? []
  const retoques = agenda.data?.retoques ?? []
  const lembretes = agenda.data?.lembretes ?? []
  const lembretesUrgentes = useMemo(
    () => lembretes.filter((l) => l.janela !== '48h'),
    [lembretes],
  )

  const tarefasPalacio = (palacio.data?.dia?.tarefas ?? []).filter(
    (t) => !t.feito && !t.atrasado && t.tipo !== 'publicacao',
  )
  const obrigacoesPalacio = (palacio.data?.dia?.obrigacoes ?? []).filter(
    (o) => !o.feito && !o.atrasado && o.tipo !== 'publicacao',
  )
  const atrasadosPalacio = (palacio.data?.atrasados ?? []).filter(
    (a) => a.tipo !== 'publicacao',
  )

  const urgentesMercurio =
    mercurio.data?.urgentes_lista?.length ??
    mercurio.data?.prioritarios_abertos ??
    mercurio.data?.urgentes_abertos ??
    0
  const urgentesEstritos = mercurio.data?.urgentes_abertos ?? 0
  const pendentesMercurio = mercurio.data?.pendentes_mercurio ?? 0

  const clienteEditando =
    clienteModalId !== null ? (porId.get(clienteModalId) ?? null) : null

  const compacto = prefs.densidade === 'compacta'
  const permitidosPorFiltro = FILTRO_BLOCOS[filtro]

  const colunaDe = (id: BlocoHojeId): ColunaBloco => {
    const salvo = prefs.colunas?.[id]
    if (salvo) return salvo
    return BLOCOS_ESQUERDA_PADRAO.has(id) ? 'esquerda' : 'direita'
  }

  const [arrastandoId, setArrastandoId] = useState<BlocoHojeId | null>(null)
  const [sobreId, setSobreId] = useState<BlocoHojeId | null>(null)
  const [sobreColuna, setSobreColuna] = useState<ColunaBloco | null>(null)

  const moverBlocoPara = (origem: BlocoHojeId, destino: BlocoHojeId, colunaDestino?: ColunaBloco) => {
    if (origem === destino && !colunaDestino) return
    const novaOrdem = [...prefs.ordem_blocos]
    const idxOrigem = novaOrdem.indexOf(origem)
    const idxDestino = novaOrdem.indexOf(destino)
    if (idxOrigem < 0 || idxDestino < 0) return
    novaOrdem.splice(idxOrigem, 1)
    const novoIdxDestino = novaOrdem.indexOf(destino)
    novaOrdem.splice(novoIdxDestino, 0, origem)
    const novasColunas = { ...prefs.colunas }
    if (colunaDestino) novasColunas[origem] = colunaDestino
    atualizarHoje({ ordem_blocos: novaOrdem, colunas: novasColunas })
  }

  const aoArrastarInicio = (e: DragEvent, id: BlocoHojeId) => {
    setArrastandoId(id)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', id)
  }
  const aoArrastarFim = () => {
    setArrastandoId(null)
    setSobreId(null)
    setSobreColuna(null)
  }
  const aoArrastarSobreBloco = (e: DragEvent, id: BlocoHojeId) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (arrastandoId && arrastandoId !== id) setSobreId(id)
  }
  const aoSoltarSobreBloco = (e: DragEvent, destino: BlocoHojeId) => {
    e.preventDefault()
    const origem = arrastandoId || (e.dataTransfer.getData('text/plain') as BlocoHojeId)
    if (origem && origem !== destino) moverBlocoPara(origem, destino, colunaDe(destino))
    aoArrastarFim()
  }
  const aoArrastarSobreColuna = (e: DragEvent, coluna: ColunaBloco) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setSobreColuna(coluna)
  }
  const aoSoltarSobreColuna = (e: DragEvent, coluna: ColunaBloco) => {
    e.preventDefault()
    const origem = arrastandoId || (e.dataTransfer.getData('text/plain') as BlocoHojeId)
    if (origem) {
      const novasColunas = { ...prefs.colunas, [origem]: coluna }
      atualizarHoje({ colunas: novasColunas })
    }
    aoArrastarFim()
  }

  const blocoVisivel = (id: BlocoHojeId): boolean => {
    if (prefs.ocultos.includes(id)) return false
    if (permitidosPorFiltro && !permitidosPorFiltro.has(id)) return false
    if (!prefs.ocultar_vazios) return true
    if (id === 'urgencias') {
      return (mercurio.data?.urgentes_lista?.length ?? 0) > 0 || lembretesUrgentes.length > 0
    }
    if (id === 'lembretes') return lembretes.length > 0
    if (id === 'agendar') return aAgendar.length > 0
    if (id === 'atrasados') return atrasadosPalacio.length > 0
    if (id === 'retoques') return retoques.length > 0
    return true
  }

  const renderBlocoConteudo = (id: BlocoHojeId): ReactNode => {
    switch (id) {
      case 'urgencias':
        return (
          <RadarUrgenciasCard
            key={id}
            mercurio={mercurio.data}
            lembretesUrgentes={lembretesUrgentes}
            compacto={compacto}
          />
        )
      case 'publicacoes':
        return <PublicacoesHojeCard key={id} mercurio={mercurio.data} compacto={compacto} />
      case 'atividades':
        return <AtividadesAgentesHojeCard key={id} mercurio={mercurio.data} />
      case 'falar':
        return (
          <FilaFalarHoje
            key={id}
            vencidos={vencidos}
            diasAdiarPadrao={prefs.dias_adiar_padrao}
            compacto={compacto}
            aoAbrirCliente={(c) => setClienteModalId(c.id)}
          />
        )
      case 'lembretes':
        return (
          <LembretesHojeCard
            key={id}
            lembretes={lembretes}
            compacto={compacto}
          />
        )
      case 'sessoes':
        return (
          <SessoesHojeCard
            key={id}
            sessoes={sessoesHoje}
            horasHoje={horasHoje}
            horasPorDia={horasPorDia}
            porId={porId}
            compacto={compacto}
            aoAbrirCliente={(c) => setClienteModalId(c.id)}
          />
        )
      case 'agendar':
        return <AAgendarCard key={id} itens={aAgendar} compacto={compacto} />
      case 'palacio':
        return (
          <PalacioHojeCard
            key={id}
            dia={palacio.data?.dia}
            obrigacoes={obrigacoesPalacio}
            tarefas={tarefasPalacio}
            auditoria={palacio.data?.auditoria}
            atrasadas={palacio.data?.atrasados}
            recentes={palacio.data?.recentes}
            chamadosAbertos={palacio.data?.chamados_abertos}
            erroLigacao={palacio.isError}
            agente
            compacto={compacto}
          />
        )
      case 'atrasados':
        return (
          <PalacioAtrasadosCard
            key={id}
            atrasados={atrasadosPalacio}
            recolherApos={prefs.recolher_atrasados_apos}
            compacto={compacto}
          />
        )
      case 'mercurio':
        return <PulsoMercurioCard key={id} mercurio={mercurio.data} />
      case 'financeiro':
        return (
          <FinanceiroHojeCard
            key={id}
            financeiro={clientes.data?.financeiro}
          />
        )
      case 'retoques':
        return <RetoquesHojeCard key={id} retoques={retoques} />
      default:
        return null
    }
  }

  const renderBloco = (id: BlocoHojeId): ReactNode => {
    if (!blocoVisivel(id)) return null
    const conteudo = renderBlocoConteudo(id)
    if (!conteudo) return null
    const casa = CASA_DO_BLOCO[id]
    const isOculto = prefs.ocultos.includes(id)
    const estaArrastando = arrastandoId === id
    const estaSobre = sobreId === id && arrastandoId !== null && arrastandoId !== id
    return (
      <div
        key={id}
        id={`hoje-bloco-${id}`}
        className={`flex flex-col gap-1 rounded-[10px] transition ${
          estaArrastando ? 'opacity-40 outline outline-dashed outline-accent/60' : ''
        } ${estaSobre ? 'outline outline-2 outline-accent bg-accent/5' : ''}`}
        onDragOver={(e) => aoArrastarSobreBloco(e, id)}
        onDrop={(e) => aoSoltarSobreBloco(e, id)}
      >
        <div
          draggable
          onDragStart={(e) => aoArrastarInicio(e, id)}
          onDragEnd={aoArrastarFim}
          className="flex cursor-grab items-center justify-between px-1 active:cursor-grabbing"
          title="Arraste para reordenar ou mudar de coluna"
        >
          <button
            type="button"
            draggable={false}
            onClick={() =>
              atualizarHoje({
                ocultos: isOculto
                  ? prefs.ocultos.filter(i => i !== id)
                  : [...prefs.ocultos, id],
              })}
            className="rounded-full border border-line bg-panel px-2 py-0.5 text-[10px] font-medium text-muted transition hover:border-accent hover:text-txt"
            title={isOculto ? 'Mostrar bloco' : 'Ocultar bloco'}
          >
            {isOculto ? '☰' : '×'}
          </button>
          <span className="text-[9px] font-medium text-muted select-none">
            ⠿ {casa.nome}
          </span>
          <button
            type="button"
            draggable={false}
            onClick={() => navegar(casa.area, casa.vista)}
            className="ml-2 rounded-full border border-line bg-panel px-1.5 py-0.5 text-[8px] font-medium text-muted transition hover:border-accent hover:text-txt"
            title={`Abrir casa ${casa.nome}`}
          >
            →
          </button>
        </div>
        {conteudo}
      </div>
    )
  }

  const rolarPara = (blocoId: string) => {
    const el = document.getElementById(`hoje-bloco-${blocoId}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const esquerda = prefs.ordem_blocos
    .filter((id) => colunaDe(id) === 'esquerda')
    .map(renderBloco)
    .filter(Boolean)
  const direita = prefs.ordem_blocos
    .filter((id) => colunaDe(id) === 'direita')
    .map(renderBloco)
    .filter(Boolean)
  const listaUnica = prefs.ordem_blocos.map(renderBloco).filter(Boolean)

  return (
    <div className="mx-auto flex max-w-[1260px] flex-col gap-3 p-3 sm:p-4">
      <BriefingHoje
        prefs={prefs}
        filtro={filtro}
        aoMudarFiltro={setFiltro}
        vencidosCount={vencidos.length}
        toquesHoje={toquesHoje}
        sessoesHojeCount={sessoesHoje.length}
        horasHoje={horasHoje}
        horasPorDia={horasPorDia}
        aAgendarCount={aAgendar.length}
        palacioAbertasCount={obrigacoesPalacio.length + tarefasPalacio.length}
        palacioAtrasadasCount={atrasadosPalacio.length}
        urgentesMercurio={urgentesMercurio}
        pendentesMercurio={pendentesMercurio}
        valorAReceber={clientes.data?.financeiro?.a_receber ?? 0}
        valorSemana={clientes.data?.financeiro?.semana?.contratado ?? 0}
        aoPersonalizar={() => setPersonalizarAberto(true)}
        aoAbrirBusca={aoAbrirBusca}
        aoIrParaBloco={rolarPara}
      />

      {/* Toggle global mostrar/ocultar todos os blocos */}
      <div className="flex items-center gap-2 text-[10px] text-muted">
        <button
          type="button"
          onClick={() =>
            atualizarHoje({
              ocultos:
                prefs.ocultos.length === ORDEM_BLOCOS_PADRAO.length
                  ? []
                  : [...ORDEM_BLOCOS_PADRAO],
            })}
          className="rounded border border-line bg-panel px-2 py-0.5 transition hover:border-accent hover:text-txt"
          title="Mostrar ou ocultar todos os blocos"
        >
          {prefs.ocultos.length === ORDEM_BLOCOS_PADRAO.length ? '☰ Mostrar todos' : '× Ocultar todos'}
        </button>
        <span>
          ({prefs.ocultos.length} de {ORDEM_BLOCOS_PADRAO.length} ocultos)
        </span>
      </div>

      {prefs.layout === 'colunas' && filtro === 'tudo' ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
          <div
            className={`flex min-w-0 flex-col gap-3 rounded-[10px] transition ${
              sobreColuna === 'esquerda' ? 'bg-accent/5 outline outline-dashed outline-accent/50' : ''
            }`}
            onDragOver={(e) => aoArrastarSobreColuna(e, 'esquerda')}
            onDragLeave={() => setSobreColuna(null)}
            onDrop={(e) => aoSoltarSobreColuna(e, 'esquerda')}
          >
            <CirculoAgentes mercurio={mercurio.data} atualizadoEm={atualizadoEm} />
            {esquerda}
          </div>
          <div
            className={`flex min-w-0 flex-col gap-3 rounded-[10px] transition ${
              sobreColuna === 'direita' ? 'bg-accent/5 outline outline-dashed outline-accent/50' : ''
            }`}
            onDragOver={(e) => aoArrastarSobreColuna(e, 'direita')}
            onDragLeave={() => setSobreColuna(null)}
            onDrop={(e) => aoSoltarSobreColuna(e, 'direita')}
          >
            {direita}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <CirculoAgentes mercurio={mercurio.data} atualizadoEm={atualizadoEm} />
          {listaUnica}
        </div>
      )}

      {/* Rodapé compacto de próxima ação & aprovações sempre visível */}
      <footer className="sticky bottom-2 z-10 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line bg-panel/95 px-3.5 py-2 text-[11.5px] shadow-lg backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-2 text-muted">
          <span className="font-semibold text-txt">Próxima ação:</span>
          {urgentesMercurio > 0 ? (
            <button
              type="button"
              onClick={() => rolarPara('urgencias')}
              className="text-warn hover:underline"
            >
              {urgentesMercurio} prioritário(s) no Radar
              {urgentesEstritos > 0 ? ` · ${urgentesEstritos} urgente(s)` : ''}
            </button>
          ) : vencidos.length > 0 ? (
            <button
              type="button"
              onClick={() => rolarPara('falar')}
              className="text-accent hover:underline"
            >
              {vencidos.length} contato(s) para falar hoje
            </button>
          ) : aAgendar.length > 0 ? (
            <button
              type="button"
              onClick={() => rolarPara('agendar')}
              className="text-accent hover:underline"
            >
              {aAgendar.length} cliente(s) pago(s) sem data
            </button>
          ) : (
            <span className="text-ok">Fila imediata em dia</span>
          )}
          <span className="hidden text-muted sm:inline">
            · Aprovações Marcus: {mercurio.data?.index_operacional?.divisao_obrigacoes?.marcus?.aprovacoes_pendentes ?? 0}
          </span>
        </div>
        <span className="text-[10.5px] text-muted">
          Curitiba até 15/12 · Tribo do Sol SC 16–31/12
        </span>
      </footer>

      {clienteEditando && (
        <ClienteModal
          cliente={clienteEditando}
          categorias={clientes.data?.categorias ?? []}
          etapas={clientes.data?.etapas ?? []}
          onFechar={() => setClienteModalId(null)}
        />
      )}

      <PersonalizarHojeDrawer
        aberto={personalizarAberto}
        prefs={prefs}
        sincronizando={sincronizando}
        atualizadoEm={atualizadoEm}
        aoAtualizar={atualizarHoje}
        aoRestaurar={restaurarPadrao}
        aoFechar={() => setPersonalizarAberto(false)}
      />
    </div>
  )
}
