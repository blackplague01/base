import { StrictMode, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { DialogoHost } from './paineis/DialogoHost'
import { Mao } from './lib/observador'
import { inicializarTokenDispositivo } from './lib/tokenDispositivo'
import { estadoBloqueio } from './lib/bloqueio'
import { Bloqueio } from './paineis/Bloqueio'

// O pareamento do iPad (`?token=…`) tem de acontecer ANTES de qualquer pedido.
inicializarTokenDispositivo()

// A ADMINISTRAÇÃO vive numa ROTA própria (#/admin) e carrega só quando visitada
// (lazy) — ==assim as aplicações futuras não pesam sobre a consola==. Sem router
// externo: a rota é o `hash` da URL, e o servidor (Vite) já a serve sozinho.
const Admin = lazy(() => import('./paginas/Admin.tsx'))

// O PALÁCIO (#/palacio): a memória visível. Também lazy — 128 notas e 420 axónios
// só pesam quando se olha para eles. ==A consola conversa; o Palácio mostra o que
// ela sabe.== O grafo e cada nota vêm do hub, em leitura passiva.
const Palacio = lazy(() => import('./paginas/Palacio.tsx'))

/** A agenda antiga do Admin passou a viver no Atendimento. */
function Redirecionar({ para }: { para: string }) {
  useEffect(() => {
    window.location.replace(para)
  }, [para])
  return null
}

function Raiz() {
  const [rota, setRota] = useState(() => window.location.hash)
  // O CADEADO: o hub diz se esta porta esta aberta. ==A UI so' aparece depois.==
  const [bloqueado, setBloqueado] = useState<boolean | null>(false)
  useEffect(() => {
    let vivo = true
    void estadoBloqueio().then((b) => {
      if (vivo) setBloqueado(b)
    })
    return () => {
      vivo = false
    }
  }, [])
  useEffect(() => {
    const aoMudar = () => setRota(window.location.hash)
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  if (bloqueado === null) return null
  if (bloqueado) return <Bloqueio onDesbloquear={() => setBloqueado(false)} />

  let conteudo: ReactNode
  if (rota.startsWith('#/admin/agenda')) {
    conteudo = <Redirecionar para="/atendimento/#/agenda?fonte=palacio" />
  } else if (rota.startsWith('#/palacio')) {
    conteudo = (
      <Suspense fallback={<div className="admin-carregando">a abrir o Palácio…</div>}>
        <Palacio />
      </Suspense>
    )
  } else if (rota.startsWith('#/admin')) {
    conteudo = (
      <Suspense fallback={<div className="admin-carregando">a abrir a administração…</div>}>
        <Admin />
      </Suspense>
    )
  } else {
    conteudo = <App />
  }
  return (
    <>
      {conteudo}
      {/* A MÃO vive FORA da rota: um aviso mandado pelo hub aparece em QUALQUER
          página — inclusive na Administração. */}
      <Mao />
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DialogoHost />
    <Raiz />
  </StrictMode>,
)
