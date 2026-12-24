import { inicioDaSemana } from './tempo'
import type { Estacao } from './tipos'

/** Lembrete mensal, só quando já existe algo a perder. */
export const precisaDeBackup = (ultimo: number | null, registros: number, agora: number): boolean =>
  registros > 0 && (ultimo === null || agora - ultimo > 30 * 86_400_000)

/** De abril de 2027 em diante, ano da prova: uma estação prática por semana. */
export const precisaDeEstacao = (hoje: string, estacoes: readonly Pick<Estacao, 'treinos'>[]): boolean =>
  hoje >= '2027-04-01' && !estacoes.some((e) => e.treinos.some((t) => t.data >= inicioDaSemana(hoje)))
