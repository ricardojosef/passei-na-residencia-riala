import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { lerContasAutorizadas, textoRegras as regras } from '../apoio/regras'

const contas = lerContasAutorizadas(regras)
const [dona, suporte] = contas as [string, string]
const estranho = 'uid-de-um-estranho'

let ambiente: RulesTestEnvironment

beforeAll(async () => {
  ambiente = await initializeTestEnvironment({
    projectId: 'demo-riala',
    firestore: { rules: regras },
  })
})

afterAll(async () => {
  await ambiente.cleanup()
})

beforeEach(async () => {
  await ambiente.clearFirestore()
})

describe('firestore.rules', () => {
  it('tem exatamente duas contas autorizadas e nenhuma repetida', () => {
    expect(contas).toHaveLength(2)
    expect(new Set(contas).size).toBe(2)
    expect(contas).not.toContain(estranho)
  })

  it('a dona lê e grava na própria pasta, inclusive em subcoleções profundas', async () => {
    const db = ambiente.authenticatedContext(dona).firestore()
    await assertSucceeds(setDoc(doc(db, `users/${dona}/config/perfil`), { nomeExibido: 'Teste' }))
    await assertSucceeds(getDoc(doc(db, `users/${dona}/config/perfil`)))
    await assertSucceeds(setDoc(doc(db, `users/${dona}/pdfs/p1/partes/0`), { n: 0 }))
    await assertSucceeds(setDoc(doc(db, `users/${dona}`), { criadoEm: 1 }))
    await assertSucceeds(deleteDoc(doc(db, `users/${dona}/pdfs/p1/partes/0`)))
  })

  it('a conta de suporte usa a própria pasta', async () => {
    const db = ambiente.authenticatedContext(suporte).firestore()
    await assertSucceeds(setDoc(doc(db, `users/${suporte}/config/perfil`), { nomeExibido: 'Suporte' }))
    await assertSucceeds(getDoc(doc(db, `users/${suporte}/config/perfil`)))
  })

  it('uma conta autorizada não lê nem grava a pasta da outra', async () => {
    await ambiente.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), `users/${dona}/config/perfil`), { nomeExibido: 'Teste' })
    })
    const db = ambiente.authenticatedContext(suporte).firestore()
    await assertFails(getDoc(doc(db, `users/${dona}/config/perfil`)))
    await assertFails(setDoc(doc(db, `users/${dona}/config/perfil`), { nomeExibido: 'x' }))
  })

  it('conta não autorizada é bloqueada até na própria pasta', async () => {
    const db = ambiente.authenticatedContext(estranho).firestore()
    await assertFails(setDoc(doc(db, `users/${estranho}/config/perfil`), { nomeExibido: 'x' }))
    await assertFails(getDoc(doc(db, `users/${estranho}/config/perfil`)))
    await assertFails(getDoc(doc(db, `users/${dona}/config/perfil`)))
  })

  it('visitante sem login não lê nem grava nada', async () => {
    const db = ambiente.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(db, `users/${dona}/config/perfil`)))
    await assertFails(setDoc(doc(db, `users/${dona}/config/perfil`), { nomeExibido: 'x' }))
  })

  it('nada fora de users/{uid} é acessível, nem para a dona', async () => {
    const db = ambiente.authenticatedContext(dona).firestore()
    await assertFails(setDoc(doc(db, 'publico/qualquer'), { a: 1 }))
    await assertFails(getDoc(doc(db, 'publico/qualquer')))
    await assertFails(setDoc(doc(db, `outros/${dona}`), { a: 1 }))
  })
})
