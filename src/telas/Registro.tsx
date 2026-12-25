import { useState } from 'react'
import { Cartao, Tela } from '../componentes/Tela'
import { Campo, CampoNumero, Confirmar, SeletorTema, Voltar } from '../componentes/ui'
import { Feito } from '../componentes/visual'
import { novoId } from '../dados/colecoes'
import { useDados } from '../dados/contexto'
import { useServicos } from '../dados/servicos'
import { dataBr } from '../dominio/semana'
import { nomeArea, nomeTema } from '../dominio/taxonomia'
import { pedirJson } from '../ia/gemini'
import { ESQUEMA_CAPTURA, lerCaptura, PEDIDO_CAPTURA } from '../ia/pedidos'

interface Linha {
  id: string
  area: string
  tema: string | null
  quantidade: number
  acertos: number
  minutos: number
}
const linhaNova = (): Linha => ({ id: novoId(), area: 'cm', tema: null, quantidade: 20, acertos: 0, minutos: 0 })

const emBase64 = (arquivo: File) =>
  new Promise<string>((ok, falha) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result).split(',')[1] ?? '')
    r.onerror = () => falha(new Error('Não foi possível abrir a imagem.'))
    r.readAsDataURL(arquivo)
  })

/** Registro rápido: um lote de questões do MedCel (ou de outra fonte). */
export function Registro() {
  const { gravar, hoje, registros, prefs } = useDados()
  const { temChave } = useServicos()
  const [data, setData] = useState(hoje)
  const [origem, setOrigem] = useState('MedCel')
  const [linhas, setLinhas] = useState<Linha[]>(() => [linhaNova()])
  const [aviso, setAviso] = useState('')
  const [lendo, setLendo] = useState(false)
  const mudar = (id: string, m: Partial<Linha>) => setLinhas((ls) => ls.map((l) => (l.id === id ? { ...l, ...m } : l)))

  async function lerImagem(arquivo: File) {
    setLendo(true)
    setAviso('')
    try {
      const r = await pedirJson(
        prefs.modeloVisao,
        [
          { type: 'text', text: PEDIDO_CAPTURA },
          { type: 'image', data: await emBase64(arquivo), mime_type: arquivo.type || 'image/png' },
        ],
        ESQUEMA_CAPTURA,
      )
      const lidas = lerCaptura(r)
      if (lidas.length) setLinhas(lidas.map((l) => ({ ...l, id: novoId() })))
      setAviso(lidas.length ? 'Lido pela IA. Confira os números antes de registrar.' : 'Não achei números na imagem. Preencha à mão.')
    } catch (e) {
      setAviso(`${e instanceof Error ? e.message : 'Falha na leitura.'} Dá para preencher à mão.`)
    } finally {
      setLendo(false)
    }
  }

  function registrar() {
    if (!data || data > hoje || linhas.some((l) => l.quantidade < 1 || l.acertos > l.quantidade)) {
      setAviso('Confira: a quantidade precisa ser maior que zero e os acertos não podem passar dela.')
      return
    }
    for (const l of linhas) {
      const base = { data, area: l.area, minutos: l.minutos, criadoEm: Date.now() }
      gravar.salvar('respostas', { ...base, id: novoId(), tema: l.tema, quantidade: l.quantidade, acertos: l.acertos, origem: origem.trim() || 'Outra' })
      if (l.minutos > 0) {
        gravar.salvar('sessoes', { ...base, id: novoId(), categoria: 'questoes', ...(l.tema ? { tema: l.tema } : {}), origem: 'manual' })
      }
    }
    setLinhas([linhaNova()])
    setAviso('Registrado.')
  }

  return (
    <Tela titulo="Registrar questões">
      <Voltar para="/provas">Provas</Voltar>
      <Cartao>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            registrar()
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Data">
              <input className="campo" type="date" max={hoje} value={data} onChange={(e) => setData(e.target.value)} />
            </Campo>
            <Campo rotulo="Origem">
              <input className="campo" value={origem} onChange={(e) => setOrigem(e.target.value)} />
            </Campo>
          </div>
          {linhas.map((l) => (
            <fieldset key={l.id} className="space-y-3 border-t border-stone-200 pt-3 dark:border-stone-800">
              <SeletorTema area={l.area} tema={l.tema} aoMudar={(area, tema) => mudar(l.id, { area, tema })} />
              <div className="grid grid-cols-3 gap-3">
                <CampoNumero rotulo="Questões" valor={l.quantidade} max={500} aoMudar={(n) => mudar(l.id, { quantidade: Math.round(n) })} />
                <CampoNumero rotulo="Acertos" valor={l.acertos} max={500} aoMudar={(n) => mudar(l.id, { acertos: Math.round(n) })} />
                <CampoNumero rotulo="Minutos" valor={l.minutos} max={900} aoMudar={(n) => mudar(l.id, { minutos: Math.round(n) })} />
              </div>
              {linhas.length > 1 && (
                <button type="button" className="botao-texto -ml-2" onClick={() => setLinhas((ls) => ls.filter((x) => x.id !== l.id))}>
                  Tirar este tema
                </button>
              )}
            </fieldset>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="botao-primario">
              Registrar
            </button>
            <button type="button" className="botao-secundario" onClick={() => setLinhas((ls) => [...ls, linhaNova()])}>
              Outro tema
            </button>
            {temChave && (
              <label className="botao-secundario cursor-pointer">
                {lendo ? 'Lendo…' : 'Ler captura de tela'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={lendo}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (f) void lerImagem(f)
                  }}
                />
              </label>
            )}
          </div>
          <p className="text-sm texto-fraco">Com minutos preenchidos, o tempo também entra na semana. Se usou o cronômetro, deixe em 0.</p>
          {aviso && (aviso === 'Registrado.' ? <Feito>{aviso}</Feito> : <p role="status">{aviso}</p>)}
        </form>
      </Cartao>
      {registros.length > 0 && (
        <Cartao titulo="Últimos registros">
          <ul className="divide-y divide-stone-200 dark:divide-stone-800">
            {registros.slice(0, 20).map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-base">
                  {dataBr(r.data)} · {r.origem} · {r.tema ? nomeTema(r.tema) : nomeArea(r.area)}: {r.acertos} de {r.quantidade}
                </span>
                <Confirmar
                  rotulo="Apagar"
                  classe="botao-texto"
                  pergunta="Apagar este registro? O tempo lançado, se houver, continua em Metas."
                  confirmar="Apagar"
                  aoConfirmar={() => gravar.apagar('respostas', r.id)}
                />
              </li>
            ))}
          </ul>
        </Cartao>
      )}
    </Tela>
  )
}
