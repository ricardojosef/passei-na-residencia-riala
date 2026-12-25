import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { IconeErros } from '../componentes/icones'
import { Cartao, Tela } from '../componentes/Tela'
import { Campo, Escolha, SeletorTema, Selo } from '../componentes/ui'
import { BarraRotulada, iconeDaArea, Ladrilho, Tique, Vazio } from '../componentes/visual'
import { useDados } from '../dados/contexto'
import { usePrioridades } from '../dados/estudo'
import { filtrarErros, listarErros, type FiltroErros } from '../dominio/erros'
import { frequenciaDoTema } from '../dominio/prioridade'
import { dataCurta } from '../dominio/semana'
import { MOTIVOS } from '../dominio/tipos'
import { RotuloClassificacao } from './provas/comum'

const POR_VEZ = 40

export function Erros() {
  const { provas, tentativas, carregado } = useDados()
  const { perfil } = usePrioridades()
  const [filtro, setFiltro] = useState<FiltroErros>({ prova: '', area: '', tema: null, motivo: '', status: 'pendentes' })
  const [limite, setLimite] = useState(POR_VEZ)
  const todos = useMemo(() => listarErros(provas, tentativas), [provas, tentativas])
  const visiveis = filtrarErros(todos, filtro)
  const mudar = (f: Partial<FiltroErros>) => {
    setFiltro({ ...filtro, ...f })
    setLimite(POR_VEZ)
  }
  const resolvidos = todos.filter((e) => e.resolvida).length
  const comErro = provas.filter((p) => todos.some((e) => e.prova.id === p.id))

  return (
    <Tela titulo="Erros">
      {todos.length === 0 ? (
        <Cartao>
          <Vazio
            icone={IconeErros}
            acao={
              carregado && (
                <Link className="botao-secundario" to="/provas">
                  Ir para Provas
                </Link>
              )
            }
          >
            {carregado ? 'Nenhum erro ainda. Eles aparecem aqui quando você corrige uma prova.' : 'Carregando…'}
          </Vazio>
        </Cartao>
      ) : (
        <>
          <BarraRotulada rotulo="Erros resolvidos" detalhe={`${resolvidos} de ${todos.length}`} valor={(resolvidos / todos.length) * 100} />
          <Cartao tutorial="erros-filtros">
            <div className="space-y-3">
              <Escolha
                rotulo="Situação"
                opcoes={[
                  { valor: 'pendentes', rotulo: 'Pendentes' },
                  { valor: 'resolvidos', rotulo: 'Resolvidos' },
                  { valor: 'todos', rotulo: 'Todos' },
                ]}
                valor={filtro.status}
                aoMudar={(status) => mudar({ status })}
              />
              <SeletorTema opcional area={filtro.area} tema={filtro.tema} aoMudar={(area, tema) => mudar({ area, tema })} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo rotulo="Prova">
                  <select className="campo" value={filtro.prova} onChange={(e) => mudar({ prova: e.target.value })}>
                    <option value="">Todas</option>
                    {comErro.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.titulo}
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo rotulo="Motivo">
                  <select
                    className="campo"
                    value={filtro.motivo}
                    onChange={(e) => mudar({ motivo: e.target.value as FiltroErros['motivo'] })}
                  >
                    <option value="">Todos</option>
                    <option value="sem">Sem motivo marcado</option>
                    {Object.entries(MOTIVOS).map(([v, r]) => (
                      <option key={v} value={v}>
                        {r}
                      </option>
                    ))}
                  </select>
                </Campo>
              </div>
            </div>
          </Cartao>
          <p role="status" className="text-base">
            {visiveis.length} {visiveis.length === 1 ? 'questão' : 'questões'}
          </p>
          {visiveis.length > 0 && (
            <ul className="lista">
              {visiveis.slice(0, limite).map((e) => (
                <li key={`${e.tentativa.id}-${e.numero}`}>
                  <Link className="linha" to={`/provas/${e.prova.id}/questao/${e.tentativa.id}/${e.numero}`}>
                    <Ladrilho icone={iconeDaArea(e.classificacao?.area)} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {e.prova.titulo}, questão {e.numero}
                      </span>
                      <RotuloClassificacao c={e.classificacao} frequencia={frequenciaDoTema(perfil, e.classificacao?.tema)} />
                      <span className="block text-sm texto-fraco">
                        {dataCurta(e.tentativa.data)} · {e.motivo ? MOTIVOS[e.motivo] : 'sem motivo marcado'}
                        {e.chute && ' (acertou)'}
                      </span>
                    </span>
                    {e.resolvida && <Selo><Tique className="mr-1" />Resolvida</Selo>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {visiveis.length > limite && (
            <button type="button" className="botao-secundario" onClick={() => setLimite(limite + POR_VEZ)}>
              Mostrar mais
            </button>
          )}
        </>
      )}
    </Tela>
  )
}
