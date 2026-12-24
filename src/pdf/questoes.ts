import { semAcento } from '../dominio/taxonomia'

export interface QuestaoLida {
  numero: number
  enunciado: string
  alternativas: Record<string, string>
  /** Área indicada por um título de seção da prova ("CLÍNICA MÉDICA"). */
  areaDaSecao?: string
}

const SECOES: Record<string, string> = {
  'clinica medica': 'cm',
  cirurgia: 'cg',
  'cirurgia geral': 'cg',
  pediatria: 'ped',
  'ginecologia e obstetricia': 'go',
  'obstetricia e ginecologia': 'go',
  'saude coletiva': 'sc',
  'medicina preventiva': 'sc',
  'medicina preventiva e social': 'sc',
  'saude mental': 'sm',
  psiquiatria: 'sm',
}

/** Tira cabeçalhos e rodapés: linhas que se repetem em várias páginas, sem contar números. */
export function tirarRepetidas(paginas: readonly string[][]): string[] {
  const chave = (l: string) => semAcento(l).replace(/\d+/g, '#')
  const vezes = new Map<string, number>()
  for (const pagina of paginas) for (const c of new Set(pagina.map(chave))) vezes.set(c, (vezes.get(c) ?? 0) + 1)
  const limite = Math.max(4, paginas.length * 0.3)
  return paginas.flatMap((pagina) =>
    pagina.filter((l) => {
      if (/^\d{1,3}$/.test(l)) return false
      if (MARCA_QUESTAO.test(l) || /^\(?[A-E]\)?[).]?(\s|$)/.test(l)) return true
      return (vezes.get(chave(l)) ?? 0) < limite
    }),
  )
}

const MARCA_QUESTAO = /^quest[ãa]o\s*0*(\d{1,3})\b\s*[.:)–-]?\s*(.*)$/i
const MARCA_NUMERO = /^0*(\d{1,3})\s*[.)]\s+(\S.*)$/

interface Bloco {
  numero: number
  linhas: string[]
  secao?: string
}

function separarBlocos(linhas: readonly string[], marca: RegExp): Bloco[] {
  const blocos: Bloco[] = []
  let atual: Bloco | undefined
  let secao: string | undefined
  for (const linha of linhas) {
    const area = SECOES[semAcento(linha).trim()]
    if (area && linha === linha.toUpperCase()) {
      secao = area
      continue
    }
    const m = marca.exec(linha)
    const numero = m ? Number(m[1]) : 0
    const esperado = (atual?.numero ?? 0) + 1
    if (m && numero >= esperado && numero <= esperado + 2) {
      atual = { numero, linhas: m[2] ? [m[2]] : [], ...(secao ? { secao } : {}) }
      blocos.push(atual)
    } else atual?.linhas.push(linha)
  }
  return blocos
}

const LETRAS = 'ABCDE'
const PADROES_ALTERNATIVA = [/^\(\s*([A-E])\s*\)\s*(.*)$/, /^([A-E])\s*[.)]\s*(.*)$/, /^([A-E])(?:\s+(\S.*))?$/]

/** Procura A, B, C, D (e E) em ordem. Usa a última sequência completa, porque o enunciado pode citar letras. */
function separarAlternativas(linhas: readonly string[]) {
  for (const padrao of PADROES_ALTERNATIVA) {
    const achadas = linhas.flatMap((l, i) => {
      const m = padrao.exec(l)
      return m?.[1] ? [{ letra: m[1], resto: m[2] ?? '', i }] : []
    })
    for (let ini = achadas.length - 1; ini >= 0; ini--) {
      if (achadas[ini]?.letra !== 'A') continue
      const cadeia = [achadas[ini]!]
      for (const c of achadas.slice(ini + 1)) if (c.letra === LETRAS[cadeia.length]) cadeia.push(c)
      if (cadeia.length < 4) continue
      const alternativas: Record<string, string> = {}
      cadeia.forEach((c, k) => {
        const ate = cadeia[k + 1]?.i ?? linhas.length
        alternativas[c.letra] = juntar([c.resto, ...linhas.slice(c.i + 1, ate)])
      })
      return { enunciado: juntar(linhas.slice(0, cadeia[0]!.i)), alternativas }
    }
  }
  return { enunciado: juntar(linhas), alternativas: {} as Record<string, string> }
}

/** Junta linhas quebradas e desfaz a hifenização de fim de linha. */
export function juntar(linhas: readonly string[]): string {
  let saida = ''
  for (const linha of linhas) {
    if (!linha) continue
    if (/[a-zà-ú]-$/i.test(saida) && /^[a-zà-ú-]/.test(linha)) saida = saida.slice(0, -1) + linha.replace(/^-/, '-')
    else saida += (saida ? ' ' : '') + linha
  }
  return saida.trim()
}

export function lerQuestoes(paginas: readonly string[][]): QuestaoLida[] {
  const linhas = tirarRepetidas(paginas)
  const porPalavra = separarBlocos(linhas, MARCA_QUESTAO)
  const blocos = porPalavra.length >= 5 ? porPalavra : separarBlocos(linhas, MARCA_NUMERO)
  return blocos
    .map((b) => ({ numero: b.numero, ...separarAlternativas(b.linhas), ...(b.secao ? { areaDaSecao: b.secao } : {}) }))
    .filter((q) => q.enunciado.length > 0)
}
