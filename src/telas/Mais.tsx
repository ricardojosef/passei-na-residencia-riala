import { Link } from 'react-router'
import {
  IconeAjuda,
  IconeAjustes,
  IconeAlvo,
  IconeBrilho,
  IconeCalendario,
  IconeCurriculo,
  IconeEstetoscopio,
  IconeGuardar,
  IconePasta,
  IconeSeta,
} from '../componentes/icones'
import { Tela } from '../componentes/Tela'
import { Ladrilho } from '../componentes/visual'
import { useAbrirTutorial } from '../tutorial/contexto'

const GRUPOS = [
  {
    titulo: 'Planejar',
    itens: [
      { rotulo: 'Metas e tempo', nota: 'Horas, plantões e lançamentos', caminho: '/mais/metas', Icone: IconeAlvo },
      { rotulo: 'Cronograma', nota: 'Simulados e datas das provas', caminho: '/mais/cronograma', Icone: IconeCalendario },
    ],
  },
  {
    titulo: 'Além da objetiva',
    itens: [
      { rotulo: '2ª fase', nota: 'Estações práticas com relógio e checklist', caminho: '/mais/segunda-fase', Icone: IconeEstetoscopio },
      { rotulo: 'Currículo', nota: 'Itens, prazos e comprovantes', caminho: '/mais/curriculo', Icone: IconeCurriculo },
    ],
  },
  {
    titulo: 'App',
    itens: [
      { rotulo: 'Inteligência artificial', nota: 'Chave do Gemini e fila de pedidos', caminho: '/mais/ia', Icone: IconeBrilho },
      { rotulo: 'PDFs e espaço', nota: 'O que está na nuvem e no aparelho', caminho: '/mais/pdfs', Icone: IconePasta },
      { rotulo: 'Backup', nota: 'Exportar e importar seus dados', caminho: '/mais/backup', Icone: IconeGuardar },
      { rotulo: 'Configurações', nota: 'Nome, tema, cards e conta', caminho: '/mais/configuracoes', Icone: IconeAjustes },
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
            {g.itens.map(({ rotulo, nota, caminho, Icone }) => (
              <li key={caminho}>
                <Link to={caminho} className="linha">
                  <Ladrilho icone={Icone} />
                  <span className="flex-1">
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
                  <Ladrilho icone={IconeAjuda} />
                  <span className="flex-1 text-left">Tutorial</span>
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
