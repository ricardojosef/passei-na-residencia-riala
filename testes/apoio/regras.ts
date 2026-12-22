import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export const textoRegras = readFileSync(resolve(import.meta.dirname, '../../firestore.rules'), 'utf8')

/** Lê os UIDs autorizados do próprio firestore.rules, para os testes valerem com placeholders ou UIDs reais. */
export function lerContasAutorizadas(texto = textoRegras): string[] {
  const bloco = /function contasAutorizadas\(\)\s*\{\s*return\s*\[([^\]]*)\]/.exec(texto)
  if (!bloco?.[1]) throw new Error('contasAutorizadas() não encontrada em firestore.rules')
  return [...bloco[1].matchAll(/'([^']+)'/g)].map((m) => m[1] as string)
}
