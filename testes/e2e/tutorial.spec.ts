import { expect, test, type Page } from '@playwright/test'
import { passosPara } from '../../src/tutorial/passos'
import { entrar, navegacao, prepararEmuladores, semRolagemHorizontal } from './apoio'

const passos = passosPara({ instalado: false })
const balao = (page: Page) => page.getByTestId('tutorial-balao')
const botao = (page: Page, nome: string) => balao(page).getByRole('button', { name: nome })

test.beforeEach(async () => {
  await prepararEmuladores({ tutorialVisto: false })
})

test('tutorial: abre no primeiro login, passa por tudo e não volta', async ({ page }, info) => {
  await entrar(page)
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('sem medidas')

  for (const [i, passo] of passos.entries()) {
    await expect(balao(page).getByRole('heading', { name: passo.titulo })).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`#${passo.caminho}$`))
    const destaque = page.getByTestId('tutorial-destaque')
    await expect(destaque).toHaveCount(passo.alvo ? 1 : 0)

    // O balão cabe na tela e não cobre o que está explicando.
    await expect(async () => {
      const b = await balao(page).boundingBox()
      if (!b) throw new Error('sem balão')
      expect(b.x).toBeGreaterThanOrEqual(0)
      expect(b.y).toBeGreaterThanOrEqual(0)
      expect(b.x + b.width).toBeLessThanOrEqual(viewport.width)
      expect(b.y + b.height).toBeLessThanOrEqual(viewport.height)
      if (!passo.alvo) return
      const d = await destaque.boundingBox()
      if (!d) throw new Error('sem destaque')
      const separados =
        b.x >= d.x + d.width || d.x >= b.x + b.width || b.y >= d.y + d.height || d.y >= b.y + b.height
      expect(separados, `"${passo.id}" coberto pelo balão`).toBe(true)
    }).toPass({ timeout: 5_000 })
    await semRolagemHorizontal(page)
    await page.screenshot({ path: info.outputPath(`${String(i + 1).padStart(2, '0')}-${passo.id}.png`) })

    await botao(page, i === 0 ? 'Começar' : i === passos.length - 1 ? 'Concluir' : 'Próximo').click()
  }

  await expect(balao(page)).toHaveCount(0)
  await expect(page.locator('[data-status]').locator('visible=true')).toHaveAttribute('data-status', 'sincronizado')
  await page.reload()
  await expect(page.getByTestId('saudacao')).toBeVisible()
  await page.waitForTimeout(1_500)
  await expect(balao(page)).toHaveCount(0)
})

test('tutorial: dá para voltar, pular e rever em Mais', async ({ page }) => {
  await entrar(page)
  await botao(page, 'Começar').click()
  await botao(page, 'Voltar').click()
  await expect(balao(page)).toContainText(`1 de ${passos.length}`)
  await botao(page, 'Pular').click()
  await expect(balao(page)).toHaveCount(0)

  await navegacao(page).getByRole('link', { name: 'Mais' }).click()
  await page.getByRole('button', { name: 'Tutorial' }).click()
  await expect(balao(page)).toContainText(`1 de ${passos.length}`)
  await page.keyboard.press('Escape')
  await expect(balao(page)).toHaveCount(0)
})
