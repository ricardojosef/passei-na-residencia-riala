import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useSessaoAtiva } from '../auth/Sessao'
import { Cronometro } from '../componentes/Cronometro'
import { Cartao, Tela } from '../componentes/Tela'
import { Selo } from '../componentes/ui'
import { Anel, BarraRotulada, Feito, Ladrilho, LadrilhoCategoria, Semana } from '../componentes/visual'
import { IconeAlvo, IconeCalendario, IconeErros, IconeEstetoscopio, IconeGuardar, IconeLua, IconeProvas } from '../componentes/icones'
import { useDados } from '../dados/contexto'
import { useFilaDeCards, usePrioridades } from '../dados/estudo'
import { diasDaSemana, montarJornada, type DiaDaSemana } from '../dominio/jornada'
import { montarPlano, type Bloco } from '../dominio/plano'
import { saudacaoPorHorario } from '../dominio/saudacao'
import { dataBr, formatarMinutos, metaDoDia, type MetaDoDia } from '../dominio/semana'
import { precisaDeBackup, precisaDeEstacao } from '../dominio/lembretes'
import { diasEntre } from '../dominio/tempo'
import { CATEGORIAS, INSTITUICOES } from '../dominio/tipos'
import { estaInstalado } from '../local/aparelho'
import { cronometro, useAgora, useCronometro } from '../local/cronometro'

const BLOCO_PADRAO = 120

function Plano({ blocos, minutos }: { blocos: Bloco[]; minutos: number }) {
  const navegar = useNavigate()
  const rodando = useCronometro() !== null
  if (!blocos.length) return <p className="text-base texto-fraco">Nada planejado para agora.</p>
  return (
    <ol className="space-y-3">
      {blocos.map((b, i) => (
        <li
          key={b.id}
          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-stone-200 pt-3 first:border-0 first:pt-0 dark:border-stone-800"
        >
          <div className="flex min-w-0 flex-1 basis-60 gap-3">
            <LadrilhoCategoria categoria={b.categoria} />
            <div className="min-w-0">
              <p className="text-base font-semibold">{b.titulo}</p>
              <p className="text-sm texto-fraco">
                {formatarMinutos(b.minutos)} · {CATEGORIAS[b.categoria]} · {b.porque}
              </p>
            </div>
          </div>
          <button
            type="button"
            className={i === 0 && !rodando ? 'botao-primario' : 'botao-secundario'}
            disabled={rodando && !b.caminho}
            onClick={() => {
              if (!rodando) {
                cronometro.iniciar({
                  categoria: b.categoria,
                  ...(b.area ? { area: b.area } : {}),
                  ...(b.tema ? { tema: b.tema } : {}),
                })
              }
              if (b.caminho) void navegar(b.caminho)
            }}
          >
            {rodando ? (b.caminho ? 'Abrir' : 'Em andamento') : 'Começar'}
          </button>
        </li>
      ))}
      <li className="text-sm texto-fraco">Total: {formatarMinutos(minutos)}</li>
    </ol>
  )
}

