import { semAcento } from './taxonomia'

/** 'A'..'E'; 'X' = anulada; '' = sem resposta oficial. */
export type RespostaGabarito = 'A' | 'B' | 'C' | 'D' | 'E' | 'X' | ''

export interface GabaritoLido {
  titulo: string
  respostas: RespostaGabarito[]
}

const PAR = /(?<![\d.,/])0*(\d{1,3})\s*[-–—.:)]?\s*(\*|anulad[ao]|exclu[ií]d[ao]|nula|[A-EX](?![A-Za-zÀ-ú]))(?=\s*\*|\s*\d|\s*$|\s*[,;|])/gi

/**
 * Lê gabaritos em texto livre: "1-A 2-B", "01. C", tabelas "1 B 21 D 41 A".
 * Um documento pode trazer vários cadernos: um novo começa quando a numeração volta ao 1.
 */
export function lerGabaritos(texto: string): GabaritoLido[] {
  const grupos: { titulo: string; pares: Map<number, RespostaGabarito> }[] = []
  let titulo: string[] = []
  for (const bruta of texto.split(/\r?\n/)) {
    // "(OPÇÕES: 002, 004 A 006)" parece gabarito, mas não é.
    const linha = bruta.replace(/\([^)]{6,}(\)|$)/g, ' ')
    const pares = [...linha.matchAll(PAR)]
    if (pares.length === 0) {
      if (linha.trim() && !/^p[áa]g/i.test(linha.trim())) titulo.push(linha.trim())
      continue
    }
    for (const m of pares) {
      const n = Number(m[1])
      const valor = (m[2] ?? '').toUpperCase()
      const resposta = (valor.length === 1 && valor !== '*' ? valor : 'X') as RespostaGabarito
      if (n < 1 || n > 200) continue
      let grupo = grupos.at(-1)
      if (!grupo || (n === 1 && grupo.pares.has(1))) {
        grupo = { titulo: '', pares: new Map() }
        grupos.push(grupo)
      }
      if (!grupo.titulo && titulo.length) grupo.titulo = titulo.slice(-8).join(' · ')
      if (!grupo.pares.has(n)) grupo.pares.set(n, resposta)
    }
    titulo = []
  }
  return grupos
    .filter((g) => g.pares.size >= 3)
    .map(({ titulo: t, pares }) => {
      const total = Math.max(...pares.keys())
      return { titulo: t, respostas: Array.from({ length: total }, (_, i) => pares.get(i + 1) ?? '') }
    })
}

/** Escolhe o caderno mais provável: acesso direto e com o total de questões esperado. */
export function escolherGabarito(lidos: readonly GabaritoLido[], total?: number): GabaritoLido | undefined {
  const nota = (g: GabaritoLido) =>
    (semAcento(g.titulo).includes('acesso direto') ? 2 : 0) + (total && g.respostas.length === total ? 3 : 0)
  return [...lidos].sort((a, b) => nota(b) - nota(a) || b.respostas.length - a.respostas.length)[0]
}

export const contarPreenchidas = (r: readonly string[]) => r.filter(Boolean).length
