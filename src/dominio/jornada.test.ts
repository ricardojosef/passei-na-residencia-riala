import { describe, expect, it } from 'vitest'
import { acertoPorArea, diasDaSemana, montarJornada } from './jornada'
import type { Prova, RegistroQuestoes, Sessao, Tentativa } from './tipos'

const sessao = (data: string, minutos: number): Sessao => ({ id: data + minutos, data, categoria: 'questoes', minutos, origem: 'manual', criadoEm: 0 })
const c = (area: string) => ({ area, tema: null }) as Prova['classificacao'][number]
const prova: Prova = {
  id: 'p1', titulo: 'Prova fictícia', instituicao: 'einstein', ano: 2030, banca: '', caderno: '', alternativas: 4, total: 4, duracaoMin: 60,
  gabarito: ['A', 'B', 'C', 'X'], gabaritoStatus: 'definitivo', regraAnuladas: 'excluir', reservada: false,
  classificacao: [c('cm'), c('cm'), c('ped'), c('ped')], tamanhoMedio: 0, temTexto: false, criadoEm: 0,
}
const tentativa = (id: string, extra: Partial<Tentativa> = {}): Tentativa => ({
  id, provaId: 'p1', data: '2030-03-10', status: 'corrigida', modo: 'grade', respostas: ['A', 'C', '', 'D'], duvidas: [], conferir: [], motivos: {}, resolvidas: [], criadoEm: 0, ...extra,
})
const registro: RegistroQuestoes = { id: 'r', data: '2030-03-10', area: 'ped', tema: null, quantidade: 10, acertos: 8, minutos: 0, origem: 'Outra', criadoEm: 0 }

describe('diasDaSemana', () => {
  // 2030-03-13 é quarta-feira.
  const dias = diasDaSemana('2030-03-13', [sessao('2030-03-11', 70), sessao('2030-03-11', 70), sessao('2030-03-13', 300)], {
    metaSemanalMin: 840,
    plantoes: ['2030-03-12'],
  })
  it('vai de segunda a domingo e sabe onde está hoje', () => {
    expect(dias.map((d) => d.nome)).toEqual(['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'])
    expect(dias.map((d) => d.quando)).toEqual(['passado', 'passado', 'hoje', 'futuro', 'futuro', 'futuro', 'futuro'])
  })
  it('divide a meta pelos dias sem plantão e não passa de cheio', () => {
    expect(dias[0]).toMatchObject({ minutos: 140, cheio: 1 })
    expect(dias[1]).toMatchObject({ plantao: true, cheio: 0 })
    expect(dias[2]?.cheio).toBe(1)
    expect(diasDaSemana('2030-03-13', [sessao('2030-03-11', 60)], { metaSemanalMin: 840, plantoes: [] })[0]?.cheio).toBe(0.5)
  })
})

it('acertoPorArea soma provas e registros, sem as anuladas fora da conta', () => {
  expect(acertoPorArea([prova], [tentativa('t1'), tentativa('t2', { status: 'aberta' })], [registro])).toEqual([
    { area: 'cm', acertos: 1, total: 2, percentual: 50 },
    { area: 'ped', acertos: 8, total: 11, percentual: (8 / 11) * 100 },
  ])
})

it('montarJornada conta a prova uma vez, mesmo refeita, e ignora branco', () => {
  const j = montarJornada([prova, { ...prova, id: 'p2' }], [tentativa('t1', { resolvidas: [2] }), tentativa('t2')], [registro])
  expect(j).toEqual({ provas: { feitas: 1, total: 2 }, erros: { resolvidos: 1, total: 4 }, questoes: 16 })
})
