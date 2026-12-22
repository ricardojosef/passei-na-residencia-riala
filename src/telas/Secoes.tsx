import { Cartao, EmBreve, Tela } from '../componentes/Tela'

export function Provas() {
  return (
    <Tela titulo="Provas">
      <Cartao>
        <EmBreve fase={3}>Importar o PDF, marcar as respostas, corrigir e consultar o histórico.</EmBreve>
      </Cartao>
    </Tela>
  )
}

export function Erros() {
  return (
    <Tela titulo="Erros">
      <Cartao>
        <EmBreve fase={3}>O caderno de erros, com filtros por prova, área, tema, motivo e status.</EmBreve>
      </Cartao>
    </Tela>
  )
}

export function Revisar() {
  return (
    <Tela titulo="Revisar">
      <Cartao>
        <EmBreve fase={5}>Os flashcards dos seus erros, com repetição espaçada.</EmBreve>
      </Cartao>
    </Tela>
  )
}

export function Evolucao() {
  return (
    <Tela titulo="Evolução">
      <Cartao>
        <EmBreve fase={6}>Nota por prova contra meta e corte, temas, motivos dos erros e horas por semana.</EmBreve>
      </Cartao>
    </Tela>
  )
}
