import type { FirebaseOptions } from 'firebase/app'

/**
 * Configuração web do Firebase (docs/CONFIGURACAO.md, passo 2).
 *
 * Estes valores NÃO são segredo: identificam o projeto e ficam visíveis no site.
 * Quem protege os dados são as regras em firestore.rules.
 * Enquanto estiver vazio, o app mostra "configuração pendente".
 */
export const configuracaoFirebase: FirebaseOptions = {
 apiKey: "AIzaSyAAwrDPbxUrQezZwizW9qmWT8XX5CWqYkQ",
  authDomain: "riala-residencia.firebaseapp.com",
  projectId: "riala-residencia",
  storageBucket: "riala-residencia.firebasestorage.app",
  messagingSenderId: "464787713894",
  appId: "1:464787713894:web:7f5fecfe9377404ce462a7",
}

/** Usado com `npm run dev:emulador` e nos testes e2e: nada sai do computador. */
export const configuracaoEmulador: FirebaseOptions = {
  apiKey: 'demo-chave',
  authDomain: 'demo-riala.firebaseapp.com',
  projectId: 'demo-riala',
  appId: 'demo-app',
}
