import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Cartao, Tela } from '../componentes/Tela'
import { IconeRevisar } from '../componentes/icones'
import { Progresso, Selo } from '../componentes/ui'
import { CheckAnimado, Ladrilho, iconeDaArea, Vazio } from '../componentes/visual'
import { novoId } from '../dados/colecoes'
import { useDados } from '../dados/contexto'
import { useFilaDeCards } from '../dados/estudo'
import { agendar, esconderLacunas, mostrarLacunas, NOTAS, preverIntervalos, type NotaCard } from '../dominio/flashcards'
import { nomeArea, nomeTema } from '../dominio/taxonomia'
import { provaDoCard } from './cardsLinks'
import type { Card } from '../dominio/tipos'
import { useAgora } from '../local/cronometro'

function CardAberto({ card }: { card: Card }) {
  const { gravar, hoje, tentativas } = useDados()
  const [virado, setVirado] = useState(false)
  const [previsao, setPrevisao] = useState<Record<NotaCard, string> | null>(null)
  const [salvando, setSalvando] = useState(false)
  useEffect(() => {
    let valido = true
    void preverIntervalos(card, new Date()).then((p) => {
      if (valido) setPrevisao(p)
    })
    return () => {
      valido = false
    }
  }, [card])

  async function responder(nota: NotaCard) {
    if (salvando) return
    setSalvando(true)
    const agora = new Date()
    const r = await agendar(card, nota, agora)
    gravar.salvar('revisoes', { id: novoId(), cardId: card.id, nota, data: hoje, nova: !card.fsrs, em: agora.getTime() })
    gravar.salvar('cards', { ...card, ...r })
  }

  const origem = provaDoCard(card, tentativas)
  return (
    <Cartao>
      <div className="flex items-center gap-3 text-sm texto-fraco">
        <Ladrilho icone={iconeDaArea(card.area)} />
        <p>
          {nomeArea(card.area)}
          {card.tema && ` · ${nomeTema(card.tema)}`} {!card.fsrs && <Selo>novo</Selo>}
        </p>
      </div>
      <p data-testid="card-frente" className="my-8 text-2xl leading-relaxed whitespace-pre-wrap">
        {card.tipo === 'lacuna' ? (virado ? mostrarLacunas(card.frente) : esconderLacunas(card.frente)) : card.frente}
      </p>
      {virado ? (
        <div className="surge">
          {card.verso && (
            <p data-testid="card-verso" className="mb-6 border-t border-stone-200 pt-4 text-xl leading-relaxed whitespace-pre-wrap dark:border-stone-800">
              {card.verso}
            </p>
          )}
          <div className="grid grid-cols-4 gap-2">
            {NOTAS.map(({ nota, rotulo }) => (
              <button
                key={nota}
                type="button"
                disabled={salvando}
                className="botao-opcao py-2"
                aria-label={`${rotulo}${previsao ? `, volta em ${previsao[nota]}` : ''}`}
                onClick={() => void responder(nota)}
              >
                <span className="block font-semibold">{rotulo}</span>
                <span className="block text-sm texto-fraco">{previsao?.[nota] ?? '…'}</span>
              </button>
            ))}
          </div>
          {origem && (
            <Link className="botao-texto mt-2 -ml-2" to={origem}>
              Ver a questão de origem
            </Link>
          )}
        </div>
      ) : (
        <button type="button" className="botao-primario w-full" onClick={() => setVirado(true)}>
          Mostrar resposta
        </button>
      )}
    </Cartao>
  )
}

export function Revisar() {
  const { cards, prefs, carregado, revisoesDeHoje } = useDados()
  const feitos = new Set(revisoesDeHoje.map((r) => r.cardId)).size
  const agora = useAgora(true, 30_000)
  const { vencidos, novos } = useFilaDeCards(agora)
  // Um card errado volta em minutos: enquanto houver outro, ele espera a vez.
  const prontos = vencidos.filter((c) => c.venceEm <= agora)
  const atual = prontos[0] ?? novos[0] ?? vencidos[0]
  const rascunhos = cards.filter((c) => c.status === 'rascunho').length
  return (
    <Tela titulo="Revisar">
      <div data-tutorial="revisar-acoes" className="flex scroll-mt-20 flex-wrap gap-2">
        <Link className={rascunhos ? 'botao-primario' : 'botao-secundario'} to="/revisar/cards">
          {rascunhos ? `Aprovar ${rascunhos} ${rascunhos === 1 ? 'rascunho' : 'rascunhos'}` : 'Todos os cards'}
        </Link>
      </div>
      {prefs.destinoCards === 'anki' ? (
        <Cartao>
          <p className="text-base">
            Você revisa os cards no Anki. Exporte os aprovados em <Link className="underline" to="/revisar/cards">Todos os cards</Link>, ou
            volte a revisar aqui em <Link className="underline" to="/mais/configuracoes">Configurações</Link>.
          </p>
        </Cartao>
      ) : atual ? (
        <>
          <div className="space-y-2">
            <p role="status" className="text-base">
              {vencidos.length} para revisar · {novos.length} {novos.length === 1 ? 'novo' : 'novos'}
              {feitos > 0 && ` · ${feitos} ${feitos === 1 ? 'feito' : 'feitos'} hoje`}
            </p>
            <Progresso valor={feitos} total={feitos + vencidos.length + novos.length} rotulo="Cards de hoje" />
          </div>
          {/* A chave muda a cada revisão, para o card voltar virado para baixo. */}
          <CardAberto key={`${atual.id}-${atual.venceEm}`} card={atual} />
        </>
      ) : (
        <Cartao>
          {carregado && cards.some((c) => c.status === 'ativo') ? (
            <div role="status" className="surge flex flex-col items-center gap-3 py-8 text-center">
              <CheckAnimado tamanho={72} />
              <p className="font-(family-name:--font-titulo) text-xl font-semibold">Tudo revisado por hoje.</p>
              {feitos > 0 && (
                <p className="text-base texto-fraco">
                  {feitos} {feitos === 1 ? 'card visto' : 'cards vistos'}. Os próximos voltam na hora certa.
                </p>
              )}
            </div>
          ) : (
            <Vazio
              icone={IconeRevisar}
              acao={
                carregado && (
                  <Link className="botao-secundario" to="/erros">
                    Ver meus erros
                  </Link>
                )
              }
            >
              {carregado ? 'Ainda não há cards. Eles nascem dos seus erros: abra uma questão errada e toque em Criar card.' : 'Carregando…'}
            </Vazio>
          )}
        </Cartao>
      )}
    </Tela>
  )
}
