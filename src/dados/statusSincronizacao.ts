export type StatusSincronizacao = 'sincronizado' | 'pendente' | 'sem-conexao'

export function calcularStatus(estado: { online: boolean; pendente: boolean }): StatusSincronizacao {
  if (estado.pendente) return 'pendente'
  if (!estado.online) return 'sem-conexao'
  return 'sincronizado'
}

export const ROTULO_STATUS: Record<StatusSincronizacao, { curto: string; longo: string }> = {
  sincronizado: { curto: 'Sincronizado', longo: 'Tudo salvo na nuvem.' },
  pendente: {
    curto: 'Pendente',
    longo: 'Alterações salvas neste aparelho. Elas vão para a nuvem quando houver conexão.',
  },
  'sem-conexao': {
    curto: 'Sem conexão',
    longo: 'Sem internet, mas nada pendente. Você pode continuar usando o app.',
  },
}
