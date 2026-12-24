export const TAMANHO_PARTE = 900 * 1024
export const LIMITE_ARQUIVO = 25 * 1024 * 1024
export const LIMITE_NUVEM = 700 * 1024 * 1024

export const contarPartes = (tamanho: number) => Math.max(1, Math.ceil(tamanho / TAMANHO_PARTE))

export function cortarParte(bytes: Uint8Array, n: number): Uint8Array {
  return bytes.slice(n * TAMANHO_PARTE, (n + 1) * TAMANHO_PARTE)
}

export function juntarPartes(partes: readonly Uint8Array[]): Uint8Array {
  const saida = new Uint8Array(partes.reduce((s, p) => s + p.length, 0))
  let pos = 0
  for (const p of partes) {
    saida.set(p, pos)
    pos += p.length
  }
  return saida
}

export async function sha256(bytes: Uint8Array): Promise<string> {
  const resumo = await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>)
  return [...new Uint8Array(resumo)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function podeEnviar(tamanho: number, usado: number): 'ok' | 'aviso' | 'grande' | 'cheio' {
  if (tamanho > LIMITE_ARQUIVO) return 'grande'
  if (usado + tamanho > LIMITE_NUVEM) return 'cheio'
  return usado + tamanho > LIMITE_NUVEM * 0.8 ? 'aviso' : 'ok'
}

export const formatarTamanho = (b: number) =>
  b < 1024 * 1024
    ? `${Math.max(1, Math.round(b / 1024))} KB`
    : `${(b / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
