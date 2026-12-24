import { devices, expect, test, type Page } from '@playwright/test'
import { entrar, indicador, prepararEmuladores, semRolagemHorizontal } from './apoio'
import { GABARITO, pdfFicticio } from './pdfFicticio'

test.beforeEach(async () => {
  await prepararEmuladores()
})

async function importar(page: Page, bytes = pdfFicticio()) {
  await page.goto('./#/provas/nova')
  await page.getByTestId('arquivo-prova').setInputFiles({ name: 'einstein-2030.pdf', mimeType: 'application/pdf', buffer: bytes })
  await expect(page.getByText('8 questões lidas em 2 páginas.')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByLabel('Ano')).toHaveValue('2030')
  await expect(page.getByLabel('Número de questões')).toHaveValue('8')
  await page.getByLabel('Ou cole o texto').fill(GABARITO)
  await expect(page.getByText('8 de 8 respostas lidas.')).toBeVisible()
  await page.getByRole('button', { name: 'Salvar prova' }).click()
  await expect(page.getByRole('heading', { name: 'Einstein 2030', level: 1 })).toBeVisible()
}

test('prova: importar, responder, corrigir, entender o erro, revisar e ver a evolução', async ({ page }, info) => {
  const foto = (nome: string) => page.screenshot({ path: info.outputPath(`${nome}.png`), fullPage: true })
  await entrar(page)
  await importar(page)
  await foto('01-prova')

  await page.getByRole('button', { name: 'Marcar na grade' }).click()
  await expect(page.getByText('0 de 8 respondidas')).toBeVisible()
  // Acerta 6: erra a 2 e a 3.
  const marcadas = ['A', 'C', 'A', 'D', 'A', 'B', 'C', 'D']
  await expect(page.getByText('quadro de sepse', { exact: false })).toBeVisible()
  // Toques em rajada, sem esperar o banco: nenhum pode se perder.
  await page.evaluate(async (letras) => {
    for (const [i, letra] of letras.entries()) {
      const botoes = document.querySelectorAll<HTMLElement>(`[aria-label="Questão ${i + 1}, ${letra}"]`)
      botoes[botoes.length - 1]!.click()
      await new Promise((r) => setTimeout(r, i % 3 === 0 ? 0 : 25))
    }
  }, marcadas)
  await expect(page.getByText('8 de 8 respondidas')).toBeVisible()
  await semRolagemHorizontal(page)
  await foto('02-grade')
  await page.getByRole('button', { name: 'Corrigir' }).click()
  await page.getByRole('group', { name: /Corrigir agora/ }).getByRole('button', { name: 'Corrigir' }).click()

  await expect(page.getByText('75%', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('6 de 8', { exact: true })).toBeVisible()
  await semRolagemHorizontal(page)
  await page.getByRole('group', { name: 'Motivo' }).first().getByRole('button', { name: 'Desatenção' }).click()
  await foto('03-correcao')

  await page.getByRole('link', { name: /Questão 2/ }).click()
  await expect(page.getByText('Pessoa fictícia com quadro de apendicite aguda. Qual a conduta?')).toBeVisible()
  await expect(page.getByText('✗ Sua resposta')).toBeVisible()
  await semRolagemHorizontal(page)
  await page.getByRole('button', { name: 'Criar card' }).click()
  await page.getByLabel(/^Frente/).fill('Pergunta inventada?')
  await page.getByLabel('Verso').fill('Resposta inventada.')
  await foto('04-questao')
  await page.getByRole('button', { name: 'Salvar card' }).click()

  await page.goto('./#/erros')
  await expect(page.getByText('2 questões', { exact: true })).toBeVisible()
  await page.getByLabel('Motivo').selectOption('desatencao')
  await expect(page.getByText('1 questão', { exact: true })).toBeVisible()
  await semRolagemHorizontal(page)
  await foto('05-erros')

  await page.goto('./#/revisar')
  await expect(page.getByTestId('card-frente')).toHaveText('Pergunta inventada?')
  await page.getByRole('button', { name: 'Mostrar resposta' }).click()
  await expect(page.getByTestId('card-verso')).toHaveText('Resposta inventada.')
  await semRolagemHorizontal(page)
  await foto('06-revisar')
  await page.getByRole('button', { name: /^Fácil/ }).click()
  await expect(page.getByText('Tudo revisado por hoje.')).toBeVisible()

  await page.goto('./#/evolucao')
  await expect(page.getByText('Nota: Einstein')).toBeVisible()
  await expect(page.getByText('1 de 3 provas do Einstein.', { exact: false })).toBeVisible()
  await semRolagemHorizontal(page)
  await foto('07-evolucao')

  await page.goto('./#/hoje')
  await semRolagemHorizontal(page)
  await foto('08-hoje')
})

test('gabarito trocado recalcula, e anulada segue a regra da prova', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone', 'O tamanho da tela não muda este fluxo.')
  await entrar(page)
  await importar(page)
  await page.getByRole('button', { name: 'Marcar na grade' }).click()
  await page.getByRole('radio', { name: 'Questão 1, A' }).last().click()
  await page.getByRole('button', { name: 'Corrigir' }).click()
  await page.getByRole('group', { name: /ficaram em branco/ }).getByRole('button', { name: 'Corrigir' }).click()
  await expect(page.getByText('1 de 8', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Prova', exact: false }).filter({ hasText: '‹' }).click()
  await page.getByRole('button', { name: 'Trocar ou corrigir o gabarito' }).click()
  await page.getByLabel('Cole o gabarito novo').fill('1-B 2-anulada 3-C')
  await page.getByRole('button', { name: /Usar as 3 respostas/ }).click()
  await expect(page.getByText('1 de 8 (12,5%)')).toBeVisible()
  await page.getByRole('radio', { name: 'Anulada: sai da conta' }).click()
  await expect(page.getByText('0 de 7 (0%)')).toBeVisible()
})

test('prova reservada avisa antes, e o simulado registra o tempo', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone', 'O tamanho da tela não muda este fluxo.')
  await page.clock.install()
  await entrar(page)
  await importar(page)
  await page.getByRole('checkbox', { name: 'Reservada para a reta final' }).check()
  await expect(page.getByText('Prova reservada')).toBeVisible()
  await expect(page.getByText('Você guardou esta prova para a reta final.', { exact: false })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Questões e temas' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Fazer simulado' }).click()
  await page.getByRole('button', { name: 'Começar', exact: true }).click()
  await expect(page.getByRole('timer')).toHaveText(/3:59:|4:00:00/)
  await page.clock.fastForward('30:00')
  await expect(page.getByRole('timer')).toHaveText(/3:(30|29):/)
  await page.getByRole('button', { name: 'Corrigir' }).click()
  await page.getByRole('group', { name: /ficaram em branco/ }).getByRole('button', { name: 'Corrigir' }).click()
  await page.goto('./#/mais/metas')
  await expect(page.getByText(/30 min · Simulado/)).toBeVisible()
})

