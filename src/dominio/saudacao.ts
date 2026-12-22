import { partesEmSaoPaulo } from './tempo'

export type Saudacao = 'Bom dia' | 'Boa tarde' | 'Boa noite'

/** Bom dia das 5 h às 11h59; boa tarde das 12 h às 17h59; boa noite no resto, no horário de São Paulo. */
export function saudacaoPorHorario(instante: Date): Saudacao {
  const { hora } = partesEmSaoPaulo(instante)
  if (hora >= 5 && hora < 12) return 'Bom dia'
  if (hora >= 12 && hora < 18) return 'Boa tarde'
  return 'Boa noite'
}
