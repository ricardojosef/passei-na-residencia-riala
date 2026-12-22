import type { Migracao } from './executor'

/**
 * Lista oficial de migrações. Só acrescente no fim; nunca edite uma migração já publicada.
 */
export const MIGRACOES: readonly Migracao[] = [
  {
    versao: 1,
    descricao: 'Cria o documento da conta.',
    aplicar(lote, { uid, agora }) {
      // Sem nome exibido: o app usa o padrão até a pessoa escolher outro.
      lote.definir(`users/${uid}`, { criadoEm: agora }, { mesclar: true })
    },
  },
]
