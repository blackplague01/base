import { useEffect, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  Moon,
  SunMedium,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react'
import { tokenDoPainel } from '../../lib/api'
import type { MensagemPonte } from './ponteMercurio'

export function nomeArquivoFoto(fotoUrl?: string, assunto?: string): string {
  const limpa = (fotoUrl || '').trim()
  if (limpa.startsWith('/ponte-admin/chamado/foto?arq=')) {
    const arq = limpa.split('arq=')[1]?.split('&')[0]
    if (arq) return decodeURIComponent(arq)
  }
  const base = (assunto || 'arte-estudio')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `${base || 'arte'}.webp`
}

export async function baixarFotoChamado(fotoUrl: string, assunto?: string): Promise<void> {
  const limpa = (fotoUrl || '').trim()
  if (!limpa) return
  let href = limpa
  let revogar = false
  if (limpa.startsWith('/ponte-admin/')) {
    const rel = limpa.slice('/ponte-admin'.length)
    const tok = tokenDoPainel()
    const resp = await fetch(`${basePonteFotoUrl()}${rel}`, {
      headers: tok ? { 'X-Panel-Token': tok } : undefined,
    })
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const blob = await resp.blob()
    href = URL.createObjectURL(blob)
    revogar = true
  }
  const link = document.createElement('a')
  link.href = href
  link.download = nomeArquivoFoto(limpa, assunto)
  document.body.appendChild(link)
  link.click()
  link.remove()
  if (revogar) setTimeout(() => URL.revokeObjectURL(href), 2000)
}

export function basePonteFotoUrl(): string {
  if (typeof window === 'undefined') return '/ponte-admin'
  const { hostname, port } = window.location
  if ((hostname === '127.0.0.1' || hostname === 'localhost') && port === '8770') {
    return 'http://127.0.0.1:8778/ponte-admin'
  }
  return '/ponte-admin'
}

export function useSrcFotoChamado(foto?: string): string {
  const [blobUrl, setBlobUrl] = useState('')
  const limpa = (foto || '').trim()

  useEffect(() => {
    if (!limpa.startsWith('/ponte-admin/')) {
      setBlobUrl('')
      return
    }
    let ativo = true
    let criado = ''
    const rel = limpa.slice('/ponte-admin'.length)
    const tok = tokenDoPainel()
    fetch(`${basePonteFotoUrl()}${rel}`, {
      headers: tok ? { 'X-Panel-Token': tok } : undefined,
    })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((blob) => {
        if (!ativo) return
        criado = URL.createObjectURL(blob)
        setBlobUrl(criado)
      })
      .catch(() => {
        if (ativo) setBlobUrl('/atendimento/avatars/goblin-fallback.jpg')
      })
    return () => {
      ativo = false
      if (criado) URL.revokeObjectURL(criado)
    }
  }, [limpa])

  if (!limpa) return ''
  return limpa.startsWith('/ponte-admin/') ? blobUrl : limpa
}

export function ChamadoFotoThumb({
  foto,
  assunto,
  somenteThumb,
  tamanho = 'compacto',
  onClick,
}: {
  foto?: string
  assunto: string
  somenteThumb?: boolean
  tamanho?: 'compacto' | 'feed' | 'retrato' | 'story'
  onClick: () => void
}) {
  const src = useSrcFotoChamado(foto)
  if (!foto) return null
  if (somenteThumb) {
    const dimClasse =
      tamanho === 'story'
        ? 'aspect-[9/16] w-full rounded-[12px] bg-[#08080a]'
        : tamanho === 'retrato'
          ? 'aspect-[4/5] w-full rounded-[11px] bg-[#08080a]'
          : tamanho === 'feed'
            ? 'h-[108px] w-[108px] sm:h-[124px] sm:w-[124px] rounded-[10px] bg-[#08080a]'
            : 'h-[68px] w-[68px] rounded-[8px] bg-[#08080a]'
    return (
      <button
        type="button"
        onClick={onClick}
        title="Abrir visualização ampliada no modal"
        className={`group relative shrink-0 overflow-hidden border border-line/90 shadow-sm transition hover:border-accent ${dimClasse}`}
      >
        {src ? (
          <img
            src={src}
            alt={`Foto do chamado: ${assunto}`}
            onError={(e) => {
              if (!e.currentTarget.src.endsWith('/atendimento/avatars/goblin-fallback.jpg')) {
                e.currentTarget.src = '/atendimento/avatars/goblin-fallback.jpg'
              }
            }}
            className="h-full w-full object-contain transition duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#08080a] text-muted">
            <ImageIcon size={18} />
          </div>
        )}
        <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/80 p-1 text-accent opacity-80 ring-1 ring-white/10 transition group-hover:opacity-100">
          <ZoomIn size={11} />
        </span>
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      title="Ampliar e editar foto do chamado"
      className="group relative mt-2 inline-flex items-center gap-2 overflow-hidden rounded-[8px] border border-line bg-panel p-1 text-left transition hover:border-accent"
    >
      {src ? (
        <img
          src={src}
          alt={`Foto do chamado: ${assunto}`}
          className="h-16 w-16 rounded-[6px] bg-[#08080a] object-contain"
        />
      ) : (
        <div className="flex h-16 w-16 items-center justify-center rounded-[6px] bg-panel2 text-muted">
          <ImageIcon size={18} />
        </div>
      )}
      <div className="flex flex-col pr-2 text-[11px]">
        <span className="inline-flex items-center gap-1 font-medium text-accent group-hover:underline">
          <ZoomIn size={12} />
          <span>Ampliar / trocar foto</span>
        </span>
        <span className="text-[10px] text-muted">Abrir modal sem sair do chamado</span>
      </div>
    </button>
  )
}

export function ChamadoColunaFoto({
  foto,
  fotos,
  formato,
  assunto,
  mostrarVazio = false,
  onAbrirFoto,
}: {
  foto?: string
  fotos?: string[]
  formato?: string
  assunto: string
  mostrarVazio?: boolean
  onAbrirFoto: (fotoAlvo?: string) => void
}) {
  const galeria = Array.from(new Set([foto, ...(fotos ?? [])].filter(Boolean) as string[]))
  const ehStory = formato === 'story' || formato === 'reels'

  if (galeria.length > 1) {
    return (
      <div className="flex w-full shrink-0 flex-col gap-1.5 sm:w-[258px]">
        <div className="grid grid-cols-3 gap-1.5">
          {galeria.map((url, idx) => (
            <div key={url} className="relative">
              <ChamadoFotoThumb
                foto={url}
                assunto={`${assunto} — Lâmina ${idx + 1}`}
                somenteThumb
                tamanho="retrato"
                onClick={() => onAbrirFoto(url)}
              />
              <span className="pointer-events-none absolute left-1.5 top-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-white ring-1 ring-white/15">
                {idx + 1}/{galeria.length}
              </span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between font-mono text-[10px] text-muted">
          <span>feed 4:5 · {galeria.length} lâminas</span>
          <span className="text-accent">clique para ampliar</span>
        </div>
      </div>
    )
  }

  if (galeria.length === 1) {
    return (
      <div
        className={`shrink-0 ${
          ehStory
            ? 'w-[86px] sm:w-[116px] md:w-[132px]'
            : 'w-[94px] sm:w-[128px] md:w-[148px]'
        }`}
      >
        <ChamadoFotoThumb
          foto={galeria[0]}
          assunto={assunto}
          somenteThumb
          tamanho={ehStory ? 'story' : 'retrato'}
          onClick={() => onAbrirFoto(galeria[0])}
        />
      </div>
    )
  }

  if (!mostrarVazio) return null

  return (
    <button
      type="button"
      onClick={() => onAbrirFoto()}
      title="Anexar arte ou foto"
      className={`flex shrink-0 flex-col items-center justify-center gap-1.5 rounded-[12px] border border-dashed border-accent/40 bg-[#08080a] text-[10.5px] sm:text-[11px] text-accent transition hover:border-accent hover:bg-accent/10 ${
        ehStory
          ? 'aspect-[9/16] w-[86px] sm:w-[116px] md:w-[132px]'
          : 'aspect-[4/5] w-[94px] sm:w-[128px] md:w-[148px]'
      }`}
    >
      <ImageIcon size={20} />
      <span>+ Arte / Foto</span>
    </button>
  )
}

export function ModalFotoChamado({
  chamado,
  fotoInicial,
  salvando,
  aoFechar,
  aoSalvarFoto,
}: {
  chamado: MensagemPonte
  fotoInicial?: string
  salvando: boolean
  aoFechar: () => void
  aoSalvarFoto: (dados: {
    id: string
    foto?: string
    foto_base64?: string
    foto_nome?: string
  }) => Promise<unknown>
}) {
  const galeria = Array.from(
    new Set([chamado.foto, ...(chamado.fotos ?? [])].filter(Boolean) as string[]),
  )
  const [fotoSelecionada, setFotoSelecionada] = useState(
    fotoInicial || chamado.foto || galeria[0] || '',
  )
  const [fundoClaro, setFundoClaro] = useState(false)
  const [mostrarTexto, setMostrarTexto] = useState(false)
  const srcAtual = useSrcFotoChamado(fotoSelecionada || chamado.foto)
  const [urlInput, setUrlInput] = useState(
    chamado.foto && !chamado.foto.startsWith('/ponte-admin/') ? chamado.foto : '',
  )
  const [erro, setErro] = useState('')

  useEffect(() => {
    setFotoSelecionada(fotoInicial || chamado.foto || galeria[0] || '')
    setUrlInput(chamado.foto && !chamado.foto.startsWith('/ponte-admin/') ? chamado.foto : '')
    setErro('')
  }, [chamado.id, chamado.foto, fotoInicial])

  const indiceAtual = Math.max(0, galeria.indexOf(fotoSelecionada || galeria[0] || ''))

  const navegarSlide = (delta: number) => {
    if (galeria.length < 2) return
    const prox = (indiceAtual + delta + galeria.length) % galeria.length
    setFotoSelecionada(galeria[prox])
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar()
      if (e.key === 'ArrowLeft' && galeria.length > 1) {
        const prox = (indiceAtual - 1 + galeria.length) % galeria.length
        setFotoSelecionada(galeria[prox])
      }
      if (e.key === 'ArrowRight' && galeria.length > 1) {
        const prox = (indiceAtual + 1) % galeria.length
        setFotoSelecionada(galeria[prox])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [aoFechar, galeria, indiceAtual])

  const enviarArquivo = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErro('Selecione um arquivo de imagem (PNG, JPG, WEBP ou GIF).')
      return
    }
    if (file.size > 3 * 1024 * 1024) {
      setErro('Imagem acima de 3 MB. Reduza antes de enviar.')
      return
    }
    setErro('')
    const leitor = new FileReader()
    leitor.onload = async () => {
      const resultado = typeof leitor.result === 'string' ? leitor.result : ''
      if (!resultado) {
        setErro('Falha ao ler o arquivo selecionado.')
        return
      }
      try {
        await aoSalvarFoto({
          id: chamado.id,
          foto_base64: resultado,
          foto_nome: file.name,
        })
      } catch (e) {
        setErro(e instanceof Error ? e.message : 'Erro ao salvar foto.')
      }
    }
    leitor.readAsDataURL(file)
  }

  const aplicarUrl = async () => {
    const limpa = urlInput.trim()
    if (!limpa) {
      setErro('Informe uma URL de imagem válida ou envie um arquivo.')
      return
    }
    setErro('')
    try {
      await aoSalvarFoto({ id: chamado.id, foto: limpa })
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao atualizar URL da foto.')
    }
  }

  const removerFoto = async () => {
    setErro('')
    try {
      await aoSalvarFoto({ id: chamado.id, foto: '' })
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao remover foto.')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Foto do chamado ${chamado.assunto}`}
      onClick={aoFechar}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col gap-3 overflow-y-auto rounded-[14px] border border-accent/40 bg-panel p-3.5 shadow-2xl sm:p-4"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line pb-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted">
              <span className="rounded border border-accent/40 bg-accent/10 px-1.5 py-0.5 uppercase text-accent">
                {chamado.categoria || 'geral'}
              </span>
              {chamado.tipo_midia && (
                <span className="rounded border border-line bg-panel2 px-1.5 py-0.5 uppercase">
                  {chamado.tipo_midia}
                </span>
              )}
              <span>
                {chamado.de} → {chamado.para}
              </span>
            </div>
            <h3 className="mt-1 text-[14.5px] font-semibold leading-snug text-txt">
              {chamado.assunto}
            </h3>
            {chamado.mensagem && (
              <div className="mt-1">
                <button
                  type="button"
                  onClick={() => setMostrarTexto((v) => !v)}
                  className="text-[11px] font-medium text-accent hover:underline"
                >
                  {mostrarTexto ? 'Ocultar legenda / briefing' : 'Ver legenda / briefing junto com a arte'}
                </button>
                {mostrarTexto && (
                  <p className="mt-1.5 max-h-32 overflow-y-auto whitespace-pre-wrap rounded-[8px] border border-line bg-panel2 p-2.5 text-[12px] leading-relaxed text-txt/90">
                    {chamado.mensagem}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFundoClaro((v) => !v)}
              title="Alternar fundo entre Obsidiana (#08080a) e Papel (#ece7db) para PNGs transparentes"
              className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-panel2 px-2 py-1.5 text-[11px] text-muted hover:border-accent hover:text-txt"
            >
              {fundoClaro ? <Moon size={13} /> : <SunMedium size={13} />}
              <span className="hidden sm:inline">{fundoClaro ? 'Escuro' : 'Papel'}</span>
            </button>
            <button
              type="button"
              onClick={aoFechar}
              aria-label="Fechar modal de foto"
              className="rounded-[6px] border border-line bg-panel2 p-1.5 text-muted hover:border-accent hover:text-txt"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {galeria.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-muted">
                Lâmina {indiceAtual + 1} de {galeria.length}:
              </span>
              {galeria.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setFotoSelecionada(url)}
                  className={`rounded-[6px] border px-2.5 py-0.5 font-medium transition ${
                    (fotoSelecionada || galeria[0]) === url
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-line bg-panel2 text-muted hover:text-txt'
                  }`}
                >
                  Lâmina {idx + 1}
                </button>
              ))}
            </div>
            <span className="hidden font-mono text-[10px] text-muted sm:inline">
              ← / → para alternar
            </span>
          </div>
        )}

        <div
          className={`relative flex h-[44dvh] min-h-[210px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-line p-2 transition sm:h-[54dvh] sm:p-2.5 ${
            fundoClaro ? 'bg-[#ece7db]' : 'bg-[#08080a]'
          }`}
        >
          {galeria.length > 1 && (
            <button
              type="button"
              onClick={() => navegarSlide(-1)}
              aria-label="Lâmina anterior"
              className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/15 bg-black/70 p-2 text-white transition hover:border-accent hover:text-accent"
            >
              <ChevronLeft size={18} />
            </button>
          )}

          {(fotoSelecionada || chamado.foto) && srcAtual ? (
            <img
              src={srcAtual}
              alt={chamado.assunto}
              onError={(e) => {
                if (!e.currentTarget.src.endsWith('/atendimento/avatars/goblin-fallback.jpg')) {
                  e.currentTarget.src = '/atendimento/avatars/goblin-fallback.jpg'
                }
              }}
              className="max-h-full max-w-full rounded-[8px] object-contain shadow-lg"
            />
          ) : (
            <div className="flex flex-col items-center gap-1.5 py-10 text-[12px] text-muted">
              <ImageIcon size={28} />
              <span>Nenhuma foto anexada a este chamado.</span>
            </div>
          )}

          {galeria.length > 1 && (
            <button
              type="button"
              onClick={() => navegarSlide(1)}
              aria-label="Próxima lâmina"
              className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/15 bg-black/70 p-2 text-white transition hover:border-accent hover:text-accent"
            >
              <ChevronRight size={18} />
            </button>
          )}
        </div>

        <div className="flex flex-col gap-2.5 rounded-[10px] border border-line bg-panel2 p-3 text-[12px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] bg-accent px-3 py-1.5 text-[11.5px] font-semibold text-black hover:opacity-90">
              <Upload size={13} />
              <span>{chamado.foto ? 'Trocar por arquivo' : 'Enviar foto do PC'}</span>
              <input
                type="file"
                accept="image/*"
                disabled={salvando}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.currentTarget.value = ''
                  enviarArquivo(file)
                }}
                className="hidden"
              />
            </label>

            {chamado.foto && (
              <div className="flex flex-wrap items-center gap-2">
                {(fotoSelecionada || chamado.foto) && (
                  <button
                    type="button"
                    disabled={salvando}
                    onClick={() => {
                      const alvo = fotoSelecionada || chamado.foto || ''
                      if (srcAtual && alvo.startsWith('/ponte-admin/')) {
                        const a = document.createElement('a')
                        a.href = srcAtual
                        a.download = nomeArquivoFoto(alvo, chamado.assunto)
                        document.body.appendChild(a)
                        a.click()
                        a.remove()
                      } else if (alvo) {
                        baixarFotoChamado(alvo, chamado.assunto).catch(() =>
                          setErro('Falha ao baixar imagem.'),
                        )
                      }
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[7px] border border-accent/40 bg-accent/10 px-3 py-1.5 text-[11.5px] font-medium text-accent hover:bg-accent/20"
                  >
                    <Download size={13} />
                    <span>Baixar</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={salvando}
                  onClick={removerFoto}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[7px] border border-err/50 bg-err/10 px-3 py-1.5 text-[11.5px] font-medium text-err hover:bg-err/20 disabled:opacity-50"
                >
                  <Trash2 size={13} />
                  <span>Remover foto</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Ou cole a URL da foto (https://...)"
              className="min-w-[200px] flex-1 rounded-[7px] border border-line bg-panel px-2.5 py-1.5 text-[12px] text-txt outline-none focus:border-accent"
            />
            <button
              type="button"
              disabled={salvando || !urlInput.trim()}
              onClick={aplicarUrl}
              className="rounded-[7px] border border-accent/40 bg-accent/15 px-3 py-1.5 text-[11.5px] font-medium text-accent hover:bg-accent/25 disabled:opacity-40"
            >
              {salvando ? 'Salvando...' : 'Aplicar URL'}
            </button>
          </div>

          {erro && <p className="text-[11px] text-err">{erro}</p>}
        </div>
      </div>
    </div>
  )
}
