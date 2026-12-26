export interface Tamanho {
  largura: number
  altura: number
}

export interface Retangulo extends Tamanho {
  x: number
  y: number
}

const MARGEM = 16
const DISTANCIA = 16
/** Menos que isto de destaque não mostra nada de útil. */
const DESTAQUE_MINIMO = 64
/** A partir daqui a navegação é lateral, e o balão fica melhor ao lado dela. */
const LARGURA_BARRA_LATERAL = 1024

const limitar = (valor: number, tamanho: number, total: number) =>
  Math.max(MARGEM, Math.min(valor, total - tamanho - MARGEM))

/** Canto superior esquerdo do balão: perto do alvo, sem cobri-lo e sem sair da tela. */
export function posicionarBalao(alvo: Retangulo | null, balao: Tamanho, tela: Tamanho): { x: number; y: number } {
  const centro = {
    x: limitar((tela.largura - balao.largura) / 2, balao.largura, tela.largura),
    y: limitar((tela.altura - balao.altura) / 2, balao.altura, tela.altura),
  }
  if (!alvo) return centro

  const x = limitar(alvo.x + (alvo.largura - balao.largura) / 2, balao.largura, tela.largura)
  const aoLado = alvo.x + alvo.largura + DISTANCIA
  if (tela.largura >= LARGURA_BARRA_LATERAL && aoLado + balao.largura + MARGEM <= tela.largura) {
    return { x: aoLado, y: limitar(alvo.y, balao.altura, tela.altura) }
  }
  const abaixo = alvo.y + alvo.altura + DISTANCIA
  if (abaixo + balao.altura + MARGEM <= tela.altura) return { x, y: abaixo }
  const acima = alvo.y - DISTANCIA - balao.altura
  if (acima >= MARGEM) return { x, y: acima }
  // Não cabe em lugar nenhum: encosta embaixo, e `recortarAlvo` encurta o destaque.
  return { x, y: limitar(tela.altura, balao.altura, tela.altura) }
}

/**
 * Alvo alto demais para dividir a tela com o balão (iPhone, letra grande): destaca só
 * o começo dele, para o balão não cobrir o que está explicando.
 */
export function recortarAlvo(alvo: Retangulo | null, balao: Tamanho, tela: Tamanho): Retangulo | null {
  if (!alvo) return null
  const b = posicionarBalao(alvo, balao, tela)
  const separados =
    b.x >= alvo.x + alvo.largura || b.y >= alvo.y + alvo.altura || b.y + balao.altura <= alvo.y
  if (separados) return alvo
  const altura = b.y - DISTANCIA - alvo.y
  return altura >= DESTAQUE_MINIMO ? { ...alvo, altura } : alvo
}
