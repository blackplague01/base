import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink, KeyRound, Smartphone, X } from 'lucide-react'
import type { AtendimentoStatus } from '../types/api'

interface RotaCelular {
  id: string
  titulo: string
  subtitulo: string
  url: string
  destaque?: boolean
}

export function PainelAcessoCelular({ status }: { status?: AtendimentoStatus }) {
  const [copiadoId, setCopiadoId] = useState<string | null>(null)
  const ac = status?.acesso_celular
  const tailscaleUrl = ac?.tailscale_url || 'https://blackplague.tail05a46b.ts.net:8443/atendimento/#/hoje'
  const tailnetUrl = ac?.tailnet_http_url || 'http://100.78.167.99:5173/atendimento/#/hoje'
  const lanUrl = ac?.lan_url || ''

  const rotas: RotaCelular[] = [
    {
      id: 'tailscale',
      titulo: 'Tailscale HTTPS · :8443 (recomendado · 5G/Wi-Fi)',
      subtitulo: 'Caminho oficial para celular e iPad (proxy direto para o Hub)',
      url: tailscaleUrl,
      destaque: true,
    },
    ...(lanUrl
      ? [
          {
            id: 'lan',
            titulo: 'Wi-Fi local via Consola (:5173/atendimento/)',
            subtitulo: 'Mesmo Wi-Fi com Vite ativo (o Hub :8770 aceita só loopback)',
            url: lanUrl,
          },
        ]
      : []),
    {
      id: 'tailnet',
      titulo: 'Tailnet HTTP via Consola (:5173/atendimento/)',
      subtitulo: 'Fallback na VPN se o Vite estiver ligado no PC',
      url: tailnetUrl,
    },
  ]

  const copiar = async (id: string, texto: string) => {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiadoId(id)
      setTimeout(() => setCopiadoId((atual) => (atual === id ? null : atual)), 1800)
    } catch {
      /* fallback silencioso se bloqueado */
    }
  }

  return (
    <div className="flex flex-col gap-2.5 text-[12px]">
      {rotas.map((r) => (
        <div
          key={r.id}
          className={`flex flex-col gap-1.5 rounded-[9px] border p-2.5 ${
            r.destaque ? 'border-accent/50 bg-accent/5' : 'border-line bg-panel2'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-txt">{r.titulo}</div>
              <div className="text-[11px] text-muted">{r.subtitulo}</div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => copiar(r.id, r.url)}
                className="inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] font-medium text-txt hover:border-accent"
              >
                {copiadoId === r.id ? <Check size={12} className="text-ok" /> : <Copy size={12} />}
                <span>{copiadoId === r.id ? 'Copiado' : 'Copiar'}</span>
              </button>
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-[7px] border border-accent/40 bg-accent/15 px-2.5 py-1 text-[11px] font-medium text-accent hover:bg-accent/25"
              >
                <ExternalLink size={12} />
                <span>Abrir</span>
              </a>
            </div>
          </div>
          <code className="break-all rounded bg-bg/70 px-2 py-1 font-mono text-[11px] text-accent2">
            {r.url}
          </code>
        </div>
      ))}

      <div className="flex items-start gap-2 rounded-[9px] border border-line bg-panel2/60 p-2.5 text-[11px] text-muted">
        <KeyRound size={14} className="mt-0.5 shrink-0 text-accent" />
        <span>
          No primeiro acesso pelo celular ou iPad, o painel pede o token configurado em{' '}
          <code className="text-txt">04 - Estacao/visor/rede.json</code> (
          <code className="text-txt">atendimento_token</code>) e guarda no navegador.
        </span>
      </div>
    </div>
  )
}

export function ModalAcessoCelular({
  aberto,
  aoFechar,
  status,
}: {
  aberto: boolean
  aoFechar: () => void
  status?: AtendimentoStatus
}) {
  useEffect(() => {
    if (!aberto) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [aberto, aoFechar])

  if (!aberto) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Acesso ao Atendimento via celular"
      onClick={aoFechar}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-[12px] border border-accent/40 bg-panel p-4 shadow-2xl"
      >
        <div className="mb-3 flex items-center justify-between border-b border-line pb-2.5">
          <div className="flex items-center gap-2">
            <Smartphone size={16} className="text-accent" />
            <h2 className="text-[14px] font-semibold text-txt">
              Atendimento no Celular &amp; iPad
            </h2>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar janela de acesso móvel"
            className="rounded-[6px] border border-line bg-panel2 p-1 text-muted hover:border-accent hover:text-txt"
          >
            <X size={14} />
          </button>
        </div>

        <PainelAcessoCelular status={status} />
      </div>
    </div>
  )
}
