import { corrigir } from './correcao'
import { listarErros } from './erros'
import { dataCurta } from './semana'
import { inicioDaSemana, somarDias } from './tempo'
import type { Instituicao, Motivo, Prova, Sessao, Tentativa } from './tipos'

export interface PontoNota {
  rotulo: string
  valor: number
  nome: string
  nota: string
}

/** Notas de uma instituição, da mais antiga para a mais nova. */
export function notasPorProva(provas: readonly Prova[], tentativas: readonly Tentativa[], instituicao: Instituicao): PontoNota[] {
  const mapa = new Map(provas.filter((p) => p.instituicao === instituicao).map((p) => [p.id, p]))
  return tentativas
    .filter((t) => t.status === 'corrigida' && mapa.has(t.provaId))
    .sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm - b.criadoEm)
    .flatMap((t) => {
      const p = mapa.get(t.provaId)!
      const c = corrigir(p, t.respostas)
      return c.percentual === null
        ? []
        : [{ rotulo: dataCurta(t.data), valor: c.percentual, nome: p.titulo, nota: `${c.acertos} de ${c.total} questões` }]
    })
}

/** Os sete motivos em quatro grupos, cada um com um remédio diferente. */
export const GRUPOS_MOTIVO = {
  conteudo: { nome: 'Faltou conteúdo', motivos: ['nao-sabia', 'chutei'] },
  memoria: { nome: 'Esqueci', motivos: ['esqueci'] },
  decisao: { nome: 'Fiquei entre duas', motivos: ['entre-duas'] },
  leitura: { nome: 'Leitura, atenção ou tempo', motivos: ['interpretei', 'desatencao', 'tempo'] },
} as const satisfies Record<string, { nome: string; motivos: readonly Motivo[] }>

export function motivosPorMes(provas: readonly Prova[], tentativas: readonly Tentativa[]) {
  const meses = new Map<string, Record<string, number>>()
  for (const e of listarErros(provas, tentativas)) {
    if (!e.motivo) continue
    const mes = e.tentativa.data.slice(0, 7)
    const grupo = Object.entries(GRUPOS_MOTIVO).find(([, g]) => (g.motivos as readonly string[]).includes(e.motivo!))?.[0]
    if (!grupo) continue
    const m = meses.get(mes) ?? {}
    m[grupo] = (m[grupo] ?? 0) + 1
    meses.set(mes, m)
  }
  return [...meses]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([mes, valores]) => ({ rotulo: `${mes.slice(5)}/${mes.slice(2, 4)}`, valores }))
}

/** Horas por categoria nas últimas semanas (segunda a domingo). */
export function horasPorSemana(sessoes: readonly Sessao[], hoje: string, semanas = 8) {
  const atual = inicioDaSemana(hoje)
  return Array.from({ length: semanas }, (_, i) => {
    const ini = somarDias(atual, -7 * (semanas - 1 - i))
    const fim = somarDias(ini, 6)
    const valores: Record<string, number> = {}
    for (const s of sessoes) {
      if (s.data >= ini && s.data <= fim) valores[s.categoria] = (valores[s.categoria] ?? 0) + s.minutos / 60
    }
    return { rotulo: dataCurta(ini), valores }
  })
}
