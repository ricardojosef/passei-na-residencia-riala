/** Repetir não resolve: falta permissão, a cota do dia acabou ou o pedido está errado. */
const DEFINITIVOS = ['permission-denied', 'unauthenticated', 'resource-exhausted', 'invalid-argument', 'not-found']

const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** Um tropeço curto da conexão não deve parar um envio inteiro. */
export async function comRetentativas<T>(acao: () => Promise<T>, esperas: readonly number[] = [500, 1_500, 4_000]): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await acao()
    } catch (erro) {
      const espera = esperas[i]
      if (espera === undefined || DEFINITIVOS.includes((erro as { code?: string } | null)?.code ?? '')) throw erro
      await esperar(espera)
    }
  }
}
