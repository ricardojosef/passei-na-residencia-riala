import type { PDFDocumentProxy } from 'pdfjs-dist'

let modulo: Promise<typeof import('pdfjs-dist')> | null = null

/** O pdf.js é grande: só carrega quando a pessoa abre um PDF. Versão legacy, para o Safari do iPad. */
function carregarModulo() {
  modulo ??= Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs') as Promise<typeof import('pdfjs-dist')>,
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]).then(([pdfjs, worker]) => {
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    return pdfjs
  })
  modulo.catch(() => (modulo = null))
  return modulo
}

export async function abrirPdf(bytes: ArrayBuffer): Promise<PDFDocumentProxy> {
  const pdfjs = await carregarModulo()
  // Cópia: o pdf.js toma posse do buffer.
  return pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise
}

/** Desenha uma página, com as anotações do Pencil. */
export async function desenharPagina(doc: PDFDocumentProxy, n: number, largura: number, tela: HTMLCanvasElement) {
  const pagina = await doc.getPage(n)
  const base = pagina.getViewport({ scale: 1 })
  const viewport = pagina.getViewport({ scale: largura / base.width })
  tela.width = Math.round(viewport.width)
  tela.height = Math.round(viewport.height)
  await pagina.render({ canvas: tela, viewport }).promise
  pagina.cleanup()
}

/** Página como JPEG em base64, para a leitura por imagem. Uma por vez, para não estourar a memória. */
export async function paginaEmJpeg(doc: PDFDocumentProxy, n: number, largura = 1300): Promise<string> {
  const tela = document.createElement('canvas')
  await desenharPagina(doc, n, largura, tela)
  const url = tela.toDataURL('image/jpeg', 0.8)
  tela.width = tela.height = 0
  return url.slice(url.indexOf(',') + 1)
}
