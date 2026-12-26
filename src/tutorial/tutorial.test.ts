import { describe, expect, it } from 'vitest'
import { deveAbrirSozinho, passosPara, VERSAO_TUTORIAL } from './passos'
import { posicionarBalao, recortarAlvo } from './posicao'

describe('passos do tutorial', () => {
  it('ensina a instalar só quando ainda não está instalado', () => {
    const ids = (instalado: boolean) => passosPara({ instalado }).map((p) => p.id)
    expect(ids(false)).toContain('instalar')
    expect(ids(true)).not.toContain('instalar')
    expect(new Set(ids(false)).size).toBe(ids(false).length)
  })

  it('abre sozinho uma vez, e só com o perfil confirmado', () => {
    expect(deveAbrirSozinho({ confirmado: true, tutorialVisto: 0 })).toBe(true)
    expect(deveAbrirSozinho({ confirmado: false, tutorialVisto: 0 })).toBe(false)
    expect(deveAbrirSozinho({ confirmado: true, tutorialVisto: VERSAO_TUTORIAL })).toBe(false)
  })
})

describe('posicionarBalao', () => {
  const balao = { largura: 340, altura: 220 }
  const iphone = { largura: 393, altura: 660 }
  const ipad = { largura: 1180, altura: 820 }

  it('sem alvo, fica no centro', () => {
    expect(posicionarBalao(null, balao, ipad)).toEqual({ x: 420, y: 300 })
  })

  it('fica acima da barra inferior e dentro da tela', () => {
    expect(posicionarBalao({ x: 328, y: 604, largura: 65, altura: 56 }, balao, iphone)).toEqual({ x: 37, y: 368 })
  })

  it('fica abaixo de um alvo no topo', () => {
    expect(posicionarBalao({ x: 16, y: 80, largura: 361, altura: 100 }, balao, iphone).y).toBe(196)
  })

  it('fica ao lado da barra lateral, sem passar do fim da tela', () => {
    expect(posicionarBalao({ x: 12, y: 780, largura: 216, altura: 24 }, balao, ipad)).toEqual({ x: 244, y: 584 })
  })

  it('sem espaço, encosta embaixo', () => {
    expect(posicionarBalao({ x: 0, y: 50, largura: 393, altura: 560 }, balao, iphone).y).toBe(424)
  })
})

describe('recortarAlvo', () => {
  const balao = { largura: 340, altura: 220 }
  const iphone = { largura: 393, altura: 660 }

  it('encurta o alvo alto demais até o balão caber sem cobri-lo', () => {
    const alto = { x: 0, y: 50, largura: 393, altura: 560 }
    const cortado = recortarAlvo(alto, balao, iphone)
    expect(cortado).toEqual({ ...alto, altura: 358 })
    expect(posicionarBalao(cortado, balao, iphone)).toEqual(posicionarBalao(alto, balao, iphone))
  })

  it('não mexe no alvo que já cabe', () => {
    const baixo = { x: 16, y: 80, largura: 361, altura: 100 }
    expect(recortarAlvo(baixo, balao, iphone)).toBe(baixo)
    expect(recortarAlvo(null, balao, iphone)).toBeNull()
  })
})
