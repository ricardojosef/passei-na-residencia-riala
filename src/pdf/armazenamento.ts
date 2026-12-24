import {
  Bytes,
  collection,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  type Firestore as FirestoreLite,
} from 'firebase/firestore/lite'
import { cortarParte, juntarPartes, sha256 } from '../dominio/pdfPartes'
import type { PdfInfo } from '../dominio/tipos'
import { comRetentativas } from '../dominio/retentativas'
import { banco } from '../local/banco'
import type { Gravador } from '../dados/colecoes'

/** Permite trocar o serviço de armazenamento sem mexer no resto. */
export interface ArmazenamentoPdf {
  enviarParte(pdfId: string, n: number, bytes: Uint8Array): Promise<void>
  baixar(info: PdfInfo, aoAvancar?: (feitas: number) => void): Promise<Uint8Array>
  remover(info: PdfInfo): Promise<void>
  uso(pdfs: readonly PdfInfo[]): number
}

export class ArmazenamentoFirestore implements ArmazenamentoPdf {
  private readonly db: FirestoreLite
  private readonly uid: string
  constructor(db: FirestoreLite, uid: string) {
    this.db = db
    this.uid = uid
  }
  private parte(pdfId: string, n: number) {
    return doc(collection(this.db, 'users', this.uid, 'pdfs', pdfId, 'partes'), String(n))
  }
  async enviarParte(pdfId: string, n: number, bytes: Uint8Array) {
    await setDoc(this.parte(pdfId, n), { dados: Bytes.fromUint8Array(bytes) })
  }
  async baixar(info: PdfInfo, aoAvancar?: (feitas: number) => void) {
    const partes: Uint8Array[] = []
    for (let n = 0; n < info.partes; n++) {
      const s = await comRetentativas(() => getDoc(this.parte(info.id, n)))
      const dados: unknown = s.data()?.dados
      if (!(dados instanceof Bytes)) throw new Error('PDF incompleto na nuvem.')
      partes.push(dados.toUint8Array())
      aoAvancar?.(n + 1)
    }
    const bytes = juntarPartes(partes)
    if ((await sha256(bytes)) !== info.sha256) throw new Error('O arquivo baixado não confere com o original. Tente de novo.')
    return bytes
  }
  async remover(info: PdfInfo) {
    for (let n = 0; n < info.partes; n++) await deleteDoc(this.parte(info.id, n))
  }
  uso(pdfs: readonly PdfInfo[]) {
    return pdfs
      .filter((p) => p.status === 'completo' || p.status === 'enviando')
      .reduce((s, p) => s + p.tamanho, 0)
  }
}

let enviando = false

/** Envia a fila deste aparelho, parte por parte. Retoma de onde parou. */
export async function processarEnvios(arm: ArmazenamentoPdf, gravar: Gravador): Promise<void> {
  if (enviando || !navigator.onLine) return
  enviando = true
  try {
    for (const envio of await banco.envios.where('uid').equals(gravar.uid).toArray()) {
      const local = await banco.pdfs.get(envio.id)
      if (!local) {
        await banco.envios.delete(envio.id)
        continue
      }
      const bytes = new Uint8Array(local.bytes)
      try {
        for (let n = envio.proxima; n < envio.partes; n++) {
          await comRetentativas(() => arm.enviarParte(envio.id, n, cortarParte(bytes, n)))
          // Se a pessoa liberou espaço no meio do envio, para.
          if (!(await banco.envios.update(envio.id, { proxima: n + 1 }))) break
        }
        if (!(await banco.envios.get(envio.id))) continue
        // Só fica "completo" depois da última parte.
        gravar.mudar('pdfs', envio.id, { status: 'completo' })
        await banco.envios.delete(envio.id)
      } catch (erro) {
        await banco.envios.update(envio.id, { erro: erro instanceof Error ? erro.message : 'Falha no envio' })
      }
    }
  } finally {
    enviando = false
  }
}
