import { KeyRound, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { guardarToken } from '../../lib/api'
import { DebugArtes, type AlvoDebugPalco } from './DebugArtes'
import { GoblinAberturas } from './GoblinAberturas'
import { PalcoPublicacoes } from './PalcoPublicacoes'
import { useDebugArtes, usePainelMercurio, type PublicacaoHojeItem } from '../mercurio/ponteMercurio'

/**
 * Casa Palco (#/palco): o que vai ao ar, com que texto e foto, quando e se já saiu.
 * Unifica Campanhas → Publicações (Publicações) com a pilha/deck de peças (Debug das artes).
 */
export function Palco() {
  const [vistaPalco, setVistaPalco] = useState<'posts' | 'debug'>('posts')
  const [alvoDebug, setAlvoDebug] = useState<AlvoDebugPalco | null>(null)
  const mercurio = usePainelMercurio()
  const debugArtes = useDebugArtes(vistaPalco === 'debug')
  const publicacoes = useMemo(() => {
    const lista = [
      ...(mercurio.data?.publicacoes_hoje ?? []),
      ...(mercurio.data?.publicacoes_mercurio ?? []),
    ]
    const porId = new Map<string, (typeof lista)[number]>()
    for (const item of lista) {
      const chave = item.palacio_id ? `pal_${item.palacio_id}` : item.id
      if (!porId.has(chave)) porId.set(chave, item)
    }
    return Array.from(porId.values())
  }, [mercurio.data?.publicacoes_mercurio, mercurio.data?.publicacoes_hoje])

  const campanhasAtivas = (mercurio.data?.campanhas_palco ?? []).filter(
    (c) => c.estado !== 'arquivada',
  ).length
  const semFoto = publicacoes.filter((p) => !p.foto && !(p.fotos && p.fotos.length > 0)).length
  const semLink = publicacoes.filter((p) => !p.link_publicado).length

  const abrirCampanhaNoDebug = (campanhaId: number) => {
    setAlvoDebug({ campanhaId, nonce: Date.now() })
    setVistaPalco('debug')
  }

  const abrirPubNoDebug = (pub: PublicacaoHojeItem) => {
    setAlvoDebug({
      palacioId: pub.palacio_id,
      campanhaId: pub.campanha_id ?? undefined,
      nonce: Date.now(),
    })
    setVistaPalco('debug')
  }

  return (
    <div className="mx-auto flex max-w-[1260px] flex-col gap-3 p-3 sm:p-4">
      <header className="flex flex-wrap items-start justify-between gap-3 rounded-[12px] border border-line bg-panel px-4 py-3">
        <div>
          <h1 className="flex items-center gap-2 text-[17px] font-semibold text-txt">
            <Sparkles size={17} className="text-accent" />
            Palco · Publicações
          </h1>
          <p className="text-[12px] text-muted">
            O que vai ao ar no @artofblackplague, com #ID, foto, legenda e link publicado.
          </p>
        </div>

        <div className="flex flex-wrap items-start justify-end gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
          <span className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-accent tabular-nums">
            {mercurio.isLoading && !mercurio.data ? '—' : campanhasAtivas}{' '}
            {campanhasAtivas === 1 ? 'campanha' : 'campanhas'}
          </span>
          <span className="rounded-full border border-line bg-bg px-2.5 py-1 text-txt tabular-nums">
            {mercurio.isLoading && !mercurio.data ? '—' : publicacoes.length} no palco
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 tabular-nums ${
              semFoto > 0
                ? 'border-warn/45 bg-warn/10 text-warn'
                : 'border-ok/40 bg-ok/10 text-ok'
            }`}
          >
            {mercurio.isLoading && !mercurio.data ? '—' : semFoto} sem foto
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 tabular-nums ${
              semLink > 0
                ? 'border-accent2/45 bg-accent2/10 text-accent2'
                : 'border-ok/40 bg-ok/10 text-ok'
            }`}
          >
            {mercurio.isLoading && !mercurio.data ? '—' : semLink} sem link publicado
          </span>
        </div>

        <GoblinAberturas mensagens={mercurio.data?.mensagens} />
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Vista do Palco">
        {(
          [
            ['posts', 'Publicações'],
            ['debug', 'Debug das artes'],
          ] as const
        ).map(([valor, rotulo]) => (
          <button
            key={valor}
            type="button"
            role="tab"
            aria-selected={vistaPalco === valor}
            onClick={() => setVistaPalco(valor)}
            className={`rounded-full border px-3 py-1.5 text-[11.5px] font-semibold ${
              vistaPalco === valor
                ? 'border-accent/60 bg-accent/15 text-accent'
                : 'border-line bg-panel text-muted hover:text-txt'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {mercurio.isError ? (
        <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-err/50 bg-err/5 px-4 py-3">
          <KeyRound size={15} className="text-err" />
          <p className="min-w-0 flex-1 text-[12px] text-txt">
            Palco sem dados: a Ponte recusou o acesso ({String(mercurio.error)}). Se o token do painel
            não está guardado (ou está inválido) nesta sessão, introduza-o agora — o acervo e as
            publicações só carregam autenticado.
          </p>
          <button
            type="button"
            onClick={() => {
              guardarToken('')
              window.location.reload()
            }}
            className="rounded-[7px] border border-err/50 bg-err/15 px-2.5 py-1 text-[11px] font-semibold text-err hover:bg-err/25"
          >
            Introduzir token do painel
          </button>
          <button
            type="button"
            onClick={() => mercurio.refetch()}
            className="rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] font-medium text-muted hover:text-txt"
          >
            Tentar de novo
          </button>
        </div>
      ) : null}

      {vistaPalco === 'posts' ? (
        mercurio.isLoading && !mercurio.data ? (
          <div className="rounded-[12px] border border-line bg-panel px-4 py-6 text-[12px] text-muted">
            Carregando publicações do Palco…
          </div>
        ) : (
          <PalcoPublicacoes
            mercurio={mercurio.data}
            onAbrirCampanhaNoDebug={abrirCampanhaNoDebug}
            onAbrirPubNoDebug={abrirPubNoDebug}
          />
        )
      ) : (
        <DebugArtes
          dados={debugArtes.data ?? mercurio.data?.debug_artes}
          alvoInicial={alvoDebug}
          onConsumirAlvo={() => setAlvoDebug(null)}
        />
      )}
    </div>
  )
}
