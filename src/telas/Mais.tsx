import { Link } from 'react-router'
import { IconeSeta } from '../componentes/icones'
import { Tela } from '../componentes/Tela'
import { useAbrirTutorial } from '../tutorial/contexto'

const GRUPOS = [
  {
    titulo: 'Planejar',
    itens: [
      { rotulo: 'Metas e tempo', nota: 'Horas, plantões e lançamentos', caminho: '/mais/metas' },
      { rotulo: 'Cronograma', nota: 'Simulados e datas das provas', caminho: '/mais/cronograma' },
    ],
  },
  {
    titulo: 'Além da objetiva',
    itens: [
      { rotulo: '2ª fase', nota: 'Estações práticas com relógio e checklist', caminho: '/mais/segunda-fase' },
      { rotulo: 'Currículo', nota: 'Itens, prazos e comprovantes', caminho: '/mais/curriculo' },
    ],
  },
  {
    titulo: 'App',
    itens: [
      { rotulo: 'Inteligência artificial', nota: 'Chave do Gemini e fila de pedidos', caminho: '/mais/ia' },
      { rotulo: 'PDFs e espaço', nota: 'O que está na nuvem e no aparelho', caminho: '/mais/pdfs' },
      { rotulo: 'Backup', nota: 'Exportar e importar seus dados', caminho: '/mais/backup' },
      { rotulo: 'Configurações', nota: 'Nome, tema, cards e conta', caminho: '/mais/configuracoes' },
    ],
  },
]

export function Mais() {
  const abrirTutorial = useAbrirTutorial()
  return (
    <Tela titulo="Mais">
      {GRUPOS.map((g) => (
        <section key={g.titulo}>
          <h2 className="mb-2 px-1 text-base font-semibold">{g.titulo}</h2>
          <ul className="lista">
            {g.itens.map(({ rotulo, nota, caminho }) => (
              <li key={caminho}>
                <Link to={caminho} className="linha">
                  <span>
                    {rotulo}
                    <span className="block text-sm texto-fraco">{nota}</span>
                  </span>
                  <IconeSeta className="text-stone-400" />
                </Link>
              </li>
            ))}
            {g.titulo === 'App' && (
              <li>
                <button type="button" data-tutorial="mais-tutorial" className="linha w-full scroll-mt-20" onClick={abrirTutorial}>
                  Tutorial
                  <IconeSeta className="text-stone-400" />
                </button>
              </li>
            )}
          </ul>
        </section>
      ))}
    </Tela>
  )
}
