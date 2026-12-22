import { describe, expect, it } from 'vitest'
import { executarMigracoes, type DadosDocumento, type LoteGravacao, type Migracao } from './executor'
import { MIGRACOES } from './lista'

function loteFalso() {
  const gravacoes: { caminho: string; dados: DadosDocumento }[] = []
  const lote: LoteGravacao = {
    definir(caminho, dados) {
      gravacoes.push({ caminho, dados })
    },
  }
  return { lote, gravacoes }
}

const ctx = { uid: 'u1', agora: 1_000 }

const migracao = (versao: number): Migracao => ({
  versao,
  descricao: `m${versao}`,
  aplicar(lote) {
    lote.definir(`users/u1/teste/m${versao}`, { ok: true }, { mesclar: true })
  },
})

describe('executarMigracoes', () => {
  it('de zero, aplica todas em ordem e grava a versão por último', () => {
    const { lote, gravacoes } = loteFalso()
    const r = executarMigracoes(0, [migracao(1), migracao(2)], lote, ctx)
    expect(r).toEqual({ tipo: 'migrado', de: 0, para: 2, aplicadas: ['m1', 'm2'] })
    expect(gravacoes.map((g) => g.caminho)).toEqual([
      'users/u1/teste/m1',
      'users/u1/teste/m2',
      'users/u1/config/meta',
    ])
    expect(gravacoes[2]?.dados).toEqual({ versaoEsquema: 2, migradoEm: 1_000 })
  })

  it('aplica só as que faltam', () => {
    const { lote, gravacoes } = loteFalso()
    const r = executarMigracoes(1, [migracao(1), migracao(2)], lote, ctx)
    expect(r).toMatchObject({ tipo: 'migrado', de: 1, para: 2, aplicadas: ['m2'] })
    expect(gravacoes).toHaveLength(2)
  })

  it('não grava nada quando está em dia', () => {
    const { lote, gravacoes } = loteFalso()
    expect(executarMigracoes(2, [migracao(1), migracao(2)], lote, ctx)).toEqual({ tipo: 'em-dia', versao: 2 })
    expect(gravacoes).toHaveLength(0)
  })

  it('não mexe nos dados quando outro aparelho já tem uma versão mais nova do app', () => {
    const { lote, gravacoes } = loteFalso()
    expect(executarMigracoes(5, [migracao(1)], lote, ctx)).toEqual({
      tipo: 'app-desatualizado',
      versaoDados: 5,
      versaoApp: 1,
    })
    expect(gravacoes).toHaveLength(0)
  })

  it('recusa lista com buraco ou fora de ordem', () => {
    const { lote } = loteFalso()
    expect(() => executarMigracoes(0, [migracao(1), migracao(3)], lote, ctx)).toThrow()
    expect(() => executarMigracoes(0, [migracao(2), migracao(1)], lote, ctx)).toThrow()
  })

  it('a lista oficial é válida e só usa caminhos da própria conta', () => {
    const { lote, gravacoes } = loteFalso()
    executarMigracoes(0, MIGRACOES, lote, ctx)
    for (const g of gravacoes) expect(g.caminho.startsWith('users/u1')).toBe(true)
  })
})