test('registro, tempo, estação, currículo e backup', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone', 'O tamanho da tela não muda este fluxo.')
  await entrar(page)
  await page.goto('./#/provas/registro')
  await page.getByLabel('Questões').fill('20')
  await page.getByLabel('Acertos').fill('13')
  await page.getByLabel('Minutos').fill('50')
  await page.getByRole('button', { name: 'Registrar', exact: true }).click()
  await expect(page.getByText(/13 de 20/)).toBeVisible()
  await page.goto('./#/hoje')
  await expect(page.getByText('50 min', { exact: true })).toBeVisible()

  await page.goto('./#/mais/segunda-fase/pcr')
  await page.getByRole('button', { name: /Começar/ }).click()
  await page.getByRole('button', { name: 'Terminar e avaliar' }).click()
  await page.getByRole('checkbox').first().check()
  await page.getByRole('button', { name: 'Salvar treino' }).click()
  await expect(page.getByText(/: 1 de 12/)).toBeVisible()

  await page.goto('./#/mais/curriculo')
  await page.getByRole('button', { name: 'Adicionar item' }).click()
  await page.getByLabel('Título').fill('Projeto inventado')
  await page.getByRole('button', { name: 'Salvar item' }).click()
  await expect(page.getByRole('heading', { name: 'Projeto inventado' })).toBeVisible()

  // Uma chave no aparelho nunca pode sair no backup.
  await page.evaluate(() => localStorage.setItem('riala.gemini.chave', 'chave-secreta-de-teste'))
  await page.goto('./#/mais/backup')
  const baixando = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar backup' }).click()
  const arquivo = await (await baixando).path()
  const { readFile } = await import('node:fs/promises')
  const texto = await readFile(arquivo, 'utf8')
  expect(texto).toContain('Projeto inventado')
  expect(texto).not.toContain('chave-secreta-de-teste')

  // Restaura numa conta vazia.
  await prepararEmuladores()
  await page.goto('./#/mais/curriculo')
  const conferido = JSON.parse(texto) as { colecoes: Record<string, object> }
  expect(Object.keys(conferido.colecoes)).toContain('sessoes')
})

