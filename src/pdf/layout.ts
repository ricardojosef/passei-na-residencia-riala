/** Reconstrói linhas de leitura a partir dos pedaços de texto que o pdf.js devolve. */
export interface PedacoTexto {
  texto: string
  x: number
  /** De baixo para cima, como no PDF. */
  y: number
  largura: number
  altura: number
}

/** Alguns PDFs simulam negrito desenhando o mesmo texto duas vezes, quase no mesmo lugar. */
function semNegritoFalso(pedacos: readonly PedacoTexto[]): PedacoTexto[] {
  const vistos = new Map<string, PedacoTexto[]>()
  return pedacos.filter((p) => {
    const iguais = vistos.get(p.texto) ?? []
    if (iguais.some((q) => Math.abs(q.x - p.x) < 1.5 && Math.abs(q.y - p.y) < 1.5)) return false
    vistos.set(p.texto, [...iguais, p])
    return true
  })
}

function emLinhas(pedacos: PedacoTexto[]): string[] {
  const ordenados = semNegritoFalso(pedacos).sort((a, b) => b.y - a.y || a.x - b.x)
  const linhas: PedacoTexto[][] = []
  for (const p of ordenados) {
    const linha = linhas.at(-1)
    const base = linha?.[0]
    if (linha && base && Math.abs(base.y - p.y) <= Math.max(2, Math.min(base.altura, p.altura) * 0.5)) linha.push(p)
    else linhas.push([p])
  }
  return linhas
    .map((linha) => {
      linha.sort((a, b) => a.x - b.x)
      let saida = ''
      let fim = -Infinity
      for (const p of linha) {
        const espaco = p.x - fim > Math.max(1, p.altura * 0.15)
        if (saida && espaco && !saida.endsWith(' ') && !p.texto.startsWith(' ')) saida += ' '
        saida += p.texto
        fim = p.x + p.largura
      }
      return saida.replace(/\s+/g, ' ').trim()
    })
    .filter(Boolean)
}

/** Linhas inteiras da página, ignorando colunas (bom para tabelas de gabarito). */
export const linhasCorridas = (pedacos: PedacoTexto[]) => emLinhas(pedacos.filter((p) => p.texto.trim()))

/** Linhas na ordem de leitura: se a página tiver duas colunas, esquerda inteira e depois direita. */
export function linhasDeLeitura(pedacos: PedacoTexto[], larguraPagina: number): string[] {
  const uteis = pedacos.filter((p) => p.texto.trim())
  const meio = larguraPagina / 2
  const letras = (ps: PedacoTexto[]) => ps.reduce((s, p) => s + p.texto.trim().length, 0)
  const cruzam = uteis.filter((p) => p.x < meio - 6 && p.x + p.largura > meio + 6)
  const esquerda = uteis.filter((p) => !cruzam.includes(p) && p.x + p.largura / 2 < meio)
  const direita = uteis.filter((p) => !cruzam.includes(p) && p.x + p.largura / 2 >= meio)
  const total = letras(uteis)
  // Numa coluna só, as linhas atravessam o meio. Em duas, quase nada atravessa.
  const duas = total > 0 && letras(cruzam) / total < 0.12 && letras(direita) / total > 0.03 && comecamAlinhadas(direita, meio)
  if (!duas) return emLinhas(uteis)
  const topo = Math.max(...esquerda.map((p) => p.y), ...direita.map((p) => p.y))
  return [
    ...emLinhas(cruzam.filter((p) => p.y >= topo - 40)),
    ...emLinhas(esquerda),
    ...emLinhas(direita),
    ...emLinhas(cruzam.filter((p) => p.y < topo - 40)),
  ]
}

/** Numa segunda coluna de verdade, boa parte das linhas começa perto da mesma margem. */
function comecamAlinhadas(pedacos: PedacoTexto[], meio: number): boolean {
  const inicios = new Map<number, number>()
  for (const p of pedacos) {
    if (p.x > meio * 1.35) continue
    const faixa = Math.round(p.x / 8)
    inicios.set(faixa, (inicios.get(faixa) ?? 0) + 1)
  }
  return Math.max(0, ...inicios.values()) >= 3
}
