import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { useServicos } from '../dados/servicos'
import type { PdfInfo } from '../dominio/tipos'
import { formatarTamanho } from '../dominio/pdfPartes'
import { abrirPdf, desenharPagina } from '../pdf/documento'

/** Mostra uma página do PDF por vez. Só baixa da nuvem quando a pessoa pede. */
export function PaginaPdf({ info, pagina }: { info: PdfInfo; pagina?: number }) {
  const { obterPdf, noAparelho } = useServicos()
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [estado, setEstado] = useState<'parado' | 'abrindo' | 'pronto' | 'erro'>('parado')
  const [mensagem, setMensagem] = useState('')
  // Página escolhida pela pessoa, válida até a questão (pagina) mudar.
  const [escolha, setEscolha] = useState<{ base: number; atual: number } | null>(null)
  const base = pagina ?? 1
  const atual = escolha?.base === base ? escolha.atual : base
  const tela = useRef<HTMLCanvasElement>(null)

  async function abrir() {
    setEstado('abrindo')
    try {
      const bytes = await obterPdf(info, (n) => setMensagem(`Baixando ${n} de ${info.partes}…`))
      setDoc(await abrirPdf(bytes))
      setEstado('pronto')
    } catch (e) {
      setMensagem(e instanceof Error ? e.message : 'Não foi possível abrir o PDF.')
      setEstado('erro')
    }
  }

  useEffect(() => () => void doc?.loadingTask.destroy(), [doc])

  useEffect(() => {
    if (!doc || !tela.current) return
    let valido = true
    // Desenha fora da tela e só depois troca: evita duas pinturas no mesmo canvas.
    const rascunho = document.createElement('canvas')
    const largura = Math.min(1600, tela.current.clientWidth * Math.min(2, window.devicePixelRatio || 1))
    desenharPagina(doc, Math.min(atual, doc.numPages), Math.max(600, largura), rascunho)
      .then(() => {
        const c = tela.current
        if (!valido || !c) return
        c.width = rascunho.width
        c.height = rascunho.height
        c.getContext('2d')?.drawImage(rascunho, 0, 0)
      })
      .catch((e: unknown) => console.error('Falha ao desenhar a página', e))
    return () => {
      valido = false
    }
  }, [doc, atual])

  if (estado !== 'pronto' || !doc) {
    return (
      <div className="space-y-2">
        <button type="button" className="botao-secundario" disabled={estado === 'abrindo'} onClick={() => void abrir()}>
          {estado === 'abrindo' ? 'Abrindo…' : noAparelho.has(info.id) ? 'Ver o PDF' : `Baixar e ver (${formatarTamanho(info.tamanho)})`}
        </button>
        {mensagem && <p role="status">{mensagem}</p>}
      </div>
    )
  }
  const ir = (n: number) => setEscolha({ base, atual: Math.min(doc.numPages, Math.max(1, n)) })
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="botao-secundario" disabled={atual <= 1} onClick={() => ir(atual - 1)}>
          Anterior
        </button>
        <span className="text-base">
          Página {Math.min(atual, doc.numPages)} de {doc.numPages}
        </span>
        <button type="button" className="botao-secundario" disabled={atual >= doc.numPages} onClick={() => ir(atual + 1)}>
          Próxima
        </button>
      </div>
      <canvas ref={tela} aria-label={`Página ${atual} do PDF`} className="h-auto w-full rounded-lg border border-stone-200 bg-white dark:border-stone-800" />
    </div>
  )
}
