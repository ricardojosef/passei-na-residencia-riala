import type { PrioridadeTema } from './prioridade'
import { nomeTema } from './taxonomia'
import type { Categoria, Preferencias } from './tipos'

export interface Bloco {
  id: string
  categoria: Categoria
  minutos: number
  titulo: string
  porque: string
  area?: string
  tema?: string
  /** Para onde o botão leva, além de iniciar o cronômetro. */
  caminho?: string
}

const MIN_POR_QUESTAO = 3
const CARDS_POR_MIN = 1.5
const arredondar = (n: number) => Math.round(n / 5) * 5

/** Plano das próximas horas: cards vencidos, correção pendente, questões e teoria do que mais rende. */
export function montarPlano(entrada: {
  minutos: number
  cardsParaHoje: number
  correcaoPendente: { titulo: string; caminho: string } | null
  prioridades: readonly PrioridadeTema[]
  divisao: Preferencias['divisao']
}): Bloco[] {
  const { minutos, cardsParaHoje, correcaoPendente, prioridades, divisao } = entrada
  if (minutos < 10) return []
  const soma = divisao.questoes + divisao.revisao + divisao.teoria || 100
  const blocos: Bloco[] = []
  let resto = minutos

  const revisao = Math.min(arredondar((minutos * divisao.revisao) / soma), Math.max(5, arredondar(cardsParaHoje / CARDS_POR_MIN)))
  if (cardsParaHoje > 0 && revisao >= 5) {
    blocos.push({
      id: 'revisao',
      categoria: 'revisao',
      minutos: revisao,
      titulo: `Revisar ${cardsParaHoje} ${cardsParaHoje === 1 ? 'card' : 'cards'}`,
      porque: 'Cards vencidos primeiro: é o que está prestes a ser esquecido.',
      caminho: '/revisar',
    })
    resto -= revisao
  }

  // Teoria só dos temas em que houve erro.
  const comErro = prioridades.find((p) => /errou [1-9]/.test(p.motivo))
  const teoria = comErro ? Math.min(resto, arredondar((minutos * divisao.teoria) / soma)) : 0
  if (comErro && teoria >= 10) resto -= teoria

  if (correcaoPendente && resto >= 15) {
    const m = Math.min(60, resto)
    blocos.push({
      id: 'correcao',
      categoria: 'correcao',
      minutos: m,
      titulo: `Terminar a correção: ${correcaoPendente.titulo}`,
      porque: 'Entender os erros enquanto a prova está fresca rende mais do que fazer outra.',
      caminho: correcaoPendente.caminho,
    })
    resto -= m
  }

  const alvos = prioridades.slice(0, resto >= 50 ? 2 : 1)
  alvos.forEach((p, i) => {
    const m = i === alvos.length - 1 ? resto : arredondar(resto * 0.6)
    if (m < 10) return
    blocos.push({
      id: `questoes-${p.tema}`,
      categoria: 'questoes',
      minutos: m,
      titulo: `${Math.max(3, Math.round(m / MIN_POR_QUESTAO))} questões de ${nomeTema(p.tema)}`,
      porque: p.motivo,
      area: p.area,
      tema: p.tema,
    })
    resto -= m
  })
  if (alvos.length === 0 && resto >= 10) {
    blocos.push({
      id: 'questoes',
      categoria: 'questoes',
      minutos: resto,
      titulo: `${Math.round(resto / MIN_POR_QUESTAO)} questões mistas`,
      porque: 'Ainda não há dados para priorizar temas. Importe uma prova ou registre questões do MedCel.',
    })
  }

  if (comErro && teoria >= 10) {
    blocos.push({
      id: 'teoria',
      categoria: 'teoria',
      minutos: teoria,
      titulo: `Teoria: ${nomeTema(comErro.tema)}`,
      porque: 'Teoria apenas do que você errou.',
      area: comErro.area,
      tema: comErro.tema,
    })
  }
  return blocos
}
