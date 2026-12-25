import { NavLink, Outlet } from 'react-router'
import { useSessaoAtiva } from '../auth/Sessao'
import { IndicadorSincronizacao } from '../componentes/IndicadorSincronizacao'
import { CheckAnimado } from '../componentes/visual'
import { ProvedorDados } from '../dados/Dados'
import { ProvedorServicos } from '../dados/servicos'
import { ProvedorTutorial } from '../tutorial/Tutorial'
import { ITENS_NAVEGACAO } from './navegacao'

const classeItemLateral = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-12 items-center gap-3 rounded-full px-4 text-base transition-colors ${
    isActive
      ? 'bg-marca/12 font-semibold text-marca dark:bg-teal-300/15 dark:text-teal-300'
      : 'text-stone-600 dark:text-stone-400'
  }`

const classeItemInferior = ({ isActive }: { isActive: boolean }) =>
  `group flex min-h-15 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs ${
    isActive ? 'font-semibold text-marca dark:text-teal-300' : 'text-stone-500 dark:text-stone-400'
  }`

function AvisoProblema() {
  const { problema, usuario } = useSessaoAtiva()
  if (!problema) return null
  return (
    <div role="alert" className="border-b border-amber-300 bg-amber-50 px-4 py-3 text-base text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
      {problema === 'sem-permissao' ? (
        <>
          Esta conta ainda não tem acesso aos dados. Confira se o UID <code className="break-all">{usuario.uid}</code>{' '}
          está em <code>firestore.rules</code> e se as regras foram publicadas.
        </>
      ) : (
        <>Outro aparelho já usa uma versão mais nova do app. Feche e abra o app para atualizar.</>
      )}
    </div>
  )
}

/**
 * iPhone e iPad em retrato ou Split View: barra inferior.
 * iPad em paisagem (largura ≥ 1024 px): barra lateral.
 */
export function Layout() {
  return (
    <ProvedorDados>
    <ProvedorServicos>
    <ProvedorTutorial>
      <div className="min-h-dvh lg:flex">
        <aside
          className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:gap-1 lg:border-r lg:border-stone-200 lg:px-3 lg:pt-[max(1rem,env(safe-area-inset-top))] lg:pb-[max(1rem,env(safe-area-inset-bottom))] lg:pl-[max(0.75rem,env(safe-area-inset-left))] dark:lg:border-stone-800"
        >
          {/* O nome aparece no máximo uma vez por tela; aqui fica só o tema do app. */}
          <p className="flex items-center gap-2.5 px-4 pt-1 pb-5 font-(family-name:--font-titulo) text-lg font-semibold">
            <CheckAnimado />
            Residência
          </p>
          <nav aria-label="Navegação" data-tutorial="navegacao" className="flex flex-col gap-1">
            {ITENS_NAVEGACAO.map(({ caminho, rotulo, Icone }) => (
              <NavLink key={caminho} to={caminho} data-tutorial={`nav${caminho}`} className={classeItemLateral}>
                <Icone />
                {rotulo}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto px-3">
            <IndicadorSincronizacao />
          </div>
        </aside>

        <div className="min-w-0 flex-1 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
          <AvisoProblema />
          <main className="pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-[env(safe-area-inset-bottom)]">
            <Outlet />
          </main>
        </div>

        <nav
          aria-label="Navegação"
          data-tutorial="navegacao"
          className="fixed inset-x-0 bottom-0 z-40 flex border-t border-stone-200 bg-stone-50/95 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] backdrop-blur lg:hidden dark:border-stone-800 dark:bg-stone-950/95"
        >
          {ITENS_NAVEGACAO.map(({ caminho, rotulo, Icone }) => (
            <NavLink key={caminho} to={caminho} data-tutorial={`nav${caminho}`} className={classeItemInferior}>
              <span className="rounded-full px-3 py-0.5 transition-colors group-aria-[current=page]:bg-marca/12 dark:group-aria-[current=page]:bg-teal-300/15">
                <Icone />
              </span>
              <span className="max-w-full truncate">{rotulo}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </ProvedorTutorial>
    </ProvedorServicos>
    </ProvedorDados>
  )
}
