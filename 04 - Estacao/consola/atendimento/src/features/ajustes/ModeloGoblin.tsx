/**
 * Seletor de provider/modelo do Goblin.
 *
 * A escolha e gravada nas preferencias do painel e imposta na chamada
 * (`opencode run --model <provider/modelo>`), por isso o modelo mostrado e o
 * mesmo que o servidor usa — deixa de haver divergencia entre pedido e real.
 */

import { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { get, post } from '../../lib/api'

type Ultimo = {
  id?: string
  estado?: string
  modelo?: string
  erro?: string
  quando?: string
}

type Catalogo = {
  ok: boolean
  atual: string
  modelos: string[]
  gerado_em?: string
  erro?: string
  som_mensagens?: boolean
  contexto_modo?: 'leve' | 'completo' | string
  ultimo?: Ultimo
}

const URL_MODELOS = '/auditor/modelos'
const URL_MODELO = '/auditor/modelo'
const URL_PERGUNTAR = '/auditor/perguntar'
const URL_ESTADO = '/auditor/estado'

export function ModeloGoblin() {
  const queryClient = useQueryClient()
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null)
  const [provider, setProvider] = useState('')
  const [modelo, setModelo] = useState('')
  const [msg, setMsg] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [testando, setTestando] = useState(false)
  const [somMensagens, setSomMensagens] = useState<boolean | null>(null)
  const [contextoModo, setContextoModo] = useState<'leve' | 'completo'>('leve')

  const carregar = async (forcar = false) => {
    setCarregando(true)
    setErro('')
    try {
      const dados = await get<Catalogo>(`${URL_MODELOS}${forcar ? '?forcar=1' : ''}`)
      setCatalogo(dados)
      setProvider(dados.atual.split('/')[0] || '')
      setModelo(dados.atual)
      setSomMensagens(dados.som_mensagens ?? true)
      setContextoModo(dados.contexto_modo === 'completo' ? 'completo' : 'leve')
      if (dados.erro) setErro(dados.erro)
    } catch (e) {
      setErro((e as Error).message || 'falhou ao ler o catalogo de modelos')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    void carregar()
  }, [])

  const providers = useMemo(() => {
    const nomes = new Set((catalogo?.modelos ?? []).map((m) => m.split('/')[0]))
    return [...nomes].sort()
  }, [catalogo])

  const doProvider = useMemo(() => {
    const todos = catalogo?.modelos ?? []
    return provider ? todos.filter((m) => m.startsWith(`${provider}/`)) : todos
  }, [catalogo, provider])

  const mudarProvider = (novo: string) => {
    setProvider(novo)
    setMsg('')
    if (!modelo.startsWith(`${novo}/`)) {
      const primeiro =
        (catalogo?.modelos ?? []).find((m) => m.startsWith(`${novo}/`)) ?? ''
      setModelo(primeiro)
    }
  }

  const guardar = async () => {
    setGuardando(true)
    setMsg('')
    setErro('')
    try {
      const r = await post<{ ok: boolean; modelo: string }>(URL_MODELO, { modelo })
      setMsg(`Guardado: ${r.modelo}. A proxima pergunta ao Goblin usa este modelo.`)
      setCatalogo((c) => (c ? { ...c, atual: r.modelo } : c))
    } catch (e) {
      setErro((e as Error).message || 'falhou ao guardar o modelo')
    } finally {
      setGuardando(false)
    }
  }

  const guardarSom = async (valor: boolean) => {
    const anterior = somMensagens
    setSomMensagens(valor)
    setMsg('')
    setErro('')
    try {
      await post('/preferencias', { goblin: { som_mensagens: valor } })
      void queryClient.invalidateQueries({ queryKey: ['auditor-modelos'] })
      setMsg(
        valor
          ? 'Som ligado: o Goblin apita a cada mensagem dele.'
          : 'Som desligado: o Goblin fica mudo nas mensagens (o alerta de urgentes continua).',
      )
    } catch (e) {
      setSomMensagens(anterior)
      setErro((e as Error).message || 'falhou ao guardar a preferencia de som')
    }
  }

  const guardarContextoModo = async (valor: 'leve' | 'completo') => {
    const anterior = contextoModo
    setContextoModo(valor)
    setMsg('')
    setErro('')
    try {
      await post('/preferencias', { goblin: { contexto_modo: valor } })
      void queryClient.invalidateQueries({ queryKey: ['auditor-modelos'] })
      setMsg(
        valor === 'completo'
          ? 'Contexto Completo ligado: conversa recebe contexto extra no Ollama (ate 2200 chars).'
          : 'Contexto Leve ligado: apenas retrato enxuto (boca fria minima).',
      )
    } catch (e) {
      setContextoModo(anterior)
      setErro((e as Error).message || 'falhou ao guardar o modo de contexto')
    }
  }

  const alterado = Boolean(catalogo && modelo && modelo !== catalogo.atual)

  const atualizarUltimo = async () => {
    try {
      const dados = await get<Catalogo>(URL_MODELOS)
      setCatalogo((c) => (c ? { ...c, ultimo: dados.ultimo } : dados))
    } catch {
      /* o erro do teste ja e mostrado abaixo */
    }
  }

  const testar = async () => {
    setTestando(true)
    setMsg('')
    setErro('')
    try {
      const criado = await post<{ ok: boolean; id: string }>(URL_PERGUNTAR, {
        mensagem: 'TESTE DE LIGACAO — responde apenas: ok',
      })
      let estado = 'a_correr'
      let resposta = ''
      let falha = ''
      for (let tentativa = 0; tentativa < 120; tentativa++) {
        await new Promise((resolver) => setTimeout(resolver, 2000))
        const est = await post<{
          ok: boolean
          estado: string
          resposta?: string
          erro?: string
        }>(URL_ESTADO, { id: criado.id })
        estado = est.estado
        resposta = est.resposta || ''
        falha = est.erro || ''
        if (estado === 'ok' || estado === 'erro') break
      }
      if (estado === 'ok') {
        setMsg(`Modelo respondeu: ${resposta.slice(0, 120)}`)
        setErro('')
      } else if (estado === 'erro') {
        setErro(falha || 'o modelo falhou sem mensagem')
        setMsg('')
      } else {
        setErro('o teste nao terminou em 4 minutos')
      }
    } catch (e) {
      setErro((e as Error).message || 'falhou ao testar o modelo')
    } finally {
      setTestando(false)
      await atualizarUltimo()
    }
  }

  return (
    <div className="rounded-[9px] border border-line bg-panel2 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-txt">Goblin — provider e modelo</span>
        <span className="rounded-full border border-line bg-panel px-2 py-0.5 font-mono text-[10px] text-muted">
          {catalogo?.atual ?? '—'}
        </span>
        {alterado && (
          <span className="rounded-full border border-warn/50 bg-warn/15 px-2 py-0.5 text-[10px] font-bold uppercase text-warn">
            por guardar
          </span>
        )}
      </div>
      <p className="mt-1 text-[11px] text-muted">
        A escolha entra na chamada <code>opencode run --model …</code>, por isso o
        modelo que o Goblin usa e sempre este. Catalogo lido de{' '}
        <code>opencode models</code>
        {catalogo?.gerado_em
          ? ` · atualizado ${new Date(catalogo.gerado_em).toLocaleString('pt-BR')}`
          : ''}
        .
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <select
          value={provider}
          onChange={(e) => mudarProvider(e.target.value)}
          className="input w-[150px]"
          aria-label="Provider do Goblin"
          disabled={carregando || guardando}
        >
          {providers.length === 0 && <option value="">—</option>}
          {providers.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={modelo}
          onChange={(e) => {
            setModelo(e.target.value)
            setMsg('')
          }}
          className="input min-w-[240px] flex-1"
          aria-label="Modelo do Goblin"
          disabled={carregando || guardando}
        >
          {doProvider.length === 0 && <option value="">—</option>}
          {doProvider.map((m) => (
            <option key={m} value={m}>
              {provider ? m.slice(provider.length + 1) : m}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={guardando || carregando || !alterado}
          onClick={() => void guardar()}
          className="touch-alvo rounded-[8px] bg-accent px-3 py-1.5 text-[12px] font-semibold text-bg disabled:opacity-50"
        >
          {guardando ? 'A guardar…' : 'Guardar'}
        </button>
        <button
          type="button"
          disabled={carregando || testando}
          onClick={() => void carregar(true)}
          className="touch-alvo rounded-[8px] border border-line px-3 py-1.5 text-[12px] text-muted hover:text-txt disabled:opacity-50"
        >
          Atualizar catalogo
        </button>
        <button
          type="button"
          disabled={carregando || guardando || testando}
          onClick={() => void testar()}
          className="touch-alvo rounded-[8px] border border-line px-3 py-1.5 text-[12px] text-muted hover:text-txt disabled:opacity-50"
          title="Envia uma pergunta minima ao Goblin com o modelo guardado e mostra a resposta ou o erro (cota, limite, modelo indisponivel)"
        >
          {testando ? 'A testar…' : 'Testar modelo guardado'}
        </button>
      </div>

      <label className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-txt">
        <input
          type="checkbox"
          checked={somMensagens !== false}
          disabled={carregando || guardando}
          onChange={(e) => void guardarSom(e.target.checked)}
        />
        <span>Som em cada mensagem do Goblin</span>
        <span className="text-muted">(o alerta de urgentes continua; o botao do widget manda no som local)</span>
      </label>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-txt">
        <span className="text-muted">Contexto da conversa:</span>
        <button
          type="button"
          disabled={carregando || guardando}
          onClick={() => void guardarContextoModo('leve')}
          className={`touch-alvo rounded-[6px] border px-2.5 py-1 text-[11px] font-semibold transition ${
            contextoModo === 'leve'
              ? 'border-[#c9a227] bg-[#c9a227]/15 text-[#c9a227]'
              : 'border-line bg-panel text-muted hover:text-txt'
          }`}
        >
          Leve
        </button>
        <button
          type="button"
          disabled={carregando || guardando}
          onClick={() => void guardarContextoModo('completo')}
          className={`touch-alvo rounded-[6px] border px-2.5 py-1 text-[11px] font-semibold transition ${
            contextoModo === 'completo'
              ? 'border-[#c9a227] bg-[#c9a227]/15 text-[#c9a227]'
              : 'border-line bg-panel text-muted hover:text-txt'
          }`}
        >
          Completo
        </button>
        <span className="text-[11px] text-muted">
          {contextoModo === 'completo'
            ? '(retrato + contexto extra ate 2200 chars)'
            : '(retrato enxuto — boca fria minima)'}
        </span>
      </div>

      {carregando && <p className="mt-1 text-[11px] text-muted">a ler o catalogo…</p>}
      {catalogo?.ultimo?.estado && (
        <div
          className={`mt-2 rounded-[8px] border px-2 py-1.5 text-[11px] ${
            catalogo.ultimo.estado === 'erro'
              ? 'border-err/40 bg-err/10 text-err'
              : 'border-line bg-panel text-muted'
          }`}
        >
          <span className="font-semibold">
            {catalogo.ultimo.estado === 'erro' ? 'Ultima execucao falhou' : 'Ultima resposta OK'}
          </span>
          {catalogo.ultimo.modelo && (
            <>
              {' · '}
              <span className="font-mono">{catalogo.ultimo.modelo}</span>
            </>
          )}
          {catalogo.ultimo.quando && (
            <> · {new Date(catalogo.ultimo.quando).toLocaleString('pt-BR')}</>
          )}
          {catalogo.ultimo.erro && (
            <div className="mt-0.5 break-words whitespace-pre-wrap">{catalogo.ultimo.erro}</div>
          )}
        </div>
      )}
      {msg && <p className="mt-1 text-[11px] text-ok">{msg}</p>}
      {erro && <p className="mt-1 text-[11px] text-err">{erro}</p>}
    </div>
  )
}
