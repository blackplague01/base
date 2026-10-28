import { test } from "node:test"
import assert from "node:assert/strict"
import { classificarGestoMao, type PontoLandmark } from "./gestos.ts"

function criarMaoBase(pulsoY = 0.8): PontoLandmark[] {
  const pontos: PontoLandmark[] = []
  for (let i = 0; i < 21; i++) {
    pontos.push({ x: 0.5, y: pulsoY, z: 0 })
  }
  return pontos
}

test("Degrau II — Gestos: classifica palma erguida quando todos os dedos estão estendidos acima do pulso", () => {
  const pontos = criarMaoBase(0.8)
  // Base do dedo médio
  pontos[9] = { x: 0.5, y: 0.6 }

  // Indicador estendido
  pontos[5] = { x: 0.45, y: 0.55 }
  pontos[6] = { x: 0.45, y: 0.45 }
  pontos[8] = { x: 0.45, y: 0.25 }

  // Médio estendido
  pontos[9] = { x: 0.5, y: 0.55 }
  pontos[10] = { x: 0.5, y: 0.45 }
  pontos[12] = { x: 0.5, y: 0.2 }

  // Anelar estendido
  pontos[13] = { x: 0.55, y: 0.55 }
  pontos[14] = { x: 0.55, y: 0.45 }
  pontos[16] = { x: 0.55, y: 0.25 }

  // Mindinho estendido
  pontos[17] = { x: 0.6, y: 0.58 }
  pontos[18] = { x: 0.6, y: 0.5 }
  pontos[20] = { x: 0.6, y: 0.3 }

  const res = classificarGestoMao(pontos)
  assert.equal(res.gesto, "palma_erguida")
  assert.equal(res.maoAberta, true)
  assert.ok(res.confianca >= 0.9)
})

test("Degrau II — Gestos: classifica positivo (thumbs up) com polegar para cima e dedos fechados", () => {
  const pontos = criarMaoBase(0.7)
  pontos[9] = { x: 0.5, y: 0.6 }

  // Polegar para cima
  pontos[2] = { x: 0.45, y: 0.6 }
  pontos[3] = { x: 0.45, y: 0.5 }
  pontos[4] = { x: 0.45, y: 0.35 }

  // Dedos dobrados para dentro (pontas próximas ao PIP)
  pontos[6] = { x: 0.5, y: 0.58 }
  pontos[8] = { x: 0.5, y: 0.62 } // recolhido

  pontos[10] = { x: 0.53, y: 0.58 }
  pontos[12] = { x: 0.53, y: 0.62 }

  pontos[14] = { x: 0.56, y: 0.58 }
  pontos[16] = { x: 0.56, y: 0.62 }

  pontos[18] = { x: 0.59, y: 0.58 }
  pontos[20] = { x: 0.59, y: 0.62 }

  const res = classificarGestoMao(pontos)
  assert.equal(res.gesto, "positivo")
  assert.equal(res.dedosEstendidos.indicador, false)
})

test("Degrau II — Gestos: classifica vitoria (paz) com indicador e médio abertos", () => {
  const pontos = criarMaoBase(0.8)
  pontos[9] = { x: 0.5, y: 0.6 }

  // Indicador estendido
  pontos[6] = { x: 0.45, y: 0.5 }
  pontos[8] = { x: 0.42, y: 0.25 }

  // Médio estendido
  pontos[10] = { x: 0.5, y: 0.5 }
  pontos[12] = { x: 0.52, y: 0.23 }

  // Anelar e mindinho recolhidos
  pontos[14] = { x: 0.55, y: 0.6 }
  pontos[16] = { x: 0.55, y: 0.65 }

  pontos[18] = { x: 0.6, y: 0.6 }
  pontos[20] = { x: 0.6, y: 0.65 }

  const res = classificarGestoMao(pontos)
  assert.equal(res.gesto, "vitoria")
})

test("Degrau II — Gestos: classifica pensativo quando a mão toca a região da face", () => {
  const pontos = criarMaoBase(0.55)
  pontos[9] = { x: 0.5, y: 0.45 }

  // Indicador perto do rosto (0.5, 0.3)
  pontos[6] = { x: 0.5, y: 0.38 }
  pontos[8] = { x: 0.5, y: 0.32 }

  // Outros dedos recolhidos
  pontos[10] = { x: 0.52, y: 0.45 }
  pontos[12] = { x: 0.52, y: 0.48 }
  pontos[14] = { x: 0.54, y: 0.45 }
  pontos[16] = { x: 0.54, y: 0.48 }
  pontos[18] = { x: 0.56, y: 0.45 }
  pontos[20] = { x: 0.56, y: 0.48 }

  const res = classificarGestoMao(pontos, { x: 0.5, y: 0.3 })
  assert.equal(res.gesto, "pensativo")
})

test("Degrau II — Gestos: ausência de marcos retorna nenhum com segurança", () => {
  const res = classificarGestoMao(undefined)
  assert.equal(res.gesto, "nenhum")
  assert.equal(res.confianca, 0)
})
