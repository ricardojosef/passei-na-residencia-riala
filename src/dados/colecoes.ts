import {
  collection,
  deleteDoc,
  doc,
  setDoc,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import type {
  Card,
  Estacao,
  Explicacao,
  ItemCurriculo,
  PdfInfo,
  Preferencias,
  Prova,
  Questao,
  ReferenciaProva,
  RegistroQuestoes,
  Revisao,
  Sessao,
  SimuladoPlanejado,
  Tentativa,
} from '../dominio/tipos'
import type { Gravacao } from './pendentes'
import { verificarPendencias } from './sincronizacao'

/** Tudo em users/{uid}/{coleção}/{id}. */
export interface Colecoes {
  provas: Prova
  tentativas: Tentativa
  respostas: RegistroQuestoes
  sessoes: Sessao
  cards: Card
  revisoes: Revisao
  pdfs: PdfInfo
  estacoes: Estacao
  curriculo: ItemCurriculo
}
export type NomeColecao = keyof Colecoes

/** Documentos únicos, com conteúdo em lote. */
export interface Documentos {
  'config/preferencias': Partial<Preferencias>
  'metas/simulados': { lista: SimuladoPlanejado[] }
  'metas/referencias': { lista: ReferenciaProva[] }
  [questoes: `questoes/${string}`]: { itens: Questao[] }
  [explicacoes: `explicacoes/${string}`]: { itens: Record<string, Explicacao> }
}

export const TODAS_COLECOES = [
  'provas',
  'questoes',
  'tentativas',
  'respostas',
  'explicacoes',
  'cards',
  'revisoes',
  'sessoes',
  'metas',
  'estacoes',
  'curriculo',
  'config',
  'pdfs',
] as const

export const novoId = () => crypto.randomUUID()

/**
 * Gravações não esperam a nuvem: o Firestore aplica no aparelho na hora e envia depois.
 * Erros aparecem no console e o indicador fica em "pendente".
 */
export class Gravador {
  readonly db: Firestore
  readonly uid: string
  private readonly aoGravar: (g: Gravacao) => void
  private readonly aoTerminar: (g: Gravacao) => void
  /**
   * `aoGravar`: avisa a interface na hora, antes de o Firestore devolver o dado.
   * `aoTerminar`: a nuvem aceitou ou recusou. Sem conexão, só vem quando ela voltar.
   */
  constructor(db: Firestore, uid: string, aoGravar: (g: Gravacao) => void = () => {}, aoTerminar: (g: Gravacao) => void = () => {}) {
    this.db = db
    this.uid = uid
    this.aoGravar = aoGravar
    this.aoTerminar = aoTerminar
  }

  private avisar(caminho: string, dados: object | null, mesclar: boolean): Gravacao {
    const g: Gravacao = { caminho, dados: dados as Gravacao['dados'], mesclar, em: Date.now() }
    this.aoGravar(g)
    return g
  }

  colecao(nome: string) {
    return collection(this.db, 'users', this.uid, nome)
  }

  private enviar(g: Gravacao, p: Promise<void>) {
    p.catch((erro: unknown) => console.error('Falha ao gravar', erro)).finally(() => this.aoTerminar(g))
    verificarPendencias(this.db)
  }

  salvar<N extends NomeColecao>(nome: N, dados: Colecoes[N]): void {
    const g = this.avisar(`${nome}/${dados.id}`, dados, false)
    this.enviar(g, setDoc(doc(this.colecao(nome), dados.id), dados as DocumentData))
  }

  /** Muda só os campos dados (mapas são mesclados chave a chave). */
  mudar<N extends NomeColecao>(nome: N, id: string, dados: Partial<Colecoes[N]>): void {
    const g = this.avisar(`${nome}/${id}`, dados, true)
    this.enviar(g, setDoc(doc(this.colecao(nome), id), dados as DocumentData, { merge: true }))
  }

  apagar(nome: NomeColecao | 'questoes' | 'explicacoes', id: string): void {
    const g = this.avisar(`${nome}/${id}`, null, false)
    this.enviar(g, deleteDoc(doc(this.colecao(nome), id)))
  }

  documento<C extends keyof Documentos & string>(caminho: C, dados: Documentos[C], mesclar = true): void {
    const g = this.avisar(caminho, dados, mesclar)
    this.enviar(g, setDoc(doc(this.db, `users/${this.uid}/${caminho}`), dados as DocumentData, mesclar ? { merge: true } : {}))
  }
}
