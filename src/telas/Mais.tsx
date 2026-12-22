import { Link } from 'react-router'
import { IconeSeta } from '../componentes/icones'
import { Tela } from '../componentes/Tela'

const ITENS: { rotulo: string; caminho?: string; fase?: number }[] = [
  { rotulo: 'Configurações', caminho: '/mais/configuracoes' },
  { rotulo: 'Metas', fase: 2 },
  { rotulo: 'Cronograma e simulados', fase: 2 },
  { rotulo: 'Backup', fase: 2 },
  { rotulo: '2ª fase e currículo', fase: 7 },
]

export function Mais() {
  return (
    <Tela titulo="Mais">
      <ul className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
        {ITENS.map(({ rotulo, caminho, fase }) => (
          <li key={rotulo}>
            {caminho ? (
              <Link to={caminho} className="flex min-h-12 items-center justify-between px-4 text-base">
                {rotulo}
                <IconeSeta className="text-stone-400" />
              </Link>
            ) : (
              <span className="flex min-h-12 items-center justify-between px-4 text-base text-stone-500">
                {rotulo}
                <span className="text-sm">Fase {fase}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </Tela>
  )
}
