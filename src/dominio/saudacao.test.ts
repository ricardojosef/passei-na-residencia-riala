import { describe, expect, it } from 'vitest'
import { saudacaoPorHorario } from './saudacao'

// Horários em UTC; São Paulo = UTC-3.
describe('saudacaoPorHorario', () => {
  it.each([
    ['2026-12-22T07:59:00Z', 'Boa noite'], // 04h59
    ['2026-12-22T08:00:00Z', 'Bom dia'], // 05h00
    ['2026-12-22T14:59:00Z', 'Bom dia'], // 11h59
    ['2026-12-22T15:00:00Z', 'Boa tarde'], // 12h00
    ['2026-12-22T20:59:00Z', 'Boa tarde'], // 17h59
    ['2026-12-22T21:00:00Z', 'Boa noite'], // 18h00
    ['2026-12-23T02:30:00Z', 'Boa noite'], // 23h30 do dia 22
  ])('%s → %s', (instante, esperado) => {
    expect(saudacaoPorHorario(new Date(instante))).toBe(esperado)
  })
})
