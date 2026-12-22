import { doc, getDoc, getDocFromCache, writeBatch, type Firestore } from 'firebase/firestore'
import { caminhos } from '../../firebase/caminhos'
import { verificarPendencias } from '../sincronizacao'
import { executarMigracoes, type ResultadoMigracao } from './executor'
import { MIGRACOES } from './lista'

export const VERSAO_ESQUEMA = MIGRACOES.length

async function lerVersaoAtual(db: Firestore, uid: string): Promise<number> {
  const ref = doc(db, caminhos.meta(uid))
  let instantaneo
  try {
    instantaneo = await getDocFromCache(ref)
  } catch {
    // Não está no cache (primeiro uso neste aparelho): pergunta à nuvem.
    instantaneo = await getDoc(ref)
  }
  const versao: unknown = instantaneo.data()?.versaoEsquema
  return typeof versao === 'number' ? versao : 0
}

/** Roda as migrações pendentes num lote único. Não espera a nuvem, para funcionar offline. */
export async function rodarMigracoes(db: Firestore, uid: string): Promise<ResultadoMigracao> {
  const versaoAtual = await lerVersaoAtual(db, uid)
  const lote = writeBatch(db)
  const resultado = executarMigracoes(
    versaoAtual,
    MIGRACOES,
    { definir: (caminho, dados) => lote.set(doc(db, caminho), dados, { merge: true }) },
    { uid, agora: Date.now() },
  )
  if (resultado.tipo === 'migrado') {
    lote.commit().catch((erro: unknown) => console.error('Falha ao enviar migração', erro))
    verificarPendencias(db)
  }
  return resultado
}
