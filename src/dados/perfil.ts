import { doc, onSnapshot, serverTimestamp, setDoc, type Firestore } from 'firebase/firestore'
import { caminhos } from '../firebase/caminhos'
import { NOME_PADRAO, nomeOuPadrao } from '../dominio/nome'
import { verificarPendencias } from './sincronizacao'

export interface Perfil {
  nomeExibido: string
  /** Última versão do tutorial que esta conta concluiu ou pulou (0 = nenhuma). */
  tutorialVisto: number
  /** O servidor já respondeu nesta sessão (não é só o cache do aparelho). */
  confirmado: boolean
}

export const PERFIL_INICIAL: Perfil = { nomeExibido: NOME_PADRAO, tutorialVisto: 0, confirmado: false }

export function observarPerfil(
  db: Firestore,
  uid: string,
  aoMudar: (perfil: Perfil) => void,
  aoFalhar: (erro: Error & { code?: string }) => void,
): () => void {
  return onSnapshot(
    doc(db, caminhos.perfil(uid)),
    { includeMetadataChanges: true },
    (instantaneo) => {
      const dados = instantaneo.data()
      const visto: unknown = dados?.tutorialVisto
      aoMudar({
        nomeExibido: nomeOuPadrao(dados?.nomeExibido),
        tutorialVisto: typeof visto === 'number' ? visto : 0,
        confirmado: !instantaneo.metadata.fromCache,
      })
      if (instantaneo.metadata.hasPendingWrites) verificarPendencias(db)
    },
    aoFalhar,
  )
}

/**
 * Salva o nome. Não espera a nuvem: offline, a gravação fica no aparelho e
 * aparece na hora (o Firestore aplica localmente e envia depois).
 */
export function salvarNomeExibido(db: Firestore, uid: string, nome: string): void {
  setDoc(doc(db, caminhos.perfil(uid)), { nomeExibido: nome, atualizadoEm: serverTimestamp() }, { merge: true }).catch(
    (erro: unknown) => console.error('Falha ao salvar o nome', erro),
  )
  verificarPendencias(db)
}

/** Vale para a conta toda: visto no iPad, não abre de novo no iPhone. */
export function salvarTutorialVisto(db: Firestore, uid: string, versao: number): void {
  setDoc(doc(db, caminhos.perfil(uid)), { tutorialVisto: versao, atualizadoEm: serverTimestamp() }, { merge: true }).catch(
    (erro: unknown) => console.error('Falha ao salvar o tutorial', erro),
  )
  verificarPendencias(db)
}
