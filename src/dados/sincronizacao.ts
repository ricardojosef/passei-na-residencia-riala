import { useSyncExternalStore } from 'react'
import { waitForPendingWrites, type Firestore } from 'firebase/firestore'
import { calcularStatus, type StatusSincronizacao } from './statusSincronizacao'

/**
 * Indicador "sincronizado / pendente".
 *
 * `waitForPendingWrites` só resolve quando a nuvem confirmou todas as gravações
 * pendentes, inclusive as feitas antes de o app ser fechado. Se ela não resolver
 * logo, há algo pendente.
 */

let estado = {
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  pendente: false,
}
const ouvintes = new Set<() => void>()

function atualizar(parcial: Partial<typeof estado>) {
  const novo = { ...estado, ...parcial }
  if (novo.online === estado.online && novo.pendente === estado.pendente) return
  estado = novo
  for (const ouvinte of ouvintes) ouvinte()
}

let banco: Firestore | null = null
let geracao = 0
const ESPERA_ANTES_DE_MOSTRAR_PENDENTE_MS = 400

/** Confere se há gravações esperando a nuvem. Chame ao abrir o app e depois de cada gravação. */
export function verificarPendencias(db: Firestore | null = banco): void {
  if (!db) return
  banco = db
  const minha = ++geracao
  let resolvido = false
  waitForPendingWrites(db)
    .then(() => {
      resolvido = true
      if (minha === geracao) atualizar({ pendente: false })
    })
    .catch(() => {
      // Troca de usuário cancela a espera; a próxima verificação corrige o estado.
    })
  setTimeout(() => {
    if (!resolvido && minha === geracao) atualizar({ pendente: true })
  }, ESPERA_ANTES_DE_MOSTRAR_PENDENTE_MS)
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    atualizar({ online: true })
    verificarPendencias()
  })
  window.addEventListener('offline', () => atualizar({ online: false }))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') verificarPendencias()
  })
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

export function useStatusSincronizacao(): StatusSincronizacao {
  return useSyncExternalStore(assinar, () => calcularStatus(estado))
}
