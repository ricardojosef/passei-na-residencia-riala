/**
 * O Firestore devolve cada gravação alguns milissegundos depois. Sem isto, dois toques seguidos
 * partiriam do mesmo estado antigo e o segundo apagaria o primeiro. Aqui, cada gravação é aplicada
 * na hora por cima do que veio do banco, até o banco mostrar o mesmo valor.
 */
export interface Gravacao {
  /** "colecao/id" */
  caminho: string
  /** null = apagado. */
  dados: Record<string, unknown> | null
  mesclar: boolean
  em: number
}
type Doc = Record<string, unknown>

/**
 * Contado de quando a nuvem aceita ou recusa a gravação: depois disso vale o que o banco disser.
 * Não conta do toque: com conexão ruim o banco demora, e o que a pessoa fez sumiria da tela.
 */
export const VALIDADE_MS = 3_000

const ehMapa = (v: unknown): v is Doc => !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype

/** Mesma regra do setDoc com merge: mapas se juntam, listas e valores são trocados. */
export function mesclar(alvo: Doc, mudanca: Doc): Doc {
  const saida = { ...alvo }
  for (const [k, v] of Object.entries(mudanca)) {
    if (v === undefined) continue
    const antes = saida[k]
    saida[k] = ehMapa(v) && ehMapa(antes) ? mesclar(antes, v) : v
  }
  return saida
}

function iguais(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => iguais(x, b[i]))
  if (ehMapa(a) && ehMapa(b)) {
    const chaves = [...new Set([...Object.keys(a), ...Object.keys(b)])]
    return chaves.every((k) => iguais(a[k], b[k]))
  }
  return false
}

function aplicar(doc: Doc | undefined, g: Gravacao): Doc | undefined {
  if (!g.dados) return undefined
  if (!g.mesclar) return g.dados
  // Mudança parcial num documento que não existe aqui: espera o banco.
  return doc ? mesclar(doc, g.dados) : undefined
}

export const aplicarTodas = (caminho: string, doc: Doc | undefined, gravacoes: readonly Gravacao[]): Doc | undefined =>
  gravacoes.filter((g) => g.caminho === caminho).reduce(aplicar, doc)

/** Tira o que o banco já confirmou. `doc` devolve o documento como veio do banco. */
export function semConfirmadas(
  gravacoes: readonly Gravacao[],
  observado: (caminho: string) => boolean,
  doc: (caminho: string) => Doc | undefined,
): Gravacao[] {
  const confirmada = new Map<string, number>()
  gravacoes.forEach((g, i) => {
    if (!observado(g.caminho) || confirmada.has(g.caminho)) return
    const atual = doc(g.caminho)
    if (iguais(aplicar(atual, g), atual)) confirmada.set(g.caminho, i)
  })
  // Confirmar uma confirma também as anteriores do mesmo documento.
  return gravacoes.filter((g, i) => i > (confirmada.get(g.caminho) ?? -1))
}
