/** Todos os dados ficam em users/{uid}/... (as regras só liberam esse caminho). */
export const caminhos = {
  conta: (uid: string) => `users/${uid}`,
  perfil: (uid: string) => `users/${uid}/config/perfil`,
  meta: (uid: string) => `users/${uid}/config/meta`,
} as const
