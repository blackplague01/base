/**
 * Portao do atendimento. So aparece quando o backend responde 401 -- ou
 * seja, quando o acesso remoto esta ligado e falta a credencial.
 *
 * O uso local (127.0.0.1, sem token configurado) nunca ve esta tela.
 */

import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { guardarToken, tokenDoPainel } from '../lib/api'

export function PortaoToken({
  aoEntrar,
  carregando = false,
  erro = false,
}: {
  aoEntrar: () => void
  carregando?: boolean
  erro?: boolean
}) {
  const [valor, setValor] = useState(tokenDoPainel())

  const entrar = () => {
    guardarToken(valor.trim())
    aoEntrar()
  }

  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="w-full max-w-[380px] rounded-[12px] border border-line bg-panel p-5">
        <div className="mb-2 flex items-center gap-2">
          <KeyRound size={16} className="text-accent" />
          <h1 className="font-semibold">Atendimento protegido</h1>
        </div>
        <p className="mb-3 text-[12px] text-muted">
          Este painel está acessível de fora da máquina, então pede o token
          configurado em <code>04 - Estacao/visor/rede.json</code> (<code>atendimento_token</code>). Cole-o para continuar.
        </p>
        <input
          type="password"
          className="input"
          placeholder="token do atendimento"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && entrar()}
          autoFocus
        />
        {erro && !carregando && (
          <p className="mt-2 text-[11.5px] text-err">
            Token recusado (401). Confira o <code>atendimento_token</code> em <code>rede.json</code>.
          </p>
        )}
        <button
          type="button"
          disabled={!valor.trim() || carregando}
          onClick={entrar}
          className="mt-3 w-full rounded-[8px] bg-accent px-3 py-1.5 font-medium text-white disabled:opacity-50"
        >
          {carregando ? 'Validando...' : 'Entrar'}
        </button>
      </div>
    </div>
  )
}
