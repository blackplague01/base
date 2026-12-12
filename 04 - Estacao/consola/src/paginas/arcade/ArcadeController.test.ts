import test from "node:test"
import assert from "node:assert/strict"
import {
  ArcadeController,
  MAPA_ARCADE_PADRAO,
  traduzirTeclaParaEmulador,
  TECLAS_REMOTO_CONHECIDAS,
  carregarMapaStorage,
  salvarMapaStorage,
} from "./ArcadeController.ts"

test("MAPA_ARCADE_PADRAO — contém as 15 ações canônicas mapeadas", () => {
  assert.equal(MAPA_ARCADE_PADRAO.up, "ArrowUp")
  assert.equal(MAPA_ARCADE_PADRAO.down, "ArrowDown")
  assert.equal(MAPA_ARCADE_PADRAO.left, "ArrowLeft")
  assert.equal(MAPA_ARCADE_PADRAO.right, "ArrowRight")
  assert.equal(MAPA_ARCADE_PADRAO.a, "KeyX")
  assert.equal(MAPA_ARCADE_PADRAO.b, "KeyZ")
  assert.equal(MAPA_ARCADE_PADRAO.start, "Enter")
  assert.equal(MAPA_ARCADE_PADRAO.select, "ShiftRight")
  assert.equal(MAPA_ARCADE_PADRAO.x, "KeyS")
  assert.equal(MAPA_ARCADE_PADRAO.y, "KeyA")
  assert.equal(MAPA_ARCADE_PADRAO.l, "KeyQ")
  assert.equal(MAPA_ARCADE_PADRAO.r, "KeyW")
  assert.equal(MAPA_ARCADE_PADRAO.z, "KeyC")
  assert.equal(MAPA_ARCADE_PADRAO.l2, "KeyE")
  assert.equal(MAPA_ARCADE_PADRAO.r2, "KeyR")
})

test("ArcadeController — instancia, emite status e desconecta sem falhas de memória", () => {
  const ctrl = new ArcadeController()
  let statusTexto = ""
  let statusConectado = true

  ctrl.onStatusChange((msg, con) => {
    statusTexto = msg
    statusConectado = con
  })

  ctrl.desconectar()
  assert.equal(statusTexto, "Desconectado.")
  assert.equal(statusConectado, false)
})

test("traduzirTeclaParaEmulador — traduz códigos de gamepad/teclado para emuladores", () => {
  // Enter -> Start
  const resEnter = traduzirTeclaParaEmulador("Enter", MAPA_ARCADE_PADRAO, "snes")
  assert.equal(resEnter?.code, "Enter")

  // KeyX -> Ação A (Pulo)
  const resX = traduzirTeclaParaEmulador("KeyX", MAPA_ARCADE_PADRAO, "snes")
  assert.equal(resX?.code, "KeyX")

  // KeyZ -> Ação B (Ataque)
  const resZ = traduzirTeclaParaEmulador("KeyZ", MAPA_ARCADE_PADRAO, "snes")
  assert.equal(resZ?.code, "KeyZ")

  // ShiftRight -> Select
  const resSelect = traduzirTeclaParaEmulador("ShiftRight", MAPA_ARCADE_PADRAO, "snes")
  assert.equal(resSelect?.code, "ShiftRight")

  // Direcionais
  const resCima = traduzirTeclaParaEmulador("ArrowUp", MAPA_ARCADE_PADRAO, "snes")
  assert.equal(resCima?.code, "ArrowUp")
  const resBaixo = traduzirTeclaParaEmulador("ArrowDown", MAPA_ARCADE_PADRAO, "snes")
  assert.equal(resBaixo?.code, "ArrowDown")

  // Gatilhos
  const resL = traduzirTeclaParaEmulador("KeyQ", MAPA_ARCADE_PADRAO, "snes")
  assert.equal(resL?.code, "KeyQ")
  const resR = traduzirTeclaParaEmulador("KeyW", MAPA_ARCADE_PADRAO, "snes")
  assert.equal(resR?.code, "KeyW")
})

test("TECLAS_REMOTO_CONHECIDAS — contém todas as teclas essenciais e de controle", () => {
  assert.ok(TECLAS_REMOTO_CONHECIDAS.has("ArrowUp"))
  assert.ok(TECLAS_REMOTO_CONHECIDAS.has("ArrowDown"))
  assert.ok(TECLAS_REMOTO_CONHECIDAS.has("ArrowLeft"))
  assert.ok(TECLAS_REMOTO_CONHECIDAS.has("ArrowRight"))
  assert.ok(TECLAS_REMOTO_CONHECIDAS.has("Enter"))
  assert.ok(TECLAS_REMOTO_CONHECIDAS.has("Select"))
  assert.ok(TECLAS_REMOTO_CONHECIDAS.has("KeyX"))
  assert.ok(TECLAS_REMOTO_CONHECIDAS.has("KeyZ"))
  assert.ok(TECLAS_REMOTO_CONHECIDAS.has("KeyS"))
  assert.ok(TECLAS_REMOTO_CONHECIDAS.has("KeyA"))
})

test("carregarMapaStorage e salvarMapaStorage — preservam mapa padrão quando storage indisponível", () => {
  const mapa = carregarMapaStorage()
  assert.equal(mapa.up, "ArrowUp")
  assert.equal(mapa.a, "KeyX")
  salvarMapaStorage(mapa)
})
