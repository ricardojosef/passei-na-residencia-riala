import { describe, expect, it } from 'vitest'
import { deJson, paraJson, validarBackup } from './backup'

describe('backup', () => {
  it('datas do Firestore vão e voltam pelo JSON', () => {
    const data = new Date('2027-03-10T12:00:00Z')
    const original = { a: [{ em: { toDate: () => data } }], n: 1, vazio: null }
    expect(deJson(JSON.parse(JSON.stringify(paraJson(original))))).toEqual({ a: [{ em: data }], n: 1, vazio: null })
  })
  it('recusa arquivos de outra origem', () => {
    expect(() => validarBackup({ app: 'outro' })).toThrow()
    expect(() => validarBackup(null)).toThrow()
    expect(validarBackup({ app: 'riala', versao: 1, em: '', colecoes: {} }).versao).toBe(1)
  })
})
