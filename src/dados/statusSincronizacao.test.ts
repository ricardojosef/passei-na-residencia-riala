import { describe, expect, it } from 'vitest'
import { calcularStatus } from './statusSincronizacao'

describe('calcularStatus', () => {
  it('pendência tem prioridade, com ou sem conexão', () => {
    expect(calcularStatus({ online: true, pendente: true })).toBe('pendente')
    expect(calcularStatus({ online: false, pendente: true })).toBe('pendente')
  })

  it('sem pendência', () => {
    expect(calcularStatus({ online: true, pendente: false })).toBe('sincronizado')
    expect(calcularStatus({ online: false, pendente: false })).toBe('sem-conexao')
  })
})
