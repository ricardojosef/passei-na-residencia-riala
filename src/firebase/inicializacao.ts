import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  browserLocalPersistence,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'
import { connectFirestoreEmulator as conectarLite, getFirestore as obterLite, type Firestore as FirestoreLite } from 'firebase/firestore/lite'
import { configuracaoEmulador, configuracaoFirebase } from './config'

export const usandoEmulador = import.meta.env.VITE_USAR_EMULADOR === 'true'

export const firebaseConfigurado =
  usandoEmulador || Boolean(configuracaoFirebase.apiKey && configuracaoFirebase.projectId)

export interface Servicos {
  app: FirebaseApp
  auth: Auth
  db: Firestore
  /** Sem cache offline: só para as partes dos PDFs, que são grandes. */
  lite: FirestoreLite
}

let servicos: Servicos | null = null

export function obterServicos(): Servicos {
  if (servicos) return servicos
  if (!firebaseConfigurado) throw new Error('Firebase não configurado (src/firebase/config.ts).')

  const app = initializeApp(usandoEmulador ? configuracaoEmulador : configuracaoFirebase)

  // Sem popupRedirectResolver: login por e-mail e senha não precisa, e popup falha no PWA do iOS.
  const auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  })

  // Cache persistente no IndexedDB: o app abre e grava offline; o Firestore envia depois.
  const db = initializeFirestore(app, {
    ignoreUndefinedProperties: true,
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })

  const lite = obterLite(app)

  if (usandoEmulador) {
    conectarLite(lite, '127.0.0.1', 8080)
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }

  servicos = { app, auth, db, lite }
  return servicos
}
