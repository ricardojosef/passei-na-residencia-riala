import { useDados } from '../dados/contexto'
import { useServicos } from '../dados/servicos'
import { modeloDaTarefa, pausadoAte } from '../ia/fila'
import { banco } from '../local/banco'
import { Cartao } from './Tela'

const NOMES = {
  marcas: ['leitura de marcas', 'leituras de marcas'],
  transcrever: ['transcrição', 'transcrições'],
  classificar: ['classificação', 'classificações'],
  explicar: ['explicação', 'explicações'],
} as const

/** Situação da fila da IA. Some quando não há nada pendente. */
export function FilaIa({ provaId }: { provaId?: string }) {
  const { prefs } = useDados()
  const { tarefas, temChave } = useServicos()
  const minhas = tarefas.filter((t) => !provaId || t.provaId === provaId)
  if (!minhas.length) return null
  const comErro = minhas.filter((t) => t.status === 'erro')
  const esperando = minhas.filter((t) => t.status !== 'erro')
  const contar = Object.entries(NOMES).flatMap(([tipo, [um, varios]]) => {
    const doTipo = esperando.filter((t) => t.tipo === tipo)
    // Explicação e classificação contam questões; leitura conta grupos de páginas.
    const n = tipo === 'explicar' || tipo === 'classificar' ? doTipo.reduce((s, t) => s + t.numeros.length, 0) : doTipo.length
    return n ? [`${n} ${n === 1 ? um : varios}`] : []
  })
  const pausada = esperando.length > 0 && esperando.every((t) => pausadoAte(modeloDaTarefa(t, prefs)) > t.criadoEm && t.erro)
  return (
    <Cartao titulo="Fila da IA">
      {contar.length > 0 && (
        <p role="status" className="text-base">
          {esperando.length && !temChave
            ? `Faltam ${contar.join(' e ')}. Cadastre a chave do Gemini em Mais → Inteligência artificial.`
            : pausada
              ? `Faltam ${contar.join(' e ')}. O limite gratuito acabou; retomo quando ele voltar, no próximo dia.`
              : `Faltam ${contar.join(' e ')}. Pode continuar usando o app.`}
        </p>
      )}
      {comErro.length > 0 && (
        <div className="mt-2 space-y-2">
          <p className="text-base">
            {comErro.length} {comErro.length === 1 ? 'pedido falhou' : 'pedidos falharam'}: {comErro[0]?.erro}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="botao-secundario"
              onClick={() =>
                void banco.tarefas
                  .bulkUpdate(comErro.map((t) => ({ key: t.id, changes: { status: 'espera' as const, tentativas: 0 } })))
                  .then(() => window.dispatchEvent(new Event('riala-ia')))
              }
            >
              Tentar de novo
            </button>
            <button type="button" className="botao-texto" onClick={() => void banco.tarefas.bulkDelete(comErro.map((t) => t.id))}>
              Tirar da fila
            </button>
          </div>
        </div>
      )}
    </Cartao>
  )
}
