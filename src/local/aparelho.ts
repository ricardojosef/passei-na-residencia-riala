import { useEffect, useState } from 'react'

/**
 * Preferências e informações deste aparelho. Ficam só aqui (localStorage),
 * não sincronizam: o tema escuro do iPhone no plantão não precisa mudar o iPad.
 */

export type Tema = 'sistema' | 'claro' | 'escuro'
const CHAVE_TEMA = 'riala.tema'

export function lerTema(): Tema {
  const salvo = localStorage.getItem(CHAVE_TEMA)
  return salvo === 'claro' || salvo === 'escuro' ? salvo : 'sistema'
}

const consultaEscuro = () => window.matchMedia('(prefers-color-scheme: dark)')

export function aplicarTema(tema: Tema = lerTema()): void {
  const escuro = tema === 'escuro' || (tema === 'sistema' && consultaEscuro().matches)
  document.documentElement.classList.toggle('dark', escuro)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', escuro ? '#0b1413' : '#f1f6f5')
}

export function salvarTema(tema: Tema): void {
  localStorage.setItem(CHAVE_TEMA, tema)
  aplicarTema(tema)
}

export function acompanharTemaDoSistema(): void {
  consultaEscuro().addEventListener('change', () => aplicarTema())
}

/** Aberto pelo ícone da Tela de Início (e não numa aba do Safari)? */
export function estaInstalado(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}

export type EstadoArmazenamento = 'persistente' | 'pode-ser-apagado' | 'indisponivel'

/** Pede ao navegador para não apagar os dados do app (o Safari costuma aceitar quando o app está instalado). */
export async function pedirArmazenamentoPersistente(): Promise<EstadoArmazenamento> {
  if (!navigator.storage?.persist) return 'indisponivel'
  try {
    if (await navigator.storage.persisted()) return 'persistente'
    return (await navigator.storage.persist()) ? 'persistente' : 'pode-ser-apagado'
  } catch {
    return 'indisponivel'
  }
}

export function useArmazenamentoPersistente(): EstadoArmazenamento | null {
  const [estado, setEstado] = useState<EstadoArmazenamento | null>(null)
  useEffect(() => {
    let ativo = true
    void pedirArmazenamentoPersistente().then((e) => ativo && setEstado(e))
    return () => {
      ativo = false
    }
  }, [])
  return estado
}
