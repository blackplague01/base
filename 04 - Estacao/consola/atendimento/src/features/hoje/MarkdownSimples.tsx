/**
 * Markdown mínimo e seguro para as respostas do Goblin (preferência do Marcus):
 * títulos, listas, tabelas, citações, negrito/itálico/código, links http(s)
 * e imagens ![alt](url). Sem HTML cru: tudo vira nós React escapados.
 * Blocos gerados pelo modelo não viram HTML — imagem/grafo só como Markdown
 * legítimo (a fonte dos valores é sempre o hub/pulso).
 */
import type { ReactNode } from 'react'

const RE_INLINE = /(\*\*[^*]+\*\*|\*[^*\n]+\*|_[^_\n]+_|`[^`\n]+`|!\[[^\]]*\]\([^)\s]+\)|\[[^\]]+\]\([^)\s]+\))/g

function urlSegura(url: string): boolean {
  return /^(https?:\/\/|\/)/i.test(url.trim())
}

function inline(texto: string, chaveBase: string): ReactNode[] {
  const partes: ReactNode[] = []
  let ultimo = 0
  let i = 0
  for (const m of texto.matchAll(RE_INLINE)) {
    const ini = m.index ?? 0
    if (ini > ultimo) partes.push(texto.slice(ultimo, ini))
    const token = m[0]
    const chave = `${chaveBase}-${i++}`
    if (token.startsWith('**')) {
      partes.push(
        <strong key={chave} className="font-semibold text-txt">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('![')) {
      const fechaAlt = token.indexOf('](')
      const alt = token.slice(2, fechaAlt)
      const url = token.slice(fechaAlt + 2, -1)
      partes.push(
        urlSegura(url) ? (
          <img
            key={chave}
            src={url}
            alt={alt}
            className="my-1 max-h-36 rounded-[8px] border border-line object-contain"
            loading="lazy"
          />
        ) : (
          <span key={chave}>{token}</span>
        ),
      )
    } else if (token.startsWith('[')) {
      const fechaTxt = token.indexOf('](')
      const txt = token.slice(1, fechaTxt)
      const url = token.slice(fechaTxt + 2, -1)
      partes.push(
        urlSegura(url) ? (
          <a key={chave} href={url} target="_blank" rel="noreferrer" className="text-accent underline">
            {txt}
          </a>
        ) : (
          <span key={chave}>{token}</span>
        ),
      )
    } else if (token.startsWith('`')) {
      partes.push(
        <code key={chave} className="rounded bg-panel px-1 py-0.5 font-mono text-[11px]">
          {token.slice(1, -1)}
        </code>,
      )
    } else {
      partes.push(
        <em key={chave}>{token.slice(1, -1)}</em>,
      )
    }
    ultimo = ini + token.length
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo))
  return partes
}

function celulasTabela(linha: string): string[] {
  return linha
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim())
}

export function MarkdownSimples({ texto }: { texto: string }) {
  const linhas = (texto || '').split('\n')
  const blocos: ReactNode[] = []
  let i = 0
  let chave = 0
  while (i < linhas.length) {
    const linha = linhas[i]
    const vista = linha.trim()
    if (!vista) {
      i++
      continue
    }
    // Tabela: | a | b | seguida de | --- | --- |
    if (vista.startsWith('|') && i + 1 < linhas.length && /^\|[\s:|-]+\|$/.test(linhas[i + 1].trim())) {
      const cabeca = celulasTabela(vista)
      const linhasTab: string[][] = []
      i += 2
      while (i < linhas.length && linhas[i].trim().startsWith('|')) {
        linhasTab.push(celulasTabela(linhas[i]))
        i++
      }
      const k = chave++
      blocos.push(
        <div key={k} className="overflow-x-auto">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                {cabeca.map((c, j) => (
                  <th key={j} className="border border-line bg-panel px-1.5 py-1 text-left font-semibold text-txt">
                    {inline(c, `${k}h${j}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhasTab.map((cel, r) => (
                <tr key={r}>
                  {cel.map((c, j) => (
                    <td key={j} className="border border-line px-1.5 py-1 text-muted">
                      {inline(c, `${k}r${r}c${j}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }
    const titulo = vista.match(/^(#{1,4})\s+(.*)$/)
    if (titulo) {
      const k = chave++
      blocos.push(
        <div key={k} className="pt-0.5 text-[12.5px] font-bold text-txt">
          {inline(titulo[2], `${k}t`)}
        </div>,
      )
      i++
      continue
    }
    if (/^(-{3,}|\*{3,})$/.test(vista)) {
      blocos.push(<hr key={chave++} className="border-line" />)
      i++
      continue
    }
    if (vista.startsWith('>')) {
      const k = chave++
      const citadas: string[] = []
      while (i < linhas.length && linhas[i].trim().startsWith('>')) {
        citadas.push(linhas[i].trim().replace(/^>\s?/, ''))
        i++
      }
      blocos.push(
        <blockquote key={k} className="border-l-2 border-accent pl-2 italic text-muted">
          {citadas.map((c, j) => (
            <span key={j} className="block">
              {inline(c, `${k}q${j}`)}
            </span>
          ))}
        </blockquote>,
      )
      continue
    }
    if (/^([-*+]|\d+[.)])\s+/.test(vista)) {
      const ordenada = /^\d+[.)]\s+/.test(vista)
      const itens: string[] = []
      while (i < linhas.length && /^([-*+]|\d+[.)])\s+/.test(linhas[i].trim())) {
        itens.push(linhas[i].trim().replace(/^([-*+]|\d+[.)])\s+/, ''))
        i++
      }
      const k = chave++
      const lista = itens.map((item, j) => <li key={j}>{inline(item, `${k}i${j}`)}</li>)
      blocos.push(
        ordenada ? (
          <ol key={k} className="list-decimal space-y-0.5 pl-5">
            {lista}
          </ol>
        ) : (
          <ul key={k} className="list-disc space-y-0.5 pl-5">
            {lista}
          </ul>
        ),
      )
      continue
    }
    // Parágrafo: junta linhas até bloco vazio/especial
    const k = chave++
    const paragrafo: string[] = []
    while (
      i < linesOrEmpty(linhas, i).length &&
      linhas[i].trim() &&
      !/^(#{1,4}\s|[-*+]\s|\d+[.)]\s|>\s?)/.test(linhas[i].trim()) &&
      !linhas[i].trim().startsWith('|')
    ) {
      paragrafo.push(linhas[i].trim())
      i++
    }
    if (!paragrafo.length) {
      paragrafo.push(vista)
      i++
    }
    blocos.push(
      <p key={k} className="whitespace-pre-wrap break-words">
        {paragrafo.map((p, j) => (
          <span key={j} className={j ? 'block' : undefined}>
            {inline(p, `${k}p${j}`)}
          </span>
        ))}
      </p>,
    )
  }
  return <div className="space-y-1.5 leading-relaxed">{blocos}</div>
}

function linesOrEmpty(linhas: string[], i: number): string[] {
  return i < linhas.length ? linhas : []
}
