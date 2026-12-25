import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { BarrasEmpilhadas, LinhaNotas, type Serie } from '../componentes/graficos'
import { Cartao, Tela } from '../componentes/Tela'
import { Escolha, Selo } from '../componentes/ui'
import { IconeEvolucao } from '../componentes/icones'
import { BarraRotulada, iconeDaArea, Ladrilho, Vazio } from '../componentes/visual'
import { useDados } from '../dados/contexto'
import { usePrioridades } from '../dados/estudo'
import { GRUPOS_MOTIVO, horasPorSemana, motivosPorMes, notasPorProva } from '../dominio/evolucao'
import { acertoPorArea } from '../dominio/jornada'
import { desempenhoPorTema, frequenciaDoTema, MINIMO_PROVAS, rotuloTema } from '../dominio/prioridade'
import { CORTES_REFERENCIA } from '../dominio/referencias'
import { AREAS, nomeArea, TIPOS_QUESTAO, type TipoQuestao } from '../dominio/taxonomia'
import { CATEGORIAS, INSTITUICOES, type Instituicao } from '../dominio/tipos'

const SERIES_HORAS: Serie[] = Object.entries(CATEGORIAS).map(([id, nome], i) => ({ id, nome, cor: (i + 1) as Serie['cor'] }))
const SERIES_MOTIVO: Serie[] = Object.entries(GRUPOS_MOTIVO).map(([id, g], i) => ({ id, nome: g.nome, cor: (i + 1) as Serie['cor'] }))
const horas = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`
const inteiro = (n: number) => String(Math.round(n))
const pct = (parte: number, total: number) => `${Math.round((parte / total) * 100)}%`

function Notas() {
  const { provas, tentativas, prefs } = useDados()
  const [escolhida, setEscolhida] = useState<Instituicao | null>(null)
  const comNota = (Object.keys(INSTITUICOES) as Instituicao[]).filter((i) => notasPorProva(provas, tentativas, i).length)
  const inst = escolhida && comNota.includes(escolhida) ? escolhida : comNota[0]
  if (!inst) {
    return (
      <Cartao titulo="Nota por prova" tutorial="evolucao-notas">
        <Vazio
          icone={IconeEvolucao}
          acao={
            <Link className="botao-secundario" to="/provas">
              Escolher uma prova
            </Link>
          }
        >
          A linha começa quando você corrigir a primeira prova.
        </Vazio>
      </Cartao>
    )
  }
  return (
    <Cartao titulo="Nota por prova" tutorial="evolucao-notas">
      <div className="space-y-3">
        {comNota.length > 1 && (
          <Escolha rotulo="Instituição" opcoes={comNota.map((i) => ({ valor: i, rotulo: INSTITUICOES[i] }))} valor={inst} aoMudar={setEscolhida} />
        )}
        <LinhaNotas
          key={inst}
          titulo={inst === 'enamed' ? 'Acertos no ENAMED (não é a nota TRI)' : `Nota: ${INSTITUICOES[inst]}`}
          pontos={notasPorProva(provas, tentativas, inst)}
          referencias={
            inst === 'einstein'
              ? [
                  { nome: 'Meta', valor: prefs.metaEinstein },
                  { nome: 'Corte', valor: prefs.corteEinstein },
                ]
              : []
          }
        />
        {inst === 'einstein' && <p className="text-sm texto-fraco">{CORTES_REFERENCIA}</p>}
      </div>
    </Cartao>
  )
}

function Areas() {
  const { provas, tentativas, registros, prefs } = useDados()
  const areas = acertoPorArea(provas, tentativas, registros)
  if (!areas.length) return null
  return (
    <Cartao titulo="Acerto por área">
      <p className="mb-4 text-base texto-fraco">
        Todas as provas corrigidas e as questões registradas. O risco marca a meta de {prefs.metaEinstein}%.
      </p>
      <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {areas.map((a) => (
          <li key={a.area}>
            <BarraRotulada
              icone={iconeDaArea(a.area)}
              rotulo={nomeArea(a.area)}
              detalhe={`${Math.round(a.percentual)}% em ${a.total}`}
              valor={a.percentual}
              marca={prefs.metaEinstein}
            />
          </li>
        ))}
      </ul>
    </Cartao>
  )
}

function Prioridades() {
  const { perfil, prioridades } = usePrioridades()
  const [todas, setTodas] = useState(false)
  return (
    <Cartao titulo="O que estudar primeiro">
      {perfil.amostraPequena && (
        <p className="mb-2 text-base">
          <Selo tom="alerta">Amostra pequena</Selo> {perfil.provas} de {MINIMO_PROVAS} provas do Einstein. Por enquanto vale a distribuição por
          grande área.
        </p>
      )}
      {prioridades.length === 0 ? (
        <p className="text-base texto-fraco">Importe provas do Einstein ou corrija uma prova para montar a lista.</p>
      ) : (
        <>
          <ol className="space-y-3">
            {prioridades.slice(0, todas ? 30 : 8).map((p, i) => (
              <li key={p.tema} className="flex items-start gap-3 text-base">
                <Ladrilho icone={iconeDaArea(p.area)} />
                <span className="min-w-0 pt-1.5">
                  <strong>{i + 1}.</strong> {p.motivo}
                </span>
              </li>
            ))}
          </ol>
          {prioridades.length > 8 && (
            <button type="button" className="botao-texto mt-1 -ml-2" onClick={() => setTodas(!todas)}>
              {todas ? 'Mostrar menos' : 'Mostrar mais'}
            </button>
          )}
          <p className="mt-2 text-sm texto-fraco">
            Frequência no Einstein × taxa de erro × tempo sem revisar. Ajuste os pesos em{' '}
            <Link className="underline" to="/mais/configuracoes">
              Configurações
            </Link>
            .
          </p>
        </>
      )}
    </Cartao>
  )
}

const QUADROS = [
  { id: 'atacar', titulo: 'Cai no Einstein e você erra', cai: true, erra: true },
  { id: 'manter', titulo: 'Cai no Einstein e você acerta', cai: true, erra: false },
  { id: 'depois', titulo: 'Não caiu nas provas importadas e você erra', cai: false, erra: true },
  { id: 'ok', titulo: 'Não caiu nas provas importadas e você acerta', cai: false, erra: false },
] as const

function Matriz() {
  const { provas, tentativas, registros, sessoes, cards, hoje, prefs } = useDados()
  const { perfil } = usePrioridades()
  const temas = useMemo(
    () =>
      Object.entries(desempenhoPorTema({ provas, tentativas, registros, sessoes, cards }, hoje, prefs.pesos))
        .filter(([, d]) => d.questoes > 0)
        .map(([tema, d]) => ({
          tema,
          questoes: d.questoes,
          acerto: (d.questoes - d.erros) / d.questoes,
          caiu: perfil.porTema[tema]?.questoes ?? 0,
          frequencia: frequenciaDoTema(perfil, tema),
        }))
        .sort((a, b) => b.caiu - a.caiu || a.acerto - b.acerto),
    [provas, tentativas, registros, sessoes, cards, hoje, prefs.pesos, perfil],
  )
  if (!perfil.provas || !temas.length) return null
  const meta = prefs.metaEinstein / 100
  return (
    <Cartao titulo="Temas: o que cai × o que você acerta">
      <p className="mb-3 text-base texto-fraco">
        Acerto comparado com a meta de {prefs.metaEinstein}%. Frequência contada em {perfil.provas}{' '}
        {perfil.provas === 1 ? 'prova' : 'provas'} do Einstein.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {QUADROS.map((q) => {
          const itens = temas.filter((t) => t.caiu > 0 === q.cai && t.acerto < meta === q.erra)
          return (
            <section key={q.id} className={`rounded-2xl border p-3 ${q.id === 'atacar' ? 'border-2 border-marca dark:border-teal-300' : 'border-stone-200 dark:border-stone-800'}`}>
              <h3 className="mb-2 text-base font-semibold">
                {q.titulo} ({itens.length})
              </h3>
              <ul className="space-y-1 text-sm">
                {itens.slice(0, 8).map((t) => (
                  <li key={t.tema}>
                    {rotuloTema(t.tema)}
                    <span className="block texto-fraco">
                      acerto {pct(t.acerto, 1)} em {t.questoes} {t.questoes === 1 ? 'questão' : 'questões'}
                      {t.caiu > 0 && ` · caiu ${t.caiu}×`}
                    </span>
                  </li>
                ))}
                {itens.length === 0 && <li className="texto-fraco">Nenhum tema.</li>}
                {itens.length > 8 && <li className="texto-fraco">e mais {itens.length - 8}</li>}
              </ul>
            </section>
          )
        })}
      </div>
    </Cartao>
  )
}

function Perfil() {
  const { perfil } = usePrioridades()
  if (!perfil.provas) {
    return (
      <Cartao titulo="Perfil Einstein">
        <p className="text-base texto-fraco">
          Importe provas antigas do Einstein, mesmo sem resolver, para ver o que mais cai. Os números saem só das provas importadas.
        </p>
      </Cartao>
    )
  }
  const temas = Object.entries(perfil.porTema)
    .sort(([, a], [, b]) => b.questoes - a.questoes)
    .slice(0, 12)
  return (
    <Cartao titulo="Perfil Einstein">
      <p className="mb-3 text-base">
        Amostra: {perfil.provas} {perfil.provas === 1 ? 'prova' : 'provas'}, {perfil.questoes} questões classificadas.{' '}
        {perfil.amostraPequena && <Selo tom="alerta">Amostra pequena</Selo>}
      </p>
      <div className="grid gap-4 text-base sm:grid-cols-2">
        <div>
          <h3 className="mb-1 font-semibold">Por área</h3>
          <ul>
            {AREAS.map((a) => ({ a, n: perfil.porArea[a.id] ?? 0 }))
              .sort((x, y) => y.n - x.n)
              .map(({ a, n }) => (
                <li key={a.id} className="py-1.5">
                  <BarraRotulada icone={iconeDaArea(a.id)} rotulo={nomeArea(a.id)} detalhe={`${n} (${pct(n, perfil.questoes)})`} valor={(n / perfil.questoes) * 100} />
                </li>
              ))}
          </ul>
          <h3 className="mt-3 mb-1 font-semibold">Por tipo de pergunta</h3>
          <ul>
            {(Object.keys(TIPOS_QUESTAO) as TipoQuestao[]).map((t) => (
              <li key={t} className="flex justify-between gap-2">
                <span>{TIPOS_QUESTAO[t]}</span>
                <span className="tabular-nums">{pct(perfil.porTipo[t] ?? 0, perfil.questoes)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-1 font-semibold">Temas mais cobrados</h3>
          <ol>
            {temas.map(([t, n]) => (
              <li key={t} className="flex justify-between gap-2">
                <span className="min-w-0">{rotuloTema(t)}</span>
                <span className="shrink-0 tabular-nums">
                  {n.questoes} em {n.provas} {n.provas === 1 ? 'prova' : 'provas'}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className="mt-3 text-sm texto-fraco">
        {perfil.tamanhoMedio > 0 && `Enunciado médio: ${Math.round(perfil.tamanhoMedio)} caracteres. `}
        Questões classificadas por palavras-chave podem estar no tema errado: confira na tela da prova ou use a IA.
      </p>
    </Cartao>
  )
}

export function Evolucao() {
  const { provas, tentativas, sessoes, hoje, prefs } = useDados()
  const motivos = motivosPorMes(provas, tentativas)
  const comMotivo = motivos.reduce((s, m) => s + Object.values(m.valores).reduce((a, b) => a + b, 0), 0)
  return (
    <Tela titulo="Evolução">
      <Notas />
      <Areas />
      <Prioridades />
      <Matriz />
      <Cartao titulo="Por que você erra">
        {motivos.length ? (
          <BarrasEmpilhadas
            titulo={`Erros por motivo e mês (${comMotivo} ${comMotivo === 1 ? 'questão' : 'questões'})`}
            series={SERIES_MOTIVO}
            grupos={motivos}
            formatar={inteiro}
          />
        ) : (
          <p className="text-base texto-fraco">Marque o motivo de cada erro na correção para ver o padrão aqui.</p>
        )}
      </Cartao>
      <Cartao titulo="Horas de estudo">
        <BarrasEmpilhadas
          titulo="Horas por semana e categoria"
          series={SERIES_HORAS}
          grupos={horasPorSemana(sessoes, hoje)}
          referencias={[{ nome: 'Meta', valor: prefs.metaSemanalMin / 60 }]}
          formatar={horas}
        />
      </Cartao>
      <Perfil />
    </Tela>
  )
}
