// ───────────────────────────────────────────────────────────────────────────
//  CATÁLOGO DINÂMICO & EVOLUÇÃO CINESTÉSICA — os gestos que o hub gravou
//
//  O hub escreve `public/assets/anims/catalogo.json` quando grava um gesto.
//  Ao arrancar, o console lê-o e regista as entradas em `CLIPES` /
//  `ANIM_PARA_CLIPE` — a tag `[ANIM:<nome>]` passa a funcionar sem tocar em
//  código. ==É isto que faz o gesto "aprendido" ficar jogável.==
//
//  Além disso, rastreia a TELEMETRIA CINESTÉSICA (usos, maestria e último uso),
//  gamificando o repertório corporal da Raven de forma soberana e independente.
// ───────────────────────────────────────────────────────────────────────────

import { ANIM_PARA_CLIPE, CLIPES } from "./clipes"
import { GESTOS_PROCEDURAIS } from "./avatarCtl"
import { usarLoja, type TelemetriaGesto } from "../../estado/loja"

type Entrada = {
  url?: string
  duracao?: number
  hold?: number
  usos?: number
  maestria?: number
  ultimo_uso?: string | null
}

export async function carregarCatalogoAnims(): Promise<string[]> {
  let json: Record<string, Entrada> = {}
  try {
    const r = await fetch("/assets/anims/catalogo.json", { cache: "no-store" })
    if (!r.ok) return []
    json = (await r.json()) as Record<string, Entrada>
  } catch {
    return []
  }

  const nomes: string[] = []
  const mapaTelemetria: Record<string, TelemetriaGesto> = {}
  const chavesNovas = new Set(Object.keys(json ?? {}))

  // Limpa do cache em memória itens vrma dinâmicos que foram excluídos do catalogo.json
  for (const chave of Object.keys(CLIPES)) {
    if (CLIPES[chave]?.fonte === "vrma" && !chavesNovas.has(chave)) {
      delete CLIPES[chave]
      delete ANIM_PARA_CLIPE[chave]
    }
  }

  for (const [nome, info] of Object.entries(json ?? {})) {
    if (!/^[a-z0-9_]+$/.test(nome)) continue
    CLIPES[nome] = {
      anim: nome,
      fonte: "vrma",
      url: info.url || `/assets/anims/${nome}.vrma`,
      loop: false,
      duracao: info.duracao ?? 1,
      hold: info.hold ?? 3,
      peso: 1,
    }
    ANIM_PARA_CLIPE[nome] = nome
    nomes.push(nome)

    mapaTelemetria[nome] = {
      usos: Number(info.usos ?? 0),
      maestria: Number(info.maestria ?? 1),
      ultimo_uso: info.ultimo_uso ?? null,
    }
  }

  const todos = Array.from(new Set([...GESTOS_PROCEDURAIS, ...nomes]))
  try {
    usarLoja.getState().definirGestosDisponiveis(todos)
    usarLoja.getState().definirTelemetriaGestos(mapaTelemetria)
  } catch {
    // Ambiente sem Zustand/React (ex: execução isolada de testes Node)
  }

  return nomes
}

/**
 * Registra a execução de um gesto no Hub da Consola (/api/gesto/executar),
 * incrementando a contagem de usos e recalculando o nível de maestria corporal.
 */
export async function registrarExecucaoGesto(nome: string): Promise<void> {
  const limpo = (nome || "").trim().toLowerCase()
  if (!limpo) return
  try {
    const res = await fetch("/api/gesto/executar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome: limpo }),
    })
    if (res.ok) {
      const data = await res.json()
      if (data?.ok) {
        try {
          usarLoja.getState().atualizarTelemetriaGesto(limpo, {
            usos: data.usos,
            maestria: data.maestria,
            ultimo_uso: data.ultimo_uso,
          })
        } catch {
          // ambiente sem Zustand
        }
      }
    }
  } catch {
    // Silencioso em falha de rede ou teste offline
  }
}
