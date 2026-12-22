import { devices, expect, test } from '@playwright/test'
import { entrar, indicador, navegacao, prepararEmuladores, semRolagemHorizontal } from './apoio'

test.beforeEach(async () => {
  await prepararEmuladores()
})

test('antes do login, só o nome do app e o formulário', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Riala', level: 1 })).toBeVisible()
  await expect(page.getByLabel('E-mail')).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await semRolagemHorizontal(page)

  // Campos com 16 px ou mais: o iOS não dá zoom ao tocar.
  const fonte = await page.getByLabel('E-mail').evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  expect(fonte).toBeGreaterThanOrEqual(16)
})

test('senha errada mostra mensagem clara', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('E-mail').fill('teste@exemplo.com')
  await page.getByLabel('Senha').fill('errada')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha incorretos.')
})

test('login, saudação e navegação pelas 6 telas', async ({ page }) => {
  await entrar(page)
  await expect(page.getByTestId('saudacao')).toHaveText(/^(Bom dia|Boa tarde|Boa noite), Riala\.$/)
  await expect(indicador(page)).toHaveAttribute('data-status', 'sincronizado')

  const nav = navegacao(page)
  for (const rotulo of ['Hoje', 'Provas', 'Erros', 'Revisar', 'Evolução', 'Mais']) {
    const link = nav.getByRole('link', { name: rotulo })
    const caixa = await link.boundingBox()
    expect(caixa?.height, `alvo de toque de "${rotulo}"`).toBeGreaterThanOrEqual(44)
    expect(caixa?.width, `alvo de toque de "${rotulo}"`).toBeGreaterThanOrEqual(44)
    await link.click()
    await expect(page.getByRole('heading', { name: rotulo, level: 1 })).toBeVisible()
    await semRolagemHorizontal(page)
  }

  // O nome aparece no máximo uma vez por tela.
  await nav.getByRole('link', { name: 'Hoje' }).click()
  await expect(page.getByText('Riala', { exact: false })).toHaveCount(1)
})

test('barra lateral no iPad em paisagem, barra inferior no resto', async ({ page }, info) => {
  await entrar(page)
  const lateral = info.project.name === 'ipad-paisagem'
  const caixa = await navegacao(page).boundingBox()
  const viewport = page.viewportSize()
  if (!caixa || !viewport) throw new Error('sem medidas')
  if (lateral) {
    expect(caixa.x + caixa.width).toBeLessThan(viewport.width / 3)
    expect(caixa.y + caixa.height).toBeLessThan(viewport.height - 100)
  } else {
    expect(caixa.y + caixa.height).toBeCloseTo(viewport.height, 0)
    expect(caixa.width).toBeCloseTo(viewport.width, 0)
  }
})

test('nome exibido: valida, salva e muda a saudação', async ({ page }) => {
  await entrar(page)
  await page.goto('./#/mais/configuracoes')
  const campo = page.getByLabel('Nome exibido')
  await campo.fill('   ')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('alert')).toHaveText('Digite um nome.')

  await campo.fill('  Ri  ')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(campo).toHaveValue('Ri')
  await expect(page).toHaveTitle('Ri · Residência')

  await page.reload()
  await page.goto('./#/hoje')
  await expect(page.getByTestId('saudacao')).toHaveText(/, Ri\.$/)
})

test('tema escuro neste aparelho', async ({ page }) => {
  await entrar(page)
  await page.goto('./#/mais/configuracoes')
  await page.getByRole('radio', { name: /Escuro/ }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByRole('radio', { name: /Claro/ }).click()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
})

test('critério da Fase 1: iPad → iPhone, inclusive offline', async ({ browser }, info) => {
  test.skip(info.project.name !== 'ipad-paisagem', 'Usa dois aparelhos; roda uma vez só.')

  const ipad = await browser.newContext({ ...devices['iPad (gen 11) landscape'], locale: 'pt-BR' })
  const iphone = await browser.newContext({ ...devices['iPhone 16'], locale: 'pt-BR' })
  const pIpad = await ipad.newPage()
  const pIphone = await iphone.newPage()
  await entrar(pIpad)
  await entrar(pIphone)

  async function mudarNome(nome: string) {
    await pIpad.goto('./#/mais/configuracoes')
    await pIpad.getByLabel('Nome exibido').fill(nome)
    await pIpad.getByRole('button', { name: 'Salvar' }).click()
    await pIpad.goto('./#/hoje')
  }

  // Online: aparece no iPhone sem recarregar.
  await mudarNome('Riala teste')
  await expect(pIphone.getByTestId('saudacao')).toHaveText(/, Riala teste\.$/, { timeout: 15_000 })

  // Offline: fica no iPad como "pendente" e não chega ao iPhone.
  await ipad.setOffline(true)
  await mudarNome('Riala offline')
  await expect(pIpad.getByTestId('saudacao')).toHaveText(/, Riala offline\.$/)
  await expect(indicador(pIpad)).toHaveAttribute('data-status', 'pendente')
  await pIphone.waitForTimeout(1_500)
  await expect(pIphone.getByTestId('saudacao')).toHaveText(/, Riala teste\.$/)

  // De volta online: sincroniza sozinho.
  await ipad.setOffline(false)
  await expect(indicador(pIpad)).toHaveAttribute('data-status', 'sincronizado', { timeout: 45_000 })
  await expect(pIphone.getByTestId('saudacao')).toHaveText(/, Riala offline\.$/, { timeout: 15_000 })

  await ipad.close()
  await iphone.close()
})
