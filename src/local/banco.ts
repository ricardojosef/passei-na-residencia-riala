import Dexie, { type EntityTable } from 'dexie'

/** Cópia local dos PDFs, filas de envio e de IA. Fica só neste aparelho. */
export interface PdfLocal {
  id: string
  uid: string
  bytes: ArrayBuffer
}

export interface EnvioPdf {
  id: string
  uid: string
  partes: number
  /** Próxima parte a enviar: o envio continua daqui se o app fechar. */
  proxima: number
  erro?: string
}

export interface TarefaIa {
  id: string
  uid: string
  tipo: 'marcas' | 'transcrever' | 'classificar' | 'explicar'
  provaId: string
  tentativaId?: string
  /** Números das questões ou das páginas deste pedido. */
  numeros: number[]
  status: 'espera' | 'fazendo' | 'feita' | 'erro'
  tentativas: number
  erro?: string
  criadoEm: number
}

export interface CacheIa {
  chave: string
  resposta: string
  em: number
}

export const banco = new Dexie('riala') as Dexie & {
  pdfs: EntityTable<PdfLocal, 'id'>
  envios: EntityTable<EnvioPdf, 'id'>
  tarefas: EntityTable<TarefaIa, 'id'>
  cache: EntityTable<CacheIa, 'chave'>
}

banco.version(1).stores({
  pdfs: 'id, uid',
  envios: 'id, uid',
  tarefas: 'id, uid, status, provaId',
  cache: 'chave, em',
})
