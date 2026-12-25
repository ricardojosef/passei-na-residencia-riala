import { corrigir } from './correcao'
import { listarErros } from './erros'
import { minutosEntre } from './semana'
import { AREAS } from './taxonomia'
import { inicioDaSemana, somarDias } from './tempo'
import type { Prova, RegistroQuestoes, Sessao, Tentativa } from './tipos'

export interface DiaDaSemana {
  data: string
  nome: string
  minutos: number
  /** 0 a 1: quanto do dia foi preenchido, em relação à parte que caberia a ele na semana. */
  cheio: number
  plantao: boolean
  quando: 'passado' | 'hoje' | 'futuro'
}

const NOMES = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

/** Os sete dias da semana atual. Dia vazio é só vazio: não há sequência a perder. */
export function diasDaSemana(
  hoje: string,
  sessoes: readonly Sessao[],
  opcoes: { metaSemanalMin: number; plantoes: readonly string[] },
): DiaDaSemana[] {
  const segunda = inicioDaSemana(hoje)
  const datas = NOMES.map((_, i) => somarDias(segunda, i))
  const livres = datas.filter((d) => !opcoes.plantoes.includes(d)).length
  const parte = opcoes.metaSemanalMin / Math.max(1, livres)
  return datas.map((data, i) => {
    const minutos = minutosEntre(sessoes, data, data)
    return {
      data,
      nome: NOMES[i]!,
      minutos,
      cheio: parte > 0 ? Math.min(1, minutos / parte) : minutos > 0 ? 1 : 0,
      plantao: opcoes.plantoes.includes(data),
      quando: data < hoje ? 'passado' : data === hoje ? 'hoje' : 'futuro',
    }
  })
}

export interface AcertoPorArea {
  area: string
  acertos: number
  total: number
  percentual: number
}

/** Tudo o que já foi respondido, das provas corrigidas e dos registros, somado por grande área. */
export function acertoPorArea(
  provas: readonly Prova[],
  tentativas: readonly Tentativa[],
  registros: readonly RegistroQuestoes[],
): AcertoPorArea[] {
  const soma = new Map<string, { acertos: number; total: number }>()
  const juntar = (area: string, acertos: number, total: number) => {
    const s = soma.get(area) ?? { acertos: 0, total: 0 }
    soma.set(area, { acertos: s.acertos + acertos, total: s.total + total })
  }
  const mapa = new Map(provas.map((p) => [p.id, p]))
  for (const t of tentativas) {
    const prova = mapa.get(t.provaId)
    if (!prova || t.status !== 'corrigida') continue
    for (const [area, p] of Object.entries(corrigir(prova, t.respostas).porArea)) juntar(area, p.acertos, p.total)
  }
  for (const r of registros) juntar(r.area, r.acertos, r.quantidade)
  return AREAS.flatMap(({ id }) => {
    const s = soma.get(id)
    return s && s.total > 0 ? [{ area: id, ...s, percentual: (s.acertos / s.total) * 100 }] : []
  })
}

export interface Jornada {
  provas: { feitas: number; total: number }
  erros: { resolvidos: number; total: number }
  questoes: number
}

/** O caminho já andado. Prova conta uma vez, mesmo refeita. */
export function montarJornada(
  provas: readonly Prova[],
  tentativas: readonly Tentativa[],
  registros: readonly RegistroQuestoes[],
): Jornada {
  const ids = new Set(provas.map((p) => p.id))
  const corrigidas = tentativas.filter((t) => t.status === 'corrigida' && ids.has(t.provaId))
  const erros = listarErros(provas, tentativas)
  return {
    provas: { feitas: new Set(corrigidas.map((t) => t.provaId)).size, total: provas.length },
    erros: { resolvidos: erros.filter((e) => e.resolvida).length, total: erros.length },
    questoes:
      corrigidas.reduce((s, t) => s + t.respostas.filter(Boolean).length, 0) + registros.reduce((s, r) => s + r.quantidade, 0),
  }
}
