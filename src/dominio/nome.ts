/** Nome usado em toda a interface quando nenhum outro foi salvo em Configurações. */
export const NOME_PADRAO = 'Riala'

export const NOME_TAMANHO_MAXIMO = 30

export type ResultadoNome = { ok: true; nome: string } | { ok: false; erro: string }

export function validarNomeExibido(texto: string): ResultadoNome {
  const nome = texto.normalize('NFC').replace(/\s+/g, ' ').trim()
  if (nome.length === 0) return { ok: false, erro: 'Digite um nome.' }
  if ([...nome].length > NOME_TAMANHO_MAXIMO) {
    return { ok: false, erro: `Use no máximo ${NOME_TAMANHO_MAXIMO} caracteres.` }
  }
  return { ok: true, nome }
}

/** Nome salvo, ou o padrão se não houver nome válido. */
export function nomeOuPadrao(salvo: unknown): string {
  if (typeof salvo !== 'string') return NOME_PADRAO
  const r = validarNomeExibido(salvo)
  return r.ok ? r.nome : NOME_PADRAO
}
