import { test } from "node:test"
import assert from "node:assert/strict"

import {
  formatarUrlAnexo,
  obterTokenMacbunto,
  TOKEN_PADRAO,
} from "./macbuntoCliente.ts"

test("macbuntoCliente — obterTokenMacbunto retorna token padrão em ambiente sem localStorage", () => {
  const token = obterTokenMacbunto()
  assert.equal(token, TOKEN_PADRAO)
})

test("macbuntoCliente — formatarUrlAnexo monta rota com token injetado", () => {
  const urlVisual = formatarUrlAnexo("http://100.81.143.32:8080", "item-123", false)
  assert.equal(
    urlVisual,
    `http://100.81.143.32:8080/entrada/item-123/anexo?token=${TOKEN_PADRAO}`
  )

  const urlDownload = formatarUrlAnexo("http://100.81.143.32:8080", "foto-456", true)
  assert.equal(
    urlDownload,
    `http://100.81.143.32:8080/entrada/foto-456/anexo?download=1&token=${TOKEN_PADRAO}`
  )
})
