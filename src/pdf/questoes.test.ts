import { describe, expect, it } from 'vitest'
import { lerQuestoes, tirarRepetidas } from './questoes'

const questao = (n: number) => [`${n}. Enunciado fictício número ${n},`, 'com segunda linha.', '(A) um', '(B) dois', '(C) três', '(D) quatro']

describe('leitura de questões', () => {
  it('lê enunciado e alternativas de questões fictícias', () => {
    const lidas = lerQuestoes([[...questao(1), ...questao(2), ...questao(3)], [...questao(4), ...questao(5), ...questao(6)]])
    expect(lidas.map((q) => q.numero)).toEqual([1, 2, 3, 4, 5, 6])
    expect(lidas[1]).toMatchObject({
      enunciado: 'Enunciado fictício número 2, com segunda linha.',
      alternativas: { A: 'um', B: 'dois', C: 'três', D: 'quatro' },
    })
  })
  it('tira cabeçalhos repetidos, mesmo com o número da página mudando', () => {
    const paginas = [1, 2, 3, 4, 5].map((n) => [`Prova fictícia página ${n}`, `Conteúdo ${'abcde'[n - 1]}`])
    expect(tirarRepetidas(paginas)).toEqual(['a', 'b', 'c', 'd', 'e'].map((x) => `Conteúdo ${x}`))
  })
})
