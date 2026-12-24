import { expect, type Page } from '@playwright/test'
import { VERSAO_TUTORIAL } from '../../src/tutorial/passos'
import { lerContasAutorizadas } from '../apoio/regras'

const PROJETO = 'demo-riala'
const AUTH = 'http://127.0.0.1:9099'
const FIRESTORE = 'http://127.0.0.1:8080'

export const conta = {
  uid: lerContasAutorizadas()[0] as string,
  email: 'teste@exemplo.com',
  senha: 'senha-de-teste-123',
}

/**
 * Zera os emuladores e cria a conta autorizada (com o UID que está nas regras).
 * Por padrão a conta já viu o tutorial, para ele não cobrir a tela nos outros testes.
 */
export async function prepararEmuladores({ tutorialVisto = true } = {}): Promise<void> {
  const respostas = await Promise.all([
    fetch(`${AUTH}/emulator/v1/projects/${PROJETO}/accounts`, { method: 'DELETE' }),
    fetch(`${FIRESTORE}/emulator/v1/projects/${PROJETO}/databases/(default)/documents`, { method: 'DELETE' }),
  ])
  for (const r of respostas) if (!r.ok) throw new Error(`Falha ao limpar emulador: ${r.status}`)

  const criar = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJETO}/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ localId: conta.uid, email: conta.email, password: conta.senha }),
  })
  if (!criar.ok) throw new Error(`Falha ao criar conta de teste: ${criar.status} ${await criar.text()}`)

  if (!tutorialVisto) return
  const perfil = await fetch(
    `${FIRESTORE}/v1/projects/${PROJETO}/databases/(default)/documents/users/${conta.uid}/config/perfil`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
      body: JSON.stringify({ fields: { tutorialVisto: { integerValue: String(VERSAO_TUTORIAL) } } }),
    },
  )
  if (!perfil.ok) throw new Error(`Falha ao criar perfil de teste: ${perfil.status} ${await perfil.text()}`)
}

export async function entrar(page: Page): Promise<void> {
  await page.goto('./')
  await page.getByLabel('E-mail').fill(conta.email)
  await page.getByLabel('Senha').fill(conta.senha)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByTestId('saudacao')).toBeVisible()
}

/** A navegação visível no tamanho atual (lateral no iPad em paisagem, inferior no resto). */
export function navegacao(page: Page) {
  return page.getByRole('navigation', { name: 'Navegação' }).locator('visible=true')
}

export function indicador(page: Page) {
  return page.locator('[data-status]').locator('visible=true')
}

export async function semRolagemHorizontal(page: Page): Promise<void> {
  const excesso = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(excesso, 'a página não pode rolar na horizontal').toBeLessThanOrEqual(0)
}
