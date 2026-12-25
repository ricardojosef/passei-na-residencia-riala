import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { FilaIa } from '../../componentes/FilaIa'
import { Cartao, Tela } from '../../componentes/Tela'
import { Confirmar, Escolha, Numero, Selo, Voltar } from '../../componentes/ui'
import { Anel, BarraRotulada, Feito, iconeDaArea, MapaDaProva } from '../../componentes/visual'
import { useDados, useExplicacoes } from '../../dados/contexto'
import { usePrioridades } from '../../dados/estudo'
import { useServicos } from '../../dados/servicos'
import { corrigir, formatarNota, montarRelatorio, type Resultado } from '../../dominio/correcao'
import { frequenciaDoTema } from '../../dominio/prioridade'
import { formatarMinutos } from '../../dominio/semana'
import { AREAS, nomeArea, nomeTema } from '../../dominio/taxonomia'
import { type Prova, type Tentativa } from '../../dominio/tipos'
import { pedirExplicacoes } from '../../ia/fila'
import { RotuloClassificacao } from './comum'
import { Motivos } from './Motivos'

const SIMBOLO: Record<Resultado, string> = { certa: '✓', errada: '✗', branco: '–', anulada: 'anulada', 'sem-gabarito': '?' }

function Relatorio({ prova, tentativa }: { prova: Prova; tentativa: Tentativa }) {
  const { prefs, provas, tentativas } = useDados()
  const anterior = tentativas.find(
    (t) =>
      t.status === 'corrigida' &&
      t.id !== tentativa.id &&
      (t.data < tentativa.data || (t.data === tentativa.data && t.criadoEm < tentativa.criadoEm)),
  )
  const provaAnterior = anterior && provas.find((p) => p.id === anterior.provaId)
  const r = montarRelatorio(prova, tentativa, anterior && provaAnterior ? corrigir(provaAnterior, anterior.respostas).percentual : null)
  const { correcao: c } = r
  const einstein = prova.instituicao === 'einstein'
  const temas = Object.entries(c.porTema)
    .map(([tema, p]) => ({ tema, erros: p.total - p.acertos }))
    .filter((t) => t.erros > 0)
    .sort((a, b) => b.erros - a.erros)
  const areas = AREAS.flatMap((a) => {
    const p = c.porArea[a.id]
    return p ? [{ id: a.id, ...p }] : []
  }).sort((a, b) => b.total - b.acertos - (a.total - a.acertos))
  const tarefas = [
    ...(r.semMotivo > 0 ? [`Marcar o motivo de ${r.semMotivo} ${r.semMotivo === 1 ? 'erro' : 'erros'} abaixo.`] : []),
    ...temas
      .slice(0, 3)
      .map((t) => `Fazer 15 questões de ${nomeTema(t.tema)} (${t.erros} ${t.erros === 1 ? 'erro' : 'erros'} nesta prova).`),
  ].slice(0, 3)
  const diferenca = c.percentual !== null && r.anterior !== null ? c.percentual - r.anterior : null
  return (
    <>
      <section className="painel grid items-center gap-5 sm:grid-cols-[auto_1fr] sm:gap-8" aria-label="Resultado">
        <div className="flex items-center gap-4 sm:flex-col sm:gap-2 sm:text-center">
          <Anel
            valor={c.percentual ?? 0}
            rotulo={prova.instituicao === 'enamed' ? 'Acertos' : 'Nota'}
            tamanho={136}
            {...(einstein ? { marca: prefs.metaEinstein } : {})}
          >
            <span className="numero text-3xl font-semibold">{formatarNota(c.percentual)}</span>
          </Anel>
          <div className="text-base">
            <p className="font-semibold">
              {c.acertos} de {c.total}
            </p>
            {einstein && <p className="text-sm texto-fraco">O risco marca a meta, {formatarNota(prefs.metaEinstein)}</p>}
          </div>
        </div>
        <MapaDaProva resultados={c.resultados} legenda />
      </section>
      <Cartao titulo="Relatório">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {einstein ? (
            <Numero
              rotulo="Meta"
              valor={formatarNota(prefs.metaEinstein)}
              nota={`corte de referência ${formatarNota(prefs.corteEinstein)}`}
            />
          ) : (
            <Numero rotulo="Em branco" valor={String(c.brancos)} />
          )}
          <Numero
            rotulo="Contra a anterior"
            valor={
              diferenca === null ? '—' : `${diferenca >= 0 ? '+' : ''}${diferenca.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}`
            }
            nota={provaAnterior ? provaAnterior.titulo : 'primeira prova'}
          />
          <Numero rotulo="Não foi conteúdo" valor={String(r.naoConteudo)} nota="desatenção, interpretação ou tempo" />
        </div>
        {prova.instituicao === 'enamed' && (
          <p className="mt-3 text-base texto-fraco">
            O percentual de acertos não é a nota do ENAMED: a nota oficial usa a TRI, que considera a dificuldade de cada questão.
          </p>
        )}
        {prova.gabaritoStatus === 'preliminar' && (
          <p className="mt-3 text-base">
            <Selo tom="alerta">Gabarito preliminar</Selo> A nota pode mudar com o definitivo.
          </p>
        )}
        {(c.anuladas > 0 || c.resultados.includes('sem-gabarito')) && (
          <p className="mt-3 text-base texto-fraco">
            {c.anuladas > 0 && `${c.anuladas} anuladas (${prova.regraAnuladas === 'ponto' ? 'contam ponto' : 'fora da conta'}). `}
            {c.resultados.includes('sem-gabarito') &&
              `${c.resultados.filter((x) => x === 'sem-gabarito').length} sem gabarito, fora da conta.`}
          </p>
        )}
        {tentativa.minutos && (
          <p className="mt-3 text-base texto-fraco">
            Tempo: {formatarMinutos(tentativa.minutos)}, média de{' '}
            {(tentativa.minutos / prova.total).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} min por questão.
          </p>
        )}
        {areas.length > 0 && (
          <>
            <h3 className="mt-5 mb-3 font-semibold">Acerto por área, de onde mais se perdeu ponto</h3>
            <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {areas.map((a) => (
                <li key={a.id}>
                  <BarraRotulada
                    icone={iconeDaArea(a.id)}
                    rotulo={nomeArea(a.id)}
                    detalhe={`${Math.round(a.percentual ?? 0)}% (${a.acertos}/${a.total})`}
                    valor={a.percentual ?? 0}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
        {r.semMotivo === 0 && c.acertos < c.total && (
          <div className="mt-5">
            <Feito>Todos os erros têm motivo marcado.</Feito>
          </div>
        )}
        {tarefas.length > 0 && (
          <>
            <h3 className="mt-4 font-semibold">Para esta semana</h3>
            <ul className="list-inside list-disc text-base">
              {tarefas.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p className="mt-1 text-sm texto-fraco">Os temas errados já pesam no plano da tela Hoje.</p>
          </>
        )}
      </Cartao>
    </>
  )
}

type Filtro = 'erros' | 'sem-motivo' | 'todas'

export function Correcao() {
  const { id, tentativaId } = useParams()
  const { provas, tentativas, gravar, carregado } = useDados()
  const { temChave } = useServicos()
  const { perfil } = usePrioridades()
  const [filtro, setFiltro] = useState<Filtro>('erros')
  const prova = provas.find((p) => p.id === id)
  const t = tentativas.find((x) => x.id === tentativaId)
  const explicacoes = useExplicacoes(prova?.id ?? null)
  if (!prova || !t) {
    return (
      <Tela titulo="Correção">
        <Voltar para="/provas">Provas</Voltar>
        <p>{carregado ? 'Correção não encontrada.' : 'Carregando…'}</p>
      </Tela>
    )
  }
  const { resultados } = corrigir(prova, t.respostas)
  const errou = (n: number) => resultados[n - 1] === 'errada' || resultados[n - 1] === 'branco'
  const chute = (n: number) => resultados[n - 1] === 'certa' && t.motivos[n] === 'chutei'
  const todas = resultados.map((_, i) => i + 1)
  const visiveis = todas.filter((n) => (filtro === 'todas' ? true : filtro === 'erros' ? errou(n) || chute(n) : errou(n) && !t.motivos[n]))
  const semExplicacao = todas.filter((n) => (errou(n) || chute(n)) && !explicacoes?.itens[n])
  return (
    <Tela titulo={prova.titulo}>
      <Voltar para={`/provas/${prova.id}`}>Prova</Voltar>
      <Relatorio prova={prova} tentativa={t} />
      <FilaIa provaId={prova.id} />
      {temChave && prova.temTexto && semExplicacao.length > 0 && explicacoes !== undefined && (
        <button type="button" className="botao-secundario" onClick={() => void pedirExplicacoes(gravar.uid, prova.id, t.id, semExplicacao)}>
          Explicar {semExplicacao.length} {semExplicacao.length === 1 ? 'questão' : 'questões'} com a IA
        </button>
      )}
      <Cartao titulo="Questões">
        <Escolha
          rotulo="Mostrar"
          opcoes={[
            { valor: 'erros', rotulo: 'Erros e chutes' },
            { valor: 'sem-motivo', rotulo: 'Sem motivo' },
            { valor: 'todas', rotulo: 'Todas' },
          ]}
          valor={filtro}
          aoMudar={setFiltro}
        />
        {visiveis.length === 0 && <p className="mt-3 text-base texto-fraco">Nenhuma questão aqui.</p>}
        <ul className="mt-3 divide-y divide-stone-200 dark:divide-stone-800">
          {visiveis.map((n) => {
            const r = resultados[n - 1] ?? 'sem-gabarito'
            const c = prova.classificacao[n - 1]
            return (
              <li key={n} className="space-y-2 py-3">
                <Link to={`/provas/${prova.id}/questao/${t.id}/${n}`} className="flex min-h-11 items-center justify-between gap-3">
                  <span>
                    <strong className="underline underline-offset-4">Questão {n}</strong>{' '}
                    <span className="text-base">
                      {SIMBOLO[r]} {t.respostas[n - 1] || 'em branco'}
                      {r === 'errada' || r === 'branco' ? ` → ${prova.gabarito[n - 1]}` : ''}
                    </span>
                    <br />
                    <RotuloClassificacao c={c} frequencia={frequenciaDoTema(perfil, c?.tema)} />
                  </span>
                  {explicacoes?.itens[n] && <Selo>Explicada</Selo>}
                </Link>
                {(errou(n) || r === 'certa') && (
                  <Motivos
                    acertou={r === 'certa'}
                    valor={t.motivos[n]}
                    aoMudar={(m) => gravar.mudar('tentativas', t.id, { motivos: { [n]: m } as Tentativa['motivos'] })}
                  />
                )}
              </li>
            )
          })}
        </ul>
      </Cartao>
      <Confirmar
        rotulo="Reabrir para mudar respostas"
        classe="botao-texto -ml-2"
        perigo={false}
        pergunta="Reabrir a grade? A nota sai até você corrigir de novo. Os motivos continuam."
        confirmar="Reabrir"
        aoConfirmar={() => gravar.mudar('tentativas', t.id, { status: 'aberta', modo: t.modo === 'simulado' ? 'grade' : t.modo })}
      />
    </Tela>
  )
}
