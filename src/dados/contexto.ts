import { createContext, use, useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import type {
  Card,
  Estacao,
  Explicacao,
  ItemCurriculo,
  PdfInfo,
  Preferencias,
  Prova,
  Questao,
  ReferenciaProva,
  RegistroQuestoes,
  Revisao,
  Sessao,
  SimuladoPlanejado,
  Tentativa,
} from '../dominio/tipos'
import type { Gravador } from './colecoes'

export interface Dados {
  gravar: Gravador
  carregado: boolean
  hoje: string
  prefs: Preferencias
  mudarPrefs: (p: Partial<Preferencias>) => void
  provas: Prova[]
  tentativas: Tentativa[]
  registros: RegistroQuestoes[]
  /** Últimos meses, já sem as anuladas. */
  sessoes: Sessao[]
  cards: Card[]
  revisoesDeHoje: Revisao[]
  pdfs: PdfInfo[]
  estacoes: Estacao[]
  curriculo: ItemCurriculo[]
  simulados: SimuladoPlanejado[]
  referencias: ReferenciaProva[]
}

export const ContextoDados = createContext<Dados | null>(null)

export function useDados(): Dados {
  const d = use(ContextoDados)
  if (!d) throw new Error('useDados fora de ProvedorDados')
  return d
}

/** Documento pesado, lido só na tela que precisa dele. undefined = carregando; null = não existe. */
function useDocumento<T>(caminho: string | null): T | null | undefined {
  const { gravar } = useDados()
  const [estado, setEstado] = useState<{ caminho: string; valor: T | null } | null>(null)
  useEffect(() => {
    if (!caminho) return
    return onSnapshot(
      doc(gravar.db, `users/${gravar.uid}/${caminho}`),
      { includeMetadataChanges: true },
      (s) => {
        // Vazio vindo só do cache pode significar "ainda não baixei".
        if (!s.exists() && s.metadata.fromCache && navigator.onLine) return
        setEstado({ caminho, valor: s.exists() ? (s.data() as T) : null })
      },
      () => setEstado({ caminho, valor: null }),
    )
  }, [caminho, gravar])
  return estado && estado.caminho === caminho ? estado.valor : undefined
}

export const useQuestoes = (provaId: string | null) =>
  useDocumento<{ itens: Questao[] }>(provaId ? `questoes/${provaId}` : null)
export const useExplicacoes = (provaId: string | null) =>
  useDocumento<{ itens: Record<string, Explicacao> }>(provaId ? `explicacoes/${provaId}` : null)
