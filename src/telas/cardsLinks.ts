import type { Card, Tentativa } from '../dominio/tipos'

/** Caminho da questão que deu origem ao card, na tentativa mais recente. */
export function provaDoCard(card: Card, tentativas: readonly Tentativa[]): string | null {
  const t = tentativas.find((x) => x.provaId === card.provaId && x.status === 'corrigida')
  return t && card.questao ? `/provas/${t.provaId}/questao/${t.id}/${card.questao}` : null
}
