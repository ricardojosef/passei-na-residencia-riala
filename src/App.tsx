import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { ProvedorSessao, useSessao } from './auth/Sessao'
import { Layout } from './app/Layout'
import { AvisoNovaVersao } from './componentes/AvisoNovaVersao'
import { firebaseConfigurado } from './firebase/inicializacao'
import { NOME_PADRAO } from './dominio/nome'
import { Configuracoes } from './telas/Configuracoes'
import { Entrada } from './telas/Entrada'
import { Hoje } from './telas/Hoje'
import { Mais } from './telas/Mais'
import { Erros, Evolucao, Provas, Revisar } from './telas/Secoes'

function Centro({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">{children}</main>
  )
}

function ConfiguracaoPendente() {
  return (
    <Centro>
      <h1 className="text-3xl font-semibold">{NOME_PADRAO}</h1>
      <p className="max-w-sm text-base text-stone-600 dark:text-stone-400">
        Configuração pendente. Preencha <code>src/firebase/config.ts</code> (veja docs/CONFIGURACAO.md).
      </p>
    </Centro>
  )
}

function Rotas() {
  const sessao = useSessao()
  if (sessao.tipo === 'carregando') {
    return (
      <Centro>
        <p className="text-base text-stone-500" role="status">
          Abrindo…
        </p>
      </Centro>
    )
  }
  if (sessao.tipo === 'fora') return <Entrada entrar={sessao.entrar} />
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/hoje" element={<Hoje />} />
        <Route path="/provas" element={<Provas />} />
        <Route path="/erros" element={<Erros />} />
        <Route path="/revisar" element={<Revisar />} />
        <Route path="/evolucao" element={<Evolucao />} />
        <Route path="/mais" element={<Mais />} />
        <Route path="/mais/configuracoes" element={<Configuracoes />} />
        <Route path="*" element={<Navigate to="/hoje" replace />} />
      </Route>
    </Routes>
  )
}

export function App() {
  return (
    <>
      {firebaseConfigurado ? (
        <ProvedorSessao>
          <HashRouter>
            <Rotas />
          </HashRouter>
        </ProvedorSessao>
      ) : (
        <ConfiguracaoPendente />
      )}
      <AvisoNovaVersao />
    </>
  )
}
