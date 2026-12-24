import { expect, it, vi } from 'vitest'

const nuvem = vi.hoisted(() => ({ aceitar: () => {}, recusar: (() => {}) as (e: Error) => void }))
vi.mock('firebase/firestore', () => ({
  collection: () => ({}),
  doc: () => ({}),
  deleteDoc: vi.fn(),
  setDoc: () =>
    new Promise<void>((ok, falha) => {
      nuvem.aceitar = ok
      nuvem.recusar = falha
    }),
}))
vi.mock('./sincronizacao', () => ({ verificarPendencias: () => {} }))

import type { Firestore } from 'firebase/firestore'
import { Gravador } from './colecoes'

it('a gravação só termina quando a nuvem responde, por mais que demore', async () => {
  const feitas = vi.fn()
  const terminadas = vi.fn()
  const g = new Gravador({} as Firestore, 'u', feitas, terminadas)
  g.mudar('cards', 'c1', { frente: 'Pergunta inventada?' })
  expect(feitas).toHaveBeenCalledTimes(1)
  await new Promise((r) => setTimeout(r, 20))
  expect(terminadas).not.toHaveBeenCalled()
  nuvem.aceitar()
  await vi.waitFor(() => expect(terminadas).toHaveBeenCalledWith(feitas.mock.calls[0]?.[0]))
})

it('gravação recusada também termina, para a tela voltar ao que está no banco', async () => {
  const erro = vi.spyOn(console, 'error').mockImplementation(() => {})
  const terminadas = vi.fn()
  const g = new Gravador({} as Firestore, 'u', () => {}, terminadas)
  g.mudar('cards', 'c1', { frente: 'Pergunta inventada?' })
  nuvem.recusar(new Error('recusada'))
  await vi.waitFor(() => expect(terminadas).toHaveBeenCalledTimes(1))
  erro.mockRestore()
})
