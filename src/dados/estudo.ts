import { useMemo } from 'react'
import { filaDeHoje } from '../dominio/flashcards'
import { calcularPrioridades, montarPerfil } from '../dominio/prioridade'
import { useDados } from './contexto'

/** Perfil Einstein e prioridades, recalculados quando os dados mudam. */
export function usePrioridades() {
  const { provas, tentativas, registros, sessoes, cards, prefs, hoje } = useDados()
  return useMemo(() => {
    const perfil = montarPerfil(provas)
    return {
      perfil,
      prioridades: calcularPrioridades(perfil, { provas, tentativas, registros, sessoes, cards }, hoje, prefs.pesos),
    }
  }, [provas, tentativas, registros, sessoes, cards, prefs.pesos, hoje])
}

export function useFilaDeCards(agora: number) {
  const { cards, revisoesDeHoje, prefs } = useDados()
  return useMemo(
    () => filaDeHoje(cards, revisoesDeHoje, prefs.novosPorDia, new Date(agora)),
    [cards, revisoesDeHoje, prefs.novosPorDia, agora],
  )
}
