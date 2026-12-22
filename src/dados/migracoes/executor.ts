/**
 * Migrações versionadas do esquema de dados.
 *
 * Cada migração só acrescenta gravações a um lote; o lote é enviado de uma vez.
 * Assim a migração funciona offline (o Firestore guarda o lote e envia depois)
 * e nunca fica pela metade. Migrações precisam ser idempotentes, porque dois
 * aparelhos podem rodá-las ao mesmo tempo.
 */

export type DadosDocumento = Record<string, unknown>

export interface LoteGravacao {
  definir(caminho: string, dados: DadosDocumento, opcoes: { mesclar: true }): void
}

export interface ContextoMigracao {
  uid: string
  agora: number
}

export interface Migracao {
  versao: number
  descricao: string
  aplicar(lote: LoteGravacao, ctx: ContextoMigracao): void
}

export const caminhoMeta = (uid: string) => `users/${uid}/config/meta`

export function validarLista(lista: readonly Migracao[]): void {
  lista.forEach((m, i) => {
    if (!Number.isInteger(m.versao) || m.versao !== i + 1) {
      throw new Error(`Migrações devem ser numeradas 1, 2, 3... sem buracos (posição ${i}: versão ${m.versao}).`)
    }
  })
}

export type ResultadoMigracao =
  | { tipo: 'em-dia'; versao: number }
  | { tipo: 'migrado'; de: number; para: number; aplicadas: string[] }
  | { tipo: 'app-desatualizado'; versaoDados: number; versaoApp: number }

export function executarMigracoes(
  versaoAtual: number,
  lista: readonly Migracao[],
  lote: LoteGravacao,
  ctx: ContextoMigracao,
): ResultadoMigracao {
  validarLista(lista)
  const versaoApp = lista.length
  if (versaoAtual > versaoApp) {
    // Outro aparelho já tem um app mais novo. Não mexe em nada.
    return { tipo: 'app-desatualizado', versaoDados: versaoAtual, versaoApp }
  }
  const pendentes = lista.filter((m) => m.versao > versaoAtual)
  if (pendentes.length === 0) return { tipo: 'em-dia', versao: versaoAtual }

  for (const m of pendentes) m.aplicar(lote, ctx)
  lote.definir(caminhoMeta(ctx.uid), { versaoEsquema: versaoApp, migradoEm: ctx.agora }, { mesclar: true })
  return { tipo: 'migrado', de: versaoAtual, para: versaoApp, aplicadas: pendentes.map((m) => m.descricao) }
}
