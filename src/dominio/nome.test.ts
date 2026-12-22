import { describe, expect, it } from 'vitest'
import { NOME_PADRAO, nomeOuPadrao, validarNomeExibido } from './nome'

describe('validarNomeExibido', () => {
  it('limpa espaços extras', () => {
    expect(validarNomeExibido('  Maria   Clara ')).toEqual({ ok: true, nome: 'Maria Clara' })
  })

  it('rejeita vazio', () => {
    expect(validarNomeExibido('   ').ok).toBe(false)
  })

  it('aceita acentos e conta caracteres, não bytes', () => {
    const nome = 'Ação'.repeat(7) // 28 caracteres
    expect(validarNomeExibido(nome)).toEqual({ ok: true, nome })
  })

  it('rejeita mais de 30 caracteres', () => {
    expect(validarNomeExibido('a'.repeat(31)).ok).toBe(false)
  })
})

describe('nomeOuPadrao', () => {
  it('usa o padrão quando não há nome salvo ou ele é inválido', () => {
    expect(nomeOuPadrao(undefined)).toBe(NOME_PADRAO)
    expect(nomeOuPadrao(42)).toBe(NOME_PADRAO)
    expect(nomeOuPadrao('  ')).toBe(NOME_PADRAO)
  })

  it('usa o nome salvo', () => {
    expect(nomeOuPadrao('Ri')).toBe('Ri')
  })
})
