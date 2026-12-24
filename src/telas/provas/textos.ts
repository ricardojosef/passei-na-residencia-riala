import type { Frequencia } from '../../dominio/prioridade'

export const TEXTO_FREQUENCIA: Record<Frequencia, string> = {
  frequente: 'frequente no Einstein',
  ocasional: 'ocasional no Einstein',
  raro: 'raro no Einstein',
  'sem-dados': '',
}
export const ORIGEM_CLASSIFICACAO = {
  palavras: 'por palavras-chave, confira',
  ia: 'por IA, confira',
  manual: 'conferida por você',
} as const
