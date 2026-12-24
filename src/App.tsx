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
import { Backup } from './telas/Backup'
import { Cards } from './telas/Cards'
import { Cronograma } from './telas/Cronograma'
import { Curriculo } from './telas/Curriculo'
import { Erros } from './telas/Erros'
import { Evolucao } from './telas/Evolucao'
import { Ia } from './telas/Ia'
import { Metas } from './telas/Metas'
import { Pdfs } from './telas/Pdfs'
import { Registro } from './telas/Registro'
import { Revisar } from './telas/Revisar'
import { SegundaFase, Treino } from './telas/SegundaFase'
import { Correcao } from './telas/provas/Correcao'
import { DetalheProva } from './telas/provas/Detalhe'
import { Importar } from './telas/provas/Importar'
import { Provas } from './telas/provas/Lista'
import { QuestaoErro } from './telas/provas/QuestaoErro'
import { Responder } from './telas/provas/Responder'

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
        <Route path="/provas/nova" element={<Importar />} />
        <Route path="/provas/registro" element={<Registro />} />
        <Route path="/provas/:id" element={<DetalheProva />} />
        <Route path="/provas/:id/responder/:tentativaId" element={<Responder />} />
        <Route path="/provas/:id/correcao/:tentativaId" element={<Correcao />} />
        <Route path="/provas/:id/questao/:tentativaId/:numero" element={<QuestaoErro />} />
        <Route path="/erros" element={<Erros />} />
        <Route path="/revisar" element={<Revisar />} />
        <Route path="/revisar/cards" element={<Cards />} />
        <Route path="/evolucao" element={<Evolucao />} />
        <Route path="/mais" element={<Mais />} />
        <Route path="/mais/configuracoes" element={<Configuracoes />} />
        <Route path="/mais/metas" element={<Metas />} />
        <Route path="/mais/cronograma" element={<Cronograma />} />
        <Route path="/mais/segunda-fase" element={<SegundaFase />} />
        <Route path="/mais/segunda-fase/:id" element={<Treino />} />
        <Route path="/mais/curriculo" element={<Curriculo />} />
        <Route path="/mais/ia" element={<Ia />} />
        <Route path="/mais/pdfs" element={<Pdfs />} />
        <Route path="/mais/backup" element={<Backup />} />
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
