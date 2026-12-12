/**
 * Ajustes: leitura do sistema de atendimento.
 *
 * Nao ha mais publicacao. As integracoes externas (chaves locais) vivem
 * aqui: o que sobra e o estado que ajuda a operar o dia: volume da fila,
 * horas por dia e versao do hub.
 */

import { useEffect, useState } from 'react'
import type { AtendimentoStatus } from '../../types/api'
import { tokenDoPainel } from '../../lib/api'
import { ModuloAparencia } from '../../lib/ModuloAparencia'
import { PainelAcessoCelular } from '../../shell/AcessoCelular'
import {
  detectarPerfilTela,
  usePreferenciasPainel,
} from '../hoje/preferenciasHoje'
import { navegar } from '../../shell/useRota'
import { ModeloGoblin } from './ModeloGoblin'
import { PulsoGoblin } from './PulsoGoblin'

function urlPonte(rel: string): string {
  if (typeof window === 'undefined') return rel
  return window.location.port === '8770' ? `http://127.0.0.1:8776${rel}` : rel
}

function IntegracaoGemini() {
  const [chave, setChave] = useState('')
  const [configurada, setConfigurada] = useState<boolean | null>(null)
  const [msg, setMsg] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    const tok = tokenDoPainel()
    fetch(urlPonte('/ponte-admin/arte/chave-gemini'), {
      headers: tok ? { 'X-Panel-Token': tok } : undefined,
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => setConfigurada(Boolean((d as { configurada?: boolean }).configurada)))
      .catch(() => setConfigurada(false))
  }, [])

  const guardar = async () => {
    const limpa = chave.trim()
    if (limpa.length < 20) {
      setMsg('Chave curta demais — cola a chave completa da API Gemini.')
      return
    }
    setGuardando(true)
    try {
      const tok = tokenDoPainel()
      const resp = await fetch(urlPonte('/ponte-admin/arte/chave-gemini'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-Panel-Token': tok } : {}),
        },
        body: JSON.stringify({ chave: limpa }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      setConfigurada(true)
      setChave('')
      setMsg('Chave guardada localmente (gemini_key.txt, fora do git).')
    } catch (e) {
      setMsg(`Falhou ao guardar: ${(e as Error).message || 'tenta de novo.'}`)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="rounded-[9px] border border-line bg-panel2 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-txt">Gemini — gerar imagens (Debug das artes)</span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
            configurada === null
              ? 'border-line bg-panel text-muted'
              : configurada
                ? 'border-ok/50 bg-ok/15 text-ok'
                : 'border-warn/50 bg-warn/15 text-warn'
          }`}
        >
          {configurada === null
            ? 'a verificar…'
            : configurada
              ? 'configurada'
              : 'sem chave'}
        </span>
      </div>
      <p className="mt-1 text-[11px] text-muted">
        Custo: ~US$ 0,034 por imagem 1K (Nano Banana 3). Sem tier gratuito na API — a conta precisa de
        billing ativo (mín. US$ 5 pré-pagos). A chave fica só nesta máquina e nunca é mostrada de volta.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <input
          type="password"
          value={chave}
          onChange={(e) => setChave(e.target.value)}
          placeholder="Colar chave da API Gemini…"
          className="input min-w-[240px] flex-1"
          autoComplete="off"
        />
        <button
          type="button"
          disabled={guardando || !chave.trim()}
          onClick={() => void guardar()}
          className="touch-alvo rounded-[8px] bg-accent px-3 py-1.5 text-[12px] font-semibold text-bg disabled:opacity-50"
        >
          {guardando ? 'A guardar…' : 'Guardar chave'}
        </button>
      </div>
      {msg && <p className="mt-1 text-[11px] text-ok">{msg}</p>}
    </div>
  )
}

export function Ajustes({ status }: { status?: AtendimentoStatus }) {
  const { prefs, sincronizando, atualizadoEm, atualizarHoje, restaurarPadrao } =
    usePreferenciasPainel()
  const dispositivo = detectarPerfilTela()
  const itens = [
    { rotulo: 'Em aberto', valor: status?.abertos ?? 0 },
    { rotulo: 'A falar', valor: status?.vencidos ?? 0, alerta: (status?.vencidos ?? 0) > 0 },
    { rotulo: 'Sessoes hoje', valor: status?.sessoes_hoje ?? 0 },
    { rotulo: 'A agendar', valor: status?.a_agendar ?? 0, alerta: (status?.a_agendar ?? 0) > 0 },
    { rotulo: 'Retoques', valor: status?.retoques ?? 0, alerta: (status?.retoques ?? 0) > 0 },
  ]

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-3 p-4">
      <h1 className="text-[17px] font-semibold">Ajustes</h1>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <h2 className="mb-1 font-semibold">Sistema</h2>
        <p className="mb-3 text-[12px] text-muted">
          Estado atual do atendimento no hub. Os numeros seguem o mesmo
          contrato da tela Hoje.
        </p>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {itens.map((item) => (
            <div
              key={item.rotulo}
              className="rounded-[9px] border border-line bg-panel2 px-3 py-2"
            >
              <div className="text-[11px] text-muted">{item.rotulo}</div>
              <div
                className={`text-[17px] font-semibold tabular-nums ${
                  item.alerta ? 'text-warn' : 'text-txt'
                }`}
              >
                {item.valor}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-[12px] text-muted">
          <span>
            Horas por dia:{' '}
            <b className="text-txt tabular-nums">{status?.horas_por_dia ?? 0}h</b>
          </span>
          <span>
            Versao: <b className="text-txt">{status?.versao ?? '--'}</b>
          </span>
        </div>
      </section>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <h2 className="mb-1 font-semibold">Agente Goblin</h2>
        <p className="mb-3 text-[12px] text-muted">
          Provider e modelo usados quando o widget do Palácio pergunta ao Goblin.
          A escolha fica sincronizada nas preferências do painel e é forçada na
          chamada, não depende do frontmatter do agente.
        </p>
        <ModeloGoblin />
      </section>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <h2 className="mb-1 font-semibold">Pulso do Goblin</h2>
        <p className="mb-3 text-[12px] text-muted">
          Batimento zero-token do retrato quente, Teia Viva (malha de conteúdos por
          assunto em ícones/pilhas, atualizados pelo pulso), emergências do pulso,
          mapa de ZPD por tema, lacunas e correções registadas e histórico de ciclos.
          Plano em <span className="text-txt">goblin/PAGINA-PULSO-PLANO.md</span>.
        </p>
        <PulsoGoblin />
      </section>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <h2 className="mb-1 font-semibold">Integrações externas</h2>
        <p className="mb-3 text-[12px] text-muted">
          Chaves de serviços externos ficam só nesta máquina (ficheiro local ignorado pelo git) e nunca
          são mostradas de volta.
        </p>
        <IntegracaoGemini />
      </section>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <h2 className="mb-1 font-semibold">Acesso via Celular &amp; iPad</h2>
        <p className="mb-3 text-[12px] text-muted">
          Caminhos diretos para abrir o Atendimento no navegador do celular ou iPad via Tailscale ou Wi-Fi local.
        </p>
        <PainelAcessoCelular status={status} />
      </section>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <h2 className="mb-1 font-semibold">Atendimento</h2>
        <p className="text-[12px] text-muted">
          Este painel cobre clientes, agenda, financeiro e mensagens. O envio
          de mensagem abre o WhatsApp ou o perfil, e o registo fica na
          timeline do cliente.
        </p>
      </section>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Personalização do Hoje & Dispositivos</h2>
          <span className="rounded-full bg-panel2 px-2 py-0.5 text-[11px] uppercase text-muted">
            perfil atual: {dispositivo}
          </span>
        </div>
        <p className="mb-3 text-[12px] text-muted">
          Preferências sincronizadas via Hub entre PC, Mobile e iPad
          {sincronizando
            ? ' (sincronizando...)'
            : atualizadoEm
              ? ` · última gravação ${new Date(atualizadoEm).toLocaleTimeString('pt-BR')}`
              : ''}
          .
        </p>

        <div className="grid grid-cols-1 gap-2 text-[12px] sm:grid-cols-2">
          <label className="flex items-center justify-between gap-2 rounded-[9px] border border-line bg-panel2 px-3 py-2">
            <span>Layout do Hoje</span>
            <select
              value={prefs.layout}
              onChange={(e) =>
                atualizarHoje({ layout: e.target.value === 'focado' ? 'focado' : 'colunas' })
              }
              className="input w-[138px]"
            >
              <option value="colunas">2 Colunas</option>
              <option value="focado">1 Coluna</option>
            </select>
          </label>

          <label className="flex items-center justify-between gap-2 rounded-[9px] border border-line bg-panel2 px-3 py-2">
            <span>Menu iPad (768–1023px)</span>
            <select
              value={prefs.sidebar_ipad}
              onChange={(e) =>
                atualizarHoje({
                  sidebar_ipad: e.target.value === 'expandida' ? 'expandida' : 'compacta',
                })
              }
              className="input w-[138px]"
            >
              <option value="compacta">Compacto</option>
              <option value="expandida">Expandido</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navegar('hoje')}
            className="touch-alvo rounded-[8px] bg-accent px-3 py-1.5 text-[12px] font-semibold text-bg"
          >
            Abrir Hoje
          </button>
          <button
            type="button"
            onClick={restaurarPadrao}
            className="touch-alvo rounded-[8px] border border-line px-3 py-1.5 text-[12px] text-muted hover:text-txt"
          >
            Restaurar padrão do Hoje
          </button>
        </div>
      </section>

      <section className="rounded-[12px] border border-line bg-panel p-4">
        <h2 className="mb-1 font-semibold">Aparência & Tema</h2>
        <p className="mb-3 text-[12px] text-muted">
          Personalização de temas escuros, contraste e acento de cor da Estação Raven (sincronizado globalmente).
        </p>
        <ModuloAparencia />
      </section>
    </div>
  )
}
