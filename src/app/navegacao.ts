import type { ComponentType, SVGProps } from 'react'
import { IconeErros, IconeEvolucao, IconeHoje, IconeMais, IconeProvas, IconeRevisar } from '../componentes/icones'

export interface ItemNavegacao {
  caminho: string
  rotulo: string
  Icone: ComponentType<SVGProps<SVGSVGElement>>
}

export const ITENS_NAVEGACAO: readonly ItemNavegacao[] = [
  { caminho: '/hoje', rotulo: 'Hoje', Icone: IconeHoje },
  { caminho: '/provas', rotulo: 'Provas', Icone: IconeProvas },
  { caminho: '/erros', rotulo: 'Erros', Icone: IconeErros },
  { caminho: '/revisar', rotulo: 'Revisar', Icone: IconeRevisar },
  { caminho: '/evolucao', rotulo: 'Evolução', Icone: IconeEvolucao },
  { caminho: '/mais', rotulo: 'Mais', Icone: IconeMais },
]
