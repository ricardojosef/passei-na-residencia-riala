import { describe, expect, it, vi } from 'vitest'
import { comRetentativas } from './retentativas'

describe('comRetentativas', () => {
  it('passa por tropeços curtos', async () => {
    const acao = vi.fn().mockRejectedValueOnce(new Error('rede')).mockRejectedValueOnce(new Error('rede')).mockResolvedValue('ok')
    await expect(comRetentativas(acao, [0, 0])).resolves.toBe('ok')
    expect(acao).toHaveBeenCalledTimes(3)
  })
  it('desiste depois da última espera', async () => {
    const acao = vi.fn().mockRejectedValue(new Error('rede'))
    await expect(comRetentativas(acao, [0, 0])).rejects.toThrow('rede')
    expect(acao).toHaveBeenCalledTimes(3)
  })
  it('não insiste quando a cota acabou', async () => {
    const acao = vi.fn().mockRejectedValue(Object.assign(new Error('cota'), { code: 'resource-exhausted' }))
    await expect(comRetentativas(acao, [0, 0])).rejects.toThrow('cota')
    expect(acao).toHaveBeenCalledTimes(1)
  })
})
