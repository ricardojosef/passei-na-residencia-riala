import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useSessaoAtiva } from '../auth/Sessao'
import { Cronometro } from '../componentes/Cronometro'
import { Cartao, Tela } from '../componentes/Tela'
import { Progresso, Selo } from '../componentes/ui'
import { useDados } from '../dados/contexto'
import { useFilaDeCards, usePrioridades } from '../dados/estudo'
import { montarPlano, type Bloco } from '../dominio/plano'
import { saudacaoPorHorario } from '../dominio/saudacao'
import { dataBr, formatarMinutos, metaDoDia } from '../dominio/semana'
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
      {blocos.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3 first:border-0 first:pt-0 dark:border-stone-800">
          <div className="min-w-0 flex-1 basis-60">
            <p className="text-base font-medium">{b.titulo}</p>
            <p className="text-sm texto-fraco">
              {formatarMinutos(b.minutos)} · {CATEGORIAS[b.categoria]} · {b.porque}
            </p>
          </div>
          <button
            type="button"
            className="botao-secundario"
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

export function Hoje() {
  const { perfil } = useSessaoAtiva()
  const { hoje, prefs, sessoes, provas, tentativas, referencias, simulados, estacoes } = useDados()
  const agora = useAgora(true, 60_000)
  const [instalado] = useState(estaInstalado)
  const { prioridades, perfil: einstein } = usePrioridades()
  const fila = useFilaDeCards(agora)
  const meta = metaDoDia(hoje, sessoes, prefs)
  const falta = Math.max(0, meta.hoje - meta.feitoHoje)
  const minutos = meta.plantaoHoje ? 0 : Math.min(BLOCO_PADRAO, falta)
  const cardsParaHoje = prefs.destinoCards === 'app' ? fila.vencidos.length + fila.novos.length : 0

  const aberta = tentativas.find((t) => t.status === 'aberta')
  const semMotivo = tentativas.find(
    (t) => t.status === 'corrigida' && diasEntre(t.data, hoje) <= 14 && Object.keys(t.motivos).length === 0,
  )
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
    <Tela titulo="Hoje">
      <p data-testid="saudacao" className="text-xl">
        {saudacaoPorHorario(new Date(agora))}, {perfil.nomeExibido}.
      </p>

      <Cartao titulo="Próximas horas" tutorial="hoje-plano">
        {meta.plantaoHoje ? (
          <p className="text-base">Hoje é dia de plantão. As horas foram redistribuídas nos outros dias da semana.</p>
        ) : falta === 0 && meta.feitoHoje > 0 ? (
          <p className="text-base">A meta de hoje está cumprida: {formatarMinutos(meta.feitoHoje)}. O resto é descanso.</p>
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

      <Cartao titulo="Semana" tutorial="hoje-semana">
        <p className="mb-2 text-base">
          <strong>{formatarMinutos(meta.feitoSemana)}</strong> de {formatarMinutos(prefs.metaSemanalMin)}
        </p>
        <Progresso valor={meta.feitoSemana} total={prefs.metaSemanalMin} rotulo="Horas da semana" />
        {meta.naoCabe > 0 && (
          <p className="mt-2 text-base texto-fraco">
            {formatarMinutos(meta.naoCabe)} não cabem até domingo no limite de {formatarMinutos(prefs.limiteDiarioMin)} por dia. Tudo
            bem: a próxima semana recomeça do zero.
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-x-4">
          <Link className="botao-texto -ml-2" to="/provas/registro">
            Registrar questões
          </Link>
          <Link className="botao-texto" to="/mais/metas">
            Lançar tempo ou plantão
          </Link>
        </div>
      </Cartao>

      <Cartao titulo="Datas">
        <p className="text-base">
          {proxima
            ? `${INSTITUICOES[proxima.instituicao]}: ${dataBr(proxima.dataProxima)}, faltam ${diasEntre(hoje, proxima.dataProxima)} dias.`
            : 'As datas das próximas provas ainda não foram preenchidas.'}
        </p>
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
        <Cartao titulo="2ª fase">
          <p className="text-base">Nenhuma estação prática nesta semana. Uma por semana já mantém o ritmo.</p>
          <Link className="botao-texto -ml-2" to="/mais/segunda-fase">
            Treinar uma estação
          </Link>
        </Cartao>
      )}

      {precisaDeBackup(prefs.ultimoBackup, tentativas.length + sessoes.length, agora) && (
        <Cartao titulo="Backup do mês">
          <p className="text-base">Guarde uma cópia dos seus dados. Leva menos de 1 minuto.</p>
          <Link className="botao-texto -ml-2" to="/mais/backup">
            Fazer backup
          </Link>
        </Cartao>
      )}

      {!instalado && (
        <Cartao titulo="Instale na Tela de Início" tutorial="hoje-instalar">
          <p className="text-base text-stone-700 dark:text-stone-300">
            No Safari, toque em Compartilhar e depois em <strong>Adicionar à Tela de Início</strong>. Instalado, o app abre em
            tela cheia, funciona offline e seus dados ficam mais protegidos contra a limpeza automática do Safari. Depois, faça
            login pelo ícone.{' '}
            <Link className="underline" to="/mais/configuracoes">
              Mais detalhes
            </Link>
          </p>
        </Cartao>
      )}
    </Tela>
  )
}
