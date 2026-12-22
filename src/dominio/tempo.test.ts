import { describe, expect, it } from 'vitest'
import { dataLocal, diasEntre, inicioDaSemana, partesEmSaoPaulo, somarDias } from './tempo'

describe('fuso America/Sao_Paulo', () => {
  it('os testes rodam em UTC, para provar que o código não depende do fuso do aparelho', () => {
    expect(new Date('2026-12-22T12:00:00Z').getTimezoneOffset()).toBe(0)
  })

  it('converte a hora de UTC para São Paulo (UTC-3, sem horário de verão)', () => {
    expect(partesEmSaoPaulo(new Date('2026-12-22T12:00:00Z')).hora).toBe(9)
    expect(partesEmSaoPaulo(new Date('2027-07-01T03:00:00Z')).hora).toBe(0)
  })

  it('a data muda à meia-noite de São Paulo, não à meia-noite UTC', () => {
    expect(dataLocal(new Date('2026-12-23T02:30:00Z'))).toBe('2026-12-22')
    expect(dataLocal(new Date('2026-12-23T03:00:00Z'))).toBe('2026-12-23')
  })

  it('virada de ano', () => {
    expect(dataLocal(new Date('2027-01-01T02:59:00Z'))).toBe('2026-12-31')
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('soma dias atravessando fevereiro de ano bissexto', () => {
    expect(somarDias('2028-02-28', 1)).toBe('2028-02-29')
    expect(somarDias('2027-02-28', 1)).toBe('2027-03-01')
    expect(somarDias('2027-03-01', -1)).toBe('2027-02-28')
  })

  it('conta dias entre datas', () => {
    expect(diasEntre('2026-12-22', '2027-11-02')).toBe(315)
    expect(diasEntre('2026-12-22', '2026-12-22')).toBe(0)
    expect(diasEntre('2026-12-23', '2026-12-22')).toBe(-1)
  })

  it('a semana começa na segunda-feira', () => {
    expect(inicioDaSemana('2026-12-21')).toBe('2026-12-21') // segunda
    expect(inicioDaSemana('2026-12-23')).toBe('2026-12-21') // quarta
    expect(inicioDaSemana('2026-12-27')).toBe('2026-12-21') // domingo
    expect(inicioDaSemana('2027-01-01')).toBe('2026-12-28') // sexta, semana atravessa o ano
  })

  it('rejeita data malformada', () => {
    expect(() => somarDias('22/12/2026', 1)).toThrow()
  })
})
