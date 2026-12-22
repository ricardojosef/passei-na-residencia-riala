import { doc, onSnapshot, serverTimestamp, setDoc, type Firestore } from 'firebase/firestore'
import { caminhos } from '../firebase/caminhos'
import { nomeOuPadrao } from '../dominio/nome'
import { verificarPendencias } from './sincronizacao'

export interface Perfil {
  nomeExibido: string
}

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
      aoMudar({ nomeExibido: nomeOuPadrao(instantaneo.data()?.nomeExibido) })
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
