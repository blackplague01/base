import { StrictMode, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { DialogoHost } from './paineis/DialogoHost'
import { Mao } from './lib/observador'
import { inicializarTokenDispositivo } from './lib/tokenDispositivo'
import { inicializarTema } from './lib/tema'
import { estadoBloqueio, type EstadoCadeado } from './lib/bloqueio'
import { Bloqueio } from './paineis/Bloqueio'
import { SemHub } from './paineis/SemHub'
// ==A CASA DA RAVEN VEM NO ARRANQUE (2026-10-26).== Era `lazy`; numa aba antiga o
// pedaço dinâmico ficava pendurado atrás das ligações da voz (que estavam presas)
// e a página ficava para sempre em «a abrir a Raven…». O módulo é pequeno.
import { RavenPagina } from './paginas/RavenPagina.tsx'

// Inicializa o tema visual (Dark Theme / Cores / Contraste) antes de renderizar
inicializarTema()

// O pareamento do iPad (`?token=…`) tem de acontecer ANTES de qualquer pedido.
inicializarTokenDispositivo()

// ==A MARCA DO CORPO (2026-10-25).== Diz no DevTools QUE código está a correr —
// sem isto andei a adivinhar se a aba tinha o código novo ou o velho, e a culpa
// caía sempre no sítio errado. Se esta linha não aparecer, a página é antiga.
console.info(
  "[consola] corpo v3 — gesto por resposta (independente da voz); admin em camada sobre o corpo",
)

// A ADMINISTRAÇÃO vive numa ROTA própria (#/admin) e carrega só quando visitada
// (lazy) — ==assim as aplicações futuras não pesam sobre a consola==. Sem router
// externo: a rota é o `hash` da URL, e o servidor (Vite) já a serve sozinho.
const Admin = lazy(() => import('./paginas/Admin.tsx'))

// O PALÁCIO (#/palacio): a memória visível. Também lazy — 128 notas e 420 axónios
// só pesam quando se olha para eles. ==A consola conversa; o Palácio mostra o que
// ela sabe.== O grafo e cada nota vêm do hub, em leitura passiva.
const Palacio = lazy(() => import('./paginas/Palacio.tsx'))

// O POSE STUDIO (#/studio): o atelier cinestésico do avatar.
// Manipulação direta 3D, segmentação de atores e batismo cognitivo.
const PoseStudio = lazy(() => import('./paginas/PoseStudio.tsx'))

// A SALA DAS MÁQUINAS (#/arcade): os emuladores, numa moldura da consola.
// Lazy — quem não joga não paga. ==A janela não emula: é o corpo do relé que
// emula==, e é isso que impede dois emuladores de discordarem sobre o mesmo jogo.
const Arcade = lazy(() => import('./paginas/Arcade.tsx'))

// A GALERIA SOBERANA (#/galeria): o cofre de fotos, capturas e ficheiros do Macbunto.
const GaleriaSoberana = lazy(() => import('./paginas/GaleriaSoberana.tsx'))

// A CENTRAL DA FORJA (#/forja): mesa de briefing com a Raven e catálogo de builds sandboxed.
const CentralForja = lazy(() => import('./paginas/CentralForja.tsx'))

// A RAVEN (#/raven): o corpo e a caderneta numa página própria (2026-10-25).
// Não é uma caixa do admin — é um módulo, como o Palácio e o Studio. O import
// vive no topo (carrega com a casa); aqui fica só a nota da decisão.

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
  // TRÊS estados (2026-10-23): `null` = a perguntar; «sem-hub» = o hub está
  // ausente (a reiniciar), que NÃO é o mesmo que trancado — pedir o rosto a uma
  // porta que não está lá era o «travou na consola». ==Um estado, um ecrã.==
  const [cadeado, setCadeado] = useState<EstadoCadeado | null>(null)
  useEffect(() => {
    let vivo = true
    void estadoBloqueio().then((e) => {
      if (vivo) setCadeado(e)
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

  if (cadeado === null) return null
  if (cadeado === "sem-hub") return <SemHub onCadeado={setCadeado} />
  if (cadeado === "trancado") return <Bloqueio onDesbloquear={() => setCadeado("aberto")} />

  let conteudo: ReactNode
  if (rota.startsWith('#/admin/agenda')) {
    conteudo = <Redirecionar para="/atendimento/#/agenda?fonte=palacio" />
  } else if (rota.startsWith('#/palacio')) {
    conteudo = (
      <Suspense fallback={<div className="admin-carregando">a abrir o Palácio…</div>}>
        <Palacio />
      </Suspense>
    )
  } else if (rota.startsWith('#/raven')) {
    // ==O CORPO VIVE ONDE A RAVEN ESTÁ (2026-10-26).== Como na administração: a
    // consola fica montada por baixo (é ela que tem o corpo e o contador) e a
    // página é uma camada opaca por cima. Sem isto, a tabela de gestos olhava
    // para um corpo que não estava em cena — e nenhuma execução podia contar.
    conteudo = (
      <>
        <App />
        <div className="admin-camada">
          <RavenPagina />
        </div>
      </>
    )
  } else if (rota.startsWith('#/studio')) {
    conteudo = (
      <Suspense fallback={<div className="admin-carregando">a abrir o Pose Studio…</div>}>
        <PoseStudio />
      </Suspense>
    )
  } else if (rota.startsWith('#/arcade')) {
    // A SALA por cima da consola, como a administração: o corpo da Raven fica
    // montado por baixo (é ele que responde e conta). A sala traz o seu próprio
    // corpo de jogo — e é esse, e só esse, que emula.
    conteudo = (
      <>
        <App />
        <Suspense fallback={<div className="admin-carregando">a abrir a sala…</div>}>
          <Arcade />
        </Suspense>
      </>
    )
  } else if (rota.startsWith('#/galeria')) {
    conteudo = (
      <>
        <App />
        <div className="admin-camada">
          <Suspense fallback={<div className="admin-carregando">a abrir a galeria soberana…</div>}>
            <GaleriaSoberana />
          </Suspense>
        </div>
      </>
    )
  } else if (rota.startsWith('#/forja')) {
    conteudo = (
      <>
        <App />
        <div className="admin-camada">
          <Suspense fallback={<div className="admin-carregando">a abrir a central da forja…</div>}>
            <CentralForja />
          </Suspense>
        </div>
      </>
    )
  } else if (rota.startsWith('#/admin')) {
    // ==O CORPO NÃO SAI DE CENA NA ADMINISTRAÇÃO (2026-10-25).== Antes o admin
    // SUBSTITUÍA a consola: o corpo desmontava, não havia gesto nem contagem — e
    // os números ficavam a olhar para um passado que ninguém executava. Agora a
    // consola continua montada por baixo e a administração é uma camada opaca por
    // cima: ==o corpo vive onde a Raven está==, e o contador mede execuções reais.
    conteudo = (
      <>
        <App />
        <div className="admin-camada">
          <Suspense fallback={<div className="admin-carregando">a abrir a administração…</div>}>
            <Admin />
          </Suspense>
        </div>
      </>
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
