import { useEffect, useRef, useState } from 'react'
import { tokenDoPainel } from '../../lib/api'
import { urlArte } from './arteUtils'

export const GOBLIN_FALLBACK_IMG = '/atendimento/avatars/goblin-fallback.jpg'

const CACHE_BLOBS = new Map<string, Promise<string>>()
const MAX_CACHE_BLOBS = 320

function carregarBlobUrl(rel: string): Promise<string> {
  const existente = CACHE_BLOBS.get(rel)
  if (existente) return existente
  if (CACHE_BLOBS.size >= MAX_CACHE_BLOBS) {
    const primeiro = CACHE_BLOBS.keys().next().value
    if (primeiro) CACHE_BLOBS.delete(primeiro)
  }
  const tok = tokenDoPainel()
  const promessa = fetch(urlArte(rel), {
    headers: tok ? { 'X-Panel-Token': tok } : undefined,
  })
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((blob) => URL.createObjectURL(blob))
    .catch((err) => {
      CACHE_BLOBS.delete(rel)
      throw err
    })
  CACHE_BLOBS.set(rel, promessa)
  return promessa
}

export function invalidarCacheThumb(relPrefixo?: string): void {
  if (!relPrefixo) {
    CACHE_BLOBS.clear()
    return
  }
  for (const k of CACHE_BLOBS.keys()) {
    if (k.includes(relPrefixo)) CACHE_BLOBS.delete(k)
  }
}

export function ThumbImg({
  rel,
  alt,
  className,
}: {
  rel: string
  alt: string
  className?: string
}) {
  const [src, setSrc] = useState('')
  const [visivel, setVisivel] = useState(() => typeof IntersectionObserver === 'undefined')
  const ref = useRef<HTMLSpanElement | null>(null)

  useEffect(() => {
    if (visivel) return
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisivel(true)
      return
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisivel(true)
          obs.disconnect()
        }
      },
      { rootMargin: '160px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [visivel])

  useEffect(() => {
    if (!visivel || !rel) return
    let cancelado = false
    carregarBlobUrl(rel)
      .then((url) => {
        if (!cancelado) setSrc(url)
      })
      .catch(() => {
        if (!cancelado) setSrc(GOBLIN_FALLBACK_IMG)
      })
    return () => {
      cancelado = true
    }
  }, [rel, visivel])

  if (!src) {
    return (
      <span
        ref={ref}
        className={`block ${className ?? ''}`}
        aria-label={alt}
      />
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      onError={(e) => {
        if (!e.currentTarget.src.endsWith(GOBLIN_FALLBACK_IMG)) {
          e.currentTarget.src = GOBLIN_FALLBACK_IMG
        }
      }}
      className={className}
    />
  )
}