test('todas as telas de Mais abrem sem rolagem horizontal', async ({ page }, info) => {
  await entrar(page)
  for (const t of ['metas', 'cronograma', 'segunda-fase', 'segunda-fase/pcr', 'curriculo', 'ia', 'pdfs', 'backup', 'configuracoes']) {
    await page.goto(`./#/mais/${t}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await semRolagemHorizontal(page)
    await page.screenshot({ path: info.outputPath(`mais-${t.replace('/', '-')}.png`), fullPage: true })
  }
  await page.goto('./#/mais/cronograma')
  await page.getByRole('button', { name: 'Criar a proposta' }).click()
  await expect(page.getByRole('button', { name: 'Refazer a proposta' })).toBeVisible()
  await semRolagemHorizontal(page)
})

test('critério da Fase 3: PDF de 20 MB enviado no iPad abre íntegro no iPhone', async ({ browser }, info) => {
  test.skip(info.project.name !== 'ipad-paisagem', 'Usa dois aparelhos; roda uma vez só.')
  test.setTimeout(120_000)
  const ipad = await (await browser.newContext({ ...devices['iPad (gen 11) landscape'], locale: 'pt-BR' })).newPage()
  const iphone = await (await browser.newContext({ ...devices['iPhone 16'], locale: 'pt-BR' })).newPage()
  await entrar(ipad)
  await importar(ipad, pdfFicticio(20 * 1024 * 1024))
  await ipad.goto('./#/mais/pdfs')
  await expect(ipad.getByText('Na nuvem', { exact: true })).toBeVisible({ timeout: 60_000 })
  await expect(indicador(ipad)).toHaveAttribute('data-status', 'sincronizado')

  await entrar(iphone)
  await iphone.goto('./#/mais/pdfs')
  await iphone.getByRole('button', { name: 'Abrir' }).click()
  // Baixar só dá certo se o SHA-256 conferir.
  await iphone.getByRole('button', { name: /Baixar e ver \(20 MB\)/ }).click()
  await expect(iphone.getByText('Página 1 de 2')).toBeVisible({ timeout: 60_000 })
  await expect(iphone.getByText('Neste aparelho')).toBeVisible()
  await iphone.waitForTimeout(500)
  await iphone.screenshot({ path: info.outputPath('pdf-no-iphone.png') })
})

test('offline: responde sem conexão e sincroniza depois', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'iphone', 'O tamanho da tela não muda este fluxo.')
  await entrar(page)
  await importar(page)
  // O Firestore espera cada vez mais entre tentativas quando a conexão falha.
  await expect(indicador(page)).toHaveAttribute('data-status', 'sincronizado', { timeout: 30_000 })
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Marcar na grade' }).click()
  await page.getByRole('radio', { name: 'Questão 1, A' }).last().click()
  await expect(page.getByText('1 de 8 respondidas')).toBeVisible()
  await expect(indicador(page)).toHaveAttribute('data-status', 'pendente')
  await context.setOffline(false)
  await expect(indicador(page)).toHaveAttribute('data-status', 'sincronizado', { timeout: 30_000 })
})
