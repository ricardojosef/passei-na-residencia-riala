import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { liveQuery } from 'dexie'
import { useSessaoAtiva } from '../auth/Sessao'
import { contarPartes, podeEnviar, sha256 } from '../dominio/pdfPartes'
import type { PdfInfo } from '../dominio/tipos'
import { lerChave } from '../ia/gemini'
import { processarFila } from '../ia/fila'
import { banco, type EnvioPdf, type TarefaIa } from '../local/banco'
import { ArmazenamentoFirestore, processarEnvios, type ArmazenamentoPdf } from '../pdf/armazenamento'
import { novoId } from './colecoes'
import { useDados } from './contexto'

interface Servicos {
  armazenamento: ArmazenamentoPdf
  tarefas: TarefaIa[]
  envios: EnvioPdf[]
  /** Ids dos PDFs guardados neste aparelho. */
  noAparelho: ReadonlySet<string>
  temChave: boolean
  guardarPdf: (arquivo: File, dados: { versao: PdfInfo['versao']; provaId?: string }) => Promise<PdfInfo>
  obterPdf: (info: PdfInfo, aoAvancar?: (feitas: number) => void) => Promise<ArrayBuffer>
  liberarPdf: (info: PdfInfo, onde: 'nuvem' | 'aparelho' | 'ambos') => Promise<void>
}

const Contexto = createContext<Servicos | null>(null)

export function useServicos(): Servicos {
  const s = use(Contexto)
  if (!s) throw new Error('useServicos fora de ProvedorServicos')
  return s
}

function useConsulta<T>(consulta: () => Promise<T>, inicial: T): T {
  const [valor, setValor] = useState(inicial)
  useEffect(() => {
    const s = liveQuery(consulta).subscribe({ next: setValor, error: (e) => console.error('Banco local', e) })
    return () => s.unsubscribe()
  }, [consulta])
  return valor
}

/** Filas que rodam em segundo plano: envio de PDFs e pedidos à IA. */
export function ProvedorServicos({ children }: { children: ReactNode }) {
  const { servicos } = useSessaoAtiva()
  const { gravar, prefs, pdfs } = useDados()
  const uid = gravar.uid
  const armazenamento = useMemo(() => new ArmazenamentoFirestore(servicos.lite, uid), [servicos.lite, uid])
  const tarefas = useConsulta(
    useCallback(() => banco.tarefas.where('uid').equals(uid).toArray(), [uid]),
    [] as TarefaIa[],
  )
  const envios = useConsulta(
    useCallback(() => banco.envios.where('uid').equals(uid).toArray(), [uid]),
    [] as EnvioPdf[],
  )
  const locais = useConsulta(
    useCallback(async () => (await banco.pdfs.where('uid').equals(uid).primaryKeys()) as string[], [uid]),
    [] as string[],
  )
  const [temChave, setTemChave] = useState(() => Boolean(lerChave()))

  const obterPdf = useCallback(
    async (info: PdfInfo, aoAvancar?: (feitas: number) => void) => {
      const local = await banco.pdfs.get(info.id)
      if (local) return local.bytes
      if (info.status !== 'completo') throw new Error('Este PDF não está neste aparelho nem completo na nuvem.')
      const bytes = (await armazenamento.baixar(info, aoAvancar)).buffer as ArrayBuffer
      await banco.pdfs.put({ id: info.id, uid, bytes })
      return bytes
    },
    [armazenamento, uid],
  )

  const guardarPdf = useCallback(
    async (arquivo: File, dados: { versao: PdfInfo['versao']; provaId?: string }) => {
      const bytes = await arquivo.arrayBuffer()
      const hash = await sha256(new Uint8Array(bytes))
      // Mesmo conteúdo: reaproveita, não envia de novo.
      const igual = pdfs.find((p) => p.sha256 === hash && p.status !== 'removido-da-nuvem')
      if (igual) {
        await banco.pdfs.put({ id: igual.id, uid, bytes })
        return igual
      }
      const vaiParaNuvem = !['grande', 'cheio'].includes(podeEnviar(bytes.byteLength, armazenamento.uso(pdfs)))
      const info: PdfInfo = {
        id: novoId(),
        nome: arquivo.name,
        tamanho: bytes.byteLength,
        partes: contarPartes(bytes.byteLength),
        sha256: hash,
        status: vaiParaNuvem ? 'enviando' : 'so-no-aparelho',
        criadoEm: Date.now(),
        ...dados,
      }
      await banco.pdfs.put({ id: info.id, uid, bytes })
      gravar.salvar('pdfs', info)
      if (vaiParaNuvem) await banco.envios.put({ id: info.id, uid, partes: info.partes, proxima: 0 })
      return info
    },
    [armazenamento, gravar, pdfs, uid],
  )

  const liberarPdf = useCallback(
    async (info: PdfInfo, onde: 'nuvem' | 'aparelho' | 'ambos') => {
      if (onde !== 'aparelho') {
        await banco.envios.delete(info.id)
        await armazenamento.remover(info)
        gravar.mudar('pdfs', info.id, { status: onde === 'nuvem' && locais.includes(info.id) ? 'so-no-aparelho' : 'removido-da-nuvem' })
      }
      if (onde !== 'nuvem') await banco.pdfs.delete(info.id)
    },
    [armazenamento, gravar, locais],
  )

  // Envio de PDFs: ao entrar na fila, ao voltar a conexão e a cada minuto.
  const pendentes = envios.length
  useEffect(() => {
    if (!pendentes) return
    const rodar = () => void processarEnvios(armazenamento, gravar)
    rodar()
    const id = setInterval(rodar, 60_000)
    window.addEventListener('online', rodar)
    return () => {
      clearInterval(id)
      window.removeEventListener('online', rodar)
    }
  }, [pendentes, armazenamento, gravar])

  const contexto = useRef({ gravar, prefs, baixarPdf: obterPdf })
  useEffect(() => {
    contexto.current = { gravar, prefs, baixarPdf: obterPdf }
  }, [gravar, prefs, obterPdf])

  useEffect(() => {
    let parar = false
    const rodar = () => {
      setTemChave(Boolean(lerChave()))
      if (lerChave()) void processarFila(contexto.current, () => parar)
    }
    rodar()
    const id = setInterval(rodar, 60_000)
    for (const e of ['riala-ia', 'riala-chave', 'online']) window.addEventListener(e, rodar)
    return () => {
      parar = true
      clearInterval(id)
      for (const e of ['riala-ia', 'riala-chave', 'online']) window.removeEventListener(e, rodar)
    }
  }, [uid])

  const valor = useMemo<Servicos>(
    () => ({
      armazenamento,
      tarefas,
      envios,
      noAparelho: new Set(locais),
      temChave,
      guardarPdf,
      obterPdf,
      liberarPdf,
    }),
    [armazenamento, tarefas, envios, locais, temChave, guardarPdf, obterPdf, liberarPdf],
  )
  return <Contexto value={valor}>{children}</Contexto>
}
