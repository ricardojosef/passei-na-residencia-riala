import type { PDFDocumentProxy } from 'pdfjs-dist'
import { escolherGabarito, contarPreenchidas, lerGabaritos, type GabaritoLido } from '../dominio/gabarito'
import { linhasCorridas, linhasDeLeitura, type PedacoTexto } from './layout'
import { lerQuestoes, type QuestaoLida } from './questoes'

export interface PdfLido {
  paginas: number
  questoes: QuestaoLida[]
  gabaritos: GabaritoLido[]
  /** Quase sem texto: é digitalizado e precisa da leitura por imagem. */
  semTexto: boolean
  /** O PDF usa uma fonte sem tabela de letras: o texto extraído sai embaralhado. */
  embaralhado: boolean
}

export async function lerPdf(doc: PDFDocumentProxy, aoAvancar?: (feitas: number, total: number) => void): Promise<PdfLido> {
  const leitura: string[][] = []
  const corridas: string[][] = []
  let letras = 0
  // Uma página por vez, para não estourar a memória do Safari.
  for (let n = 1; n <= doc.numPages; n++) {
    const pagina = await doc.getPage(n)
    const conteudo = await pagina.getTextContent()
    const pedacos: PedacoTexto[] = conteudo.items.flatMap((i) =>
      'str' in i
        ? [{ texto: i.str, x: i.transform[4], y: i.transform[5], largura: i.width, altura: i.height || Math.abs(i.transform[3]) }]
        : [],
    )
    const largura = pagina.view[2]! - pagina.view[0]!
    letras += pedacos.reduce((s, p) => s + p.texto.length, 0)
    leitura.push(linhasDeLeitura(pedacos, largura))
    corridas.push(linhasCorridas(pedacos))
    pagina.cleanup()
    aoAvancar?.(n, doc.numPages)
  }
  const questoes = lerQuestoes(leitura)
  // Numa prova, o gabarito (se houver) fica no fim; no meio, "PA 120 A" seria falso positivo.
  const ehProva = questoes.length >= 20
  const paginasDoGabarito = ehProva ? corridas.slice(-3) : corridas
  return {
    paginas: doc.numPages,
    questoes,
    gabaritos: lerGabaritos(paginasDoGabarito.flat().join('\n')).filter((g) => {
      const n = contarPreenchidas(g.respostas)
      return n >= 10 && (!ehProva || n >= questoes.length * 0.9)
    }),
    semTexto: letras / doc.numPages < 80,
    embaralhado: estaEmbaralhado(questoes.map((q) => q.enunciado).join(' ')),
  }
}

/** Em português, quase todo texto é feito de letras comuns; numa fonte sem tabela, não. */
function estaEmbaralhado(texto: string): boolean {
  const visiveis = texto.replace(/[\s\p{Cc}]/gu, '')
  if (visiveis.length < 500) return false
  return (visiveis.match(/[a-zà-ú]/gi)?.filter((c) => c.charCodeAt(0) < 0xff).length ?? 0) / visiveis.length < 0.6
}

export { escolherGabarito }
