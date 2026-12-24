import { describe, expect, it } from 'vitest'
import { AREAS } from '../dominio/taxonomia'
import { emGrupos, paginasPorPedido, POR_EXPLICACAO, proximaCota } from './fila'
import { interpretarErro, textoDaResposta } from './gemini'
import { lerCaptura, lerClassificacao, lerExplicacoes, lerMarcas } from './pedidos'

const TEMA = AREAS[0]!.temas[0]!.id

describe('leitura das marcas', () => {
  it('dúvida, rasura, duas marcas e nenhuma vão para conferência', () => {
    const itens = [
      { questao: 1, pagina: 1, marcada: 'A', rasura: false, confianca: 0.98 },
      { questao: 2, pagina: 1, marcada: 'B', rasura: true, confianca: 0.98 },
      { questao: 3, pagina: 2, marcada: 'varias', rasura: false, confianca: 0.9 },
      { questao: 4, pagina: 2, marcada: 'nenhuma', rasura: false, confianca: 1 },
      { questao: 5, pagina: 2, marcada: 'C', rasura: false, confianca: 0.5 },
      { questao: 99, pagina: 2, marcada: 'C', rasura: false, confianca: 1 },
    ]
    const r = lerMarcas({ itens }, 10, [7, 8])
    expect(r.map((m) => [m.numero, m.resposta, m.conferir, m.pagina])).toEqual([
      [1, 'A', false, 7],
      [2, 'B', true, 7],
      [3, '', true, 8],
      [4, '', true, 8],
      [5, 'C', true, 8],
    ])
  })
  it('a mesma questão lida de dois jeitos vira dúvida', () => {
    const q = (marcada: string) => ({ questao: 1, pagina: 1, marcada, rasura: false, confianca: 1 })
    expect(lerMarcas({ itens: [q('A'), q('B')] }, 5, [1])[0]?.conferir).toBe(true)
  })
  it('resposta malformada não quebra', () => {
    for (const r of [null, {}, { itens: 'x' }, { itens: [null, 3] }]) expect(lerMarcas(r, 5, [1])).toEqual([])
  })
})

describe('demais respostas da IA', () => {
  it('só aceita temas da taxonomia', () => {
    const r = lerClassificacao({ itens: [{ questao: 1, tema: TEMA, tipo: 'exame', subtema: '' }, { questao: 2, tema: 'inventado', tipo: 'exame' }] })
    expect([...r.keys()]).toEqual([1])
    expect(r.get(1)).toMatchObject({ tema: TEMA, origem: 'ia', tipo: 'exame' })
  })
  it('guarda a divergência, tira links e limita a 3 cards', () => {
    const cards = Array.from({ length: 5 }, () => ({ tipo: 'pergunta', frente: 'f', verso: 'v' }))
    const [e] = lerExplicacoes(
      { itens: [{ questao: 2, porque_correta: 'porque sim', diretriz: 'Diretriz X https://falso.exemplo', discorda_do_gabarito: true, cards }] },
      [2],
    )
    expect(e?.explicacao).toMatchObject({ divergencia: true, diretriz: 'Diretriz X' })
    expect(e?.cards).toHaveLength(3)
    expect(lerExplicacoes({ itens: [{ questao: 9, porque_correta: 'x' }] }, [2])).toEqual([])
  })
  it('captura do MedCel recusa números impossíveis', () => {
    const i = { tema: TEMA, area: '', minutos: 0 }
    expect(lerCaptura({ itens: [{ ...i, quantidade: 10, acertos: 7 }, { ...i, quantidade: 5, acertos: 9 }] })).toHaveLength(1)
  })
})

describe('limites', () => {
  it('uma prova de 100 questões cabe em até 15 chamadas Flash', () => {
    const marcas = Math.ceil(40 / paginasPorPedido(40))
    const explicacoes = emGrupos(Array.from({ length: 40 }), POR_EXPLICACAO).length
    expect(marcas + explicacoes).toBeLessThanOrEqual(15)
  })
  it('reconhece cota do dia, do minuto e chave ruim', () => {
    expect(interpretarErro(429, { error: { code: 'quota_exceeded' } }).tipo).toBe('cota-dia')
    expect(interpretarErro(429, { error: { code: 'rate_limit_exceeded' } }).tipo).toBe('cota-minuto')
    expect(interpretarErro(400, { error: { message: 'API key not valid.' } }).tipo).toBe('chave')
    expect(interpretarErro(503, null).tipo).toBe('rede')
  })
  it('a cota volta à meia-noite do Pacífico', () => {
    expect(new Date(proximaCota(new Date('2027-01-10T20:00:00Z'))).toISOString()).toBe('2027-01-11T08:05:00.000Z')
  })
  it('ignora o raciocínio na resposta', () => {
    const steps = [
      { type: 'thought', content: [{ type: 'text', text: 'pensando' }] },
      { type: 'model_output', content: [{ type: 'text', text: '{"a":1}' }] },
    ]
    expect(textoDaResposta({ steps })).toBe('{"a":1}')
  })
})