/** O dia e a semana num olhar. */
function Painel({
  meta,
  dias,
  metaSemanal,
  limite,
  carregado,
}: {
  meta: MetaDoDia
  dias: readonly DiaDaSemana[]
  metaSemanal: number
  limite: number
  carregado: boolean
}) {
  const cumprida = !meta.plantaoHoje && meta.feitoHoje > 0 && meta.feitoHoje >= meta.hoje
  const pct = meta.hoje > 0 ? Math.min(100, (meta.feitoHoje / meta.hoje) * 100) : cumprida ? 100 : 0
  return (
    <section className="painel grid items-center gap-5 sm:grid-cols-[auto_1fr] sm:gap-8" aria-label="Seu progresso">
      <div className="flex items-center gap-4 sm:flex-col sm:gap-2 sm:text-center">
        <Anel valor={pct} rotulo="Meta de hoje" tamanho={112}>
          {meta.plantaoHoje ? (
            <IconeLua width={34} height={34} />
          ) : cumprida ? (
            <svg viewBox="0 0 24 24" width={46} height={46} aria-hidden="true">
              <path
                d="M5 12.5l4.5 4.5L19 7.5"
                pathLength={1}
                className="risco risco-depois"
                fill="none"
                stroke="var(--acento)"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <span className="numero text-2xl font-semibold">{carregado ? `${Math.round(pct)}%` : '…'}</span>
          )}
        </Anel>
        <p className="text-base">
          {!carregado
            ? 'Carregando…'
            : meta.plantaoHoje
              ? 'Hoje é plantão. Bom trabalho por lá.'
              : cumprida
                ? `Meta de hoje cumprida: ${formatarMinutos(meta.feitoHoje)}`
                : `Hoje: ${formatarMinutos(meta.feitoHoje)} de ${formatarMinutos(meta.hoje)}`}
        </p>
      </div>
      <div data-tutorial="hoje-semana" className="scroll-mt-20 space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">Semana</h2>
          <p className="text-base">
            <strong>{carregado ? formatarMinutos(meta.feitoSemana) : '…'}</strong> de {formatarMinutos(metaSemanal)}
          </p>
        </div>
        <Semana dias={dias} />
        {carregado && meta.naoCabe > 0 && (
          <p className="text-sm texto-fraco">
            {formatarMinutos(meta.naoCabe)} não cabem até domingo no limite de {formatarMinutos(limite)} por dia. Tudo bem: a próxima semana
            recomeça do zero.
          </p>
        )}
        <div className="-mb-2 flex flex-wrap gap-x-2">
          <Link className="botao-texto -ml-2 text-sm" to="/provas/registro">
            Registrar questões
          </Link>
          <Link className="botao-texto text-sm" to="/mais/metas">
            Lançar tempo ou plantão
          </Link>
        </div>
      </div>
    </section>
  )
}

function Caminho() {
  const { provas, tentativas, registros } = useDados()
  const j = montarJornada(provas, tentativas, registros)
  if (!j.provas.total && !j.questoes) return null
  const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0)
  return (
    <Cartao titulo="Seu caminho até aqui">
      <p className="mb-4">
        <span className="numero text-3xl font-semibold">{j.questoes.toLocaleString('pt-BR')}</span>{' '}
        <span className="text-base texto-fraco">{j.questoes === 1 ? 'questão respondida' : 'questões respondidas'}</span>
      </p>
      <div className="space-y-4">
        {j.provas.total > 0 && (
          <BarraRotulada
            icone={IconeProvas}
            rotulo="Provas corrigidas"
            detalhe={`${j.provas.feitas} de ${j.provas.total}`}
            valor={pct(j.provas.feitas, j.provas.total)}
          />
        )}
        {j.erros.total > 0 && (
          <BarraRotulada
            icone={IconeErros}
            rotulo="Erros resolvidos"
            detalhe={`${j.erros.resolvidos} de ${j.erros.total}`}
            valor={pct(j.erros.resolvidos, j.erros.total)}
          />
        )}
      </div>
    </Cartao>
  )
}

