// ───────────────────────────────────────────────────────────────────────────
//  ABAS DE CONVERSA — a linha no topo do chat
//
//  Seis abas: 3 fixadas + 2 recentes + a viva (ver `abasDeConversa.ts`). Existe
//  para que o corpo e a conversa não sejam exclusivos: com o busto de pé, esta
//  linha continua a dar-te as conversas que importam.
//
//  Não tem botão de fechar: uma conversa não é um separador de browser — apagar
//  é uma acção de governo, e vive na árvore (`⋯`).
// ───────────────────────────────────────────────────────────────────────────

import { memo } from "react"
import { usarLoja } from "../estado/loja"
import { abasDeConversa } from "./abasDeConversa"

export const AbasConversas = memo(function AbasConversas() {
  const reg = usarLoja((s) => s.sessoes)
  const stats = usarLoja((s) => s.stats)
  const fixadas = usarLoja((s) => s.fixadas)
  const escolhida = usarLoja((s) => s.abaAtiva)
  const definirAbaAtiva = usarLoja((s) => s.definirAbaAtiva)
  const corpoAtivo = usarLoja((s) => s.corpoAtivo)
  const processandoPor = usarLoja((s) => s.processandoPor)

  // `||` e não `??`: um `sessao: ""` publicado pelo hub não é uma viva válida —
  // com `??` a linha ficaria sem ponto nenhum mesmo havendo conversa a trabalhar.
  const vivaId = stats?.sessao || reg?.viva || ""
  const abas = abasDeConversa(reg?.sessoes, fixadas, vivaId, escolhida ?? "")

  // Sem conversas (hub frio) não há linha nenhuma — nunca uma aba inventada.
  if (abas.length === 0) return null

  return (
    <div className="abas-conversas" role="tablist" aria-label="Conversas">
      {abas.map((aba) => {
        const emCurso = Boolean(processandoPor?.[aba.id])
        return (
          <button
            key={aba.id}
            type="button"
            role="tab"
            aria-selected={escolhida === aba.id}
            className={
              "aba-conversa" +
              (escolhida === aba.id ? " ativa" : "") +
              (aba.fixada ? " fixada" : "") +
              (emCurso ? " em-curso" : "")
            }
            title={`${aba.titulo}${emCurso ? " · a trabalhar" : ""}`}
            onClick={() => definirAbaAtiva(escolhida === aba.id ? "" : aba.id)}
          >
            <span className={"aba-ponto" + (aba.viva ? " viva" : "")} aria-hidden="true" />
            <span className="aba-nome">{aba.titulo}</span>
          </button>
        )
      })}

      {/* A árvore completa — o resto das conversas vive aqui. */}
      {corpoAtivo ? (
        <button
          type="button"
          className="aba-mais"
          title="Ver todas as conversas"
          onClick={() => usarLoja.getState().definirCorpoAtivo(false)}
        >
          ⋯
        </button>
      ) : null}
    </div>
  )
})
