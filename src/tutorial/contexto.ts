import { createContext, use } from 'react'

export const ContextoTutorial = createContext<(() => void) | null>(null)

/** Devolve a função que abre o tutorial do começo. */
export function useAbrirTutorial(): () => void {
  const abrir = use(ContextoTutorial)
  if (!abrir) throw new Error('useAbrirTutorial fora de ProvedorTutorial')
  return abrir
}