export function Hoje() {
  const { perfil } = useSessaoAtiva()
  const { hoje, prefs, sessoes, provas, tentativas, referencias, simulados, estacoes, carregado } = useDados()
  const agora = useAgora(true, 60_000)
  const [instalado] = useState(estaInstalado)
  const { prioridades, perfil: einstein } = usePrioridades()
  const fila = useFilaDeCards(agora)
  const meta = metaDoDia(hoje, sessoes, prefs)
  const falta = Math.max(0, meta.hoje - meta.feitoHoje)
  const minutos = meta.plantaoHoje ? 0 : Math.min(BLOCO_PADRAO, falta)
  const cardsParaHoje = prefs.destinoCards === 'app' ? fila.vencidos.length + fila.novos.length : 0

  const aberta = tentativas.find((t) => t.status === 'aberta')
  const semMotivo = tentativas.find((t) => t.status === 'corrigida' && diasEntre(t.data, hoje) <= 14 && Object.keys(t.motivos).length === 0)
  const pendente = aberta ?? semMotivo
  const provaPendente = pendente && provas.find((p) => p.id === pendente.provaId)

  const blocos = montarPlano({
    minutos,
    cardsParaHoje,
    correcaoPendente:
      pendente && provaPendente
        ? {
            titulo: provaPendente.titulo,
            caminho: `/provas/${provaPendente.id}/${aberta ? 'responder' : 'correcao'}/${pendente.id}`,
          }
        : null,
    prioridades,
    divisao: prefs.divisao,
  })

  const proxima = referencias
    .filter((r) => r.dataProxima >= hoje && r.dataProxima)
    .sort((a, b) => a.dataProxima.localeCompare(b.dataProxima))[0]
  const simulado = simulados.filter((s) => !s.feito && s.data >= hoje).sort((a, b) => a.data.localeCompare(b.data))[0]

  return (
    <Tela titulo="Hoje" larga>
      <p data-testid="saudacao" className="text-xl">
        {saudacaoPorHorario(new Date(agora))}, {perfil.nomeExibido}.
      </p>

      <Painel
        meta={meta}
        dias={diasDaSemana(hoje, sessoes, prefs)}
        metaSemanal={prefs.metaSemanalMin}
        limite={prefs.limiteDiarioMin}
        carregado={carregado}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
          <Cartao titulo="Próximas horas" tutorial="hoje-plano" icone={<Ladrilho icone={IconeAlvo} />}>
            {!carregado ? (
              <p className="text-base texto-fraco">Carregando…</p>
            ) : meta.plantaoHoje ? (
              <p className="text-base">Hoje é dia de plantão. As horas foram redistribuídas nos outros dias da semana.</p>
            ) : falta === 0 && meta.feitoHoje > 0 ? (
              <Feito>A meta de hoje está cumprida. O resto é descanso.</Feito>
            ) : (
              <Plano blocos={blocos} minutos={minutos} />
            )}
            {prioridades.length > 0 && einstein.amostraPequena && (
              <p className="mt-3 text-sm texto-fraco">
                <Selo tom="alerta">Amostra pequena</Selo> {einstein.provas} de 3 provas do Einstein importadas. A prioridade usa a
                distribuição por grande área.
              </p>
            )}
          </Cartao>

          <Cronometro />
        </div>
        <div className="space-y-4">
          <Caminho />

          <Cartao titulo="Datas" icone={<Ladrilho icone={IconeCalendario} />}>
            {proxima ? (
              <p className="text-base">
                <span className="numero text-3xl font-semibold">{diasEntre(hoje, proxima.dataProxima)}</span> dias até{' '}
                {INSTITUICOES[proxima.instituicao]}
                <span className="block texto-fraco">{dataBr(proxima.dataProxima)}</span>
              </p>
            ) : (
              <p className="text-base texto-fraco">Preencha as datas das próximas provas para ver quanto falta.</p>
            )}
            {simulado && (
              <p className="text-base texto-fraco">
                Próximo simulado: {INSTITUICOES[simulado.instituicao]}, {dataBr(simulado.data)}.
              </p>
            )}
            <Link className="botao-texto -ml-2" to="/mais/cronograma">
              Abrir o cronograma
            </Link>
          </Cartao>

          {precisaDeEstacao(hoje, estacoes) && (
            <Cartao titulo="2ª fase" icone={<Ladrilho icone={IconeEstetoscopio} />}>
              <p className="text-base">Nenhuma estação prática nesta semana. Uma por semana já mantém o ritmo.</p>
              <Link className="botao-texto -ml-2" to="/mais/segunda-fase">
                Treinar uma estação
              </Link>
            </Cartao>
          )}

          {precisaDeBackup(prefs.ultimoBackup, tentativas.length + sessoes.length, agora) && (
            <Cartao titulo="Backup do mês" icone={<Ladrilho icone={IconeGuardar} />}>
              <p className="text-base">Guarde uma cópia dos seus dados. Leva menos de 1 minuto.</p>
              <Link className="botao-texto -ml-2" to="/mais/backup">
                Fazer backup
              </Link>
            </Cartao>
          )}

          {!instalado && (
            <Cartao titulo="Instale na Tela de Início" tutorial="hoje-instalar">
              <p className="text-base text-stone-700 dark:text-stone-300">
                No Safari, toque em Compartilhar e depois em <strong>Adicionar à Tela de Início</strong>. Instalado, o app abre em tela
                cheia, funciona offline e seus dados ficam mais protegidos contra a limpeza automática do Safari. Depois, faça login pelo
                ícone.{' '}
                <Link className="underline" to="/mais/configuracoes">
                  Mais detalhes
                </Link>
              </p>
            </Cartao>
          )}
        </div>
      </div>
    </Tela>
  )
}
