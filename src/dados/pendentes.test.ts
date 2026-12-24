import { describe, expect, it } from 'vitest'
import { aplicarTodas, mesclar, semConfirmadas, type Gravacao } from './pendentes'

const g = (dados: Gravacao['dados'], mesclarDados = true): Gravacao => ({ caminho: 't/1', dados, mesclar: mesclarDados, em: 0 })
const confirmar = (l: Gravacao[], doc: Record<string, unknown> | undefined) => semConfirmadas(l, () => true, () => doc)

describe('gravações ainda não devolvidas pelo banco', () => {
  it('mescla mapas e troca listas, como o Firestore', () => {
    expect(mesclar({ r: ['A'], m: { 1: 'x' } }, { r: ['B', 'C'], m: { 2: 'y' } })).toEqual({ r: ['B', 'C'], m: { 1: 'x', 2: 'y' } })
  })
  it('um retorno atrasado não desfaz o toque seguinte', () => {
    const l = confirmar([g({ r: ['A', ''] }), g({ r: ['A', 'B'] })], { r: ['A', ''] })
    expect(l).toHaveLength(1)
    expect(aplicarTodas('t/1', { r: ['A', ''] }, l)).toEqual({ r: ['A', 'B'] })
  })
  it('se o banco pulou direto para a última, as anteriores saem junto', () => {
    expect(confirmar([g({ r: ['A', ''] }), g({ r: ['A', 'B'] })], { r: ['A', 'B'] })).toEqual([])
  })
  it('apagar some na hora; mudar o que não existe não cria um documento pela metade', () => {
    expect(aplicarTodas('t/1', { a: 1 }, [g(null)])).toBeUndefined()
    expect(aplicarTodas('t/1', undefined, [g({ a: 1 })])).toBeUndefined()
    expect(confirmar([g(null)], undefined)).toEqual([])
  })
})
