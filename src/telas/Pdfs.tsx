import { useState } from 'react'
import { PaginaPdf } from '../componentes/PaginaPdf'
import { Cartao, Tela } from '../componentes/Tela'
import { Confirmar, Progresso, Selo, Voltar } from '../componentes/ui'
import { useDados } from '../dados/contexto'
import { useServicos } from '../dados/servicos'
import { formatarTamanho, LIMITE_NUVEM } from '../dominio/pdfPartes'
import type { PdfInfo } from '../dominio/tipos'

function Item({ info }: { info: PdfInfo }) {
  const { envios, noAparelho, liberarPdf } = useServicos()
  const { provas } = useDados()
  const [erro, setErro] = useState('')
  const [aberto, setAberto] = useState(false)
  const envio = envios.find((e) => e.id === info.id)
  const aqui = noAparelho.has(info.id)
  const naNuvem = info.status === 'completo' || info.status === 'enviando'
  const prova = provas.find((p) => p.pdfId === info.id || p.id === info.provaId)
  const liberar = (onde: 'nuvem' | 'aparelho' | 'ambos') =>
    void liberarPdf(info, onde).catch(() => setErro('Não foi possível apagar da nuvem. Confira a conexão.'))
  return (
    <li className="space-y-2 px-4 py-3">
      <p className="text-base font-medium break-words">{prova?.titulo ?? info.nome}</p>
      <p className="text-sm break-words texto-fraco">
        {formatarTamanho(info.tamanho)} · {info.versao === 'anotado' ? 'com suas marcas' : 'original'} · {info.nome}
      </p>
      <div className="flex flex-wrap gap-2">
        {aqui && <Selo>Neste aparelho</Selo>}
        {info.status === 'completo' && <Selo>Na nuvem</Selo>}
        {info.status === 'so-no-aparelho' && <Selo tom="alerta">Só no aparelho de origem</Selo>}
        {info.status === 'removido-da-nuvem' && !aqui && <Selo tom="alerta">Apagado</Selo>}
        {info.status === 'enviando' && !envio && <Selo>Subindo de outro aparelho</Selo>}
      </div>
      {envio && (
        <div className="space-y-1">
          <Progresso valor={envio.proxima} total={envio.partes} rotulo={`Envio de ${info.nome}`} />
          <p role="status" className="text-sm texto-fraco">
            Enviando: {envio.proxima} de {envio.partes} partes. {envio.erro && 'Houve uma falha; tento de novo sozinho.'}
          </p>
        </div>
      )}
      {(aqui || info.status === 'completo') && (
        <button type="button" className="botao-texto -ml-2" onClick={() => setAberto(!aberto)}>
          {aberto ? 'Fechar' : 'Abrir'}
        </button>
      )}
      {aberto && <PaginaPdf info={info} />}
      {(aqui || naNuvem) && (
        <div className="flex flex-wrap gap-2">
          {aqui && naNuvem && info.status === 'completo' && (
            <Confirmar
              rotulo="Tirar deste aparelho"
              pergunta="Apagar a cópia deste aparelho? Ela continua na nuvem."
              confirmar="Apagar daqui"
              aoConfirmar={() => liberar('aparelho')}
            />
          )}
          {aqui && naNuvem && (
            <Confirmar
              rotulo="Tirar da nuvem"
              pergunta="Apagar da nuvem? O PDF fica só neste aparelho e os outros deixam de poder baixar."
              confirmar="Apagar da nuvem"
              aoConfirmar={() => liberar('nuvem')}
            />
          )}
          <Confirmar
            rotulo="Apagar de vez"
            classe="botao-texto"
            pergunta="Apagar este PDF da nuvem e deste aparelho? Questões, respostas e explicações continuam. Não dá para desfazer."
            confirmar="Apagar de vez"
            aoConfirmar={() => liberar('ambos')}
          />
        </div>
      )}
      {erro && <p role="alert">{erro}</p>}
    </li>
  )
}

export function Pdfs() {
  const { pdfs, carregado } = useDados()
  const { armazenamento } = useServicos()
  const uso = armazenamento.uso(pdfs)
  const parte = uso / LIMITE_NUVEM
  return (
    <Tela titulo="PDFs e espaço">
      <Voltar para="/mais">Mais</Voltar>
      <Cartao titulo="Espaço na nuvem">
        <p className="mb-2 text-base">
          {formatarTamanho(uso)} de {formatarTamanho(LIMITE_NUVEM)}
        </p>
        <Progresso valor={uso} total={LIMITE_NUVEM} rotulo="Espaço usado por PDFs" />
        {parte >= 1 ? (
          <p className="mt-2 text-base">
            <Selo tom="alerta">Cheio</Selo> Novos PDFs ficam só no aparelho. O resto do app continua sincronizando.
          </p>
        ) : (
          parte >= 0.8 && (
            <p className="mt-2 text-base">
              <Selo tom="alerta">Acima de 80%</Selo> Tire da nuvem os PDFs que você já não usa.
            </p>
          )
        )}
      </Cartao>
      {pdfs.length === 0 ? (
        <p className="text-base texto-fraco">{carregado ? 'Nenhum PDF ainda.' : 'Carregando…'}</p>
      ) : (
        <ul className="lista">
          {pdfs.map((p) => (
            <Item key={p.id} info={p} />
          ))}
        </ul>
      )}
    </Tela>
  )
}
