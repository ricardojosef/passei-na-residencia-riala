/**
 * Roteiro do tutorial. Ao entregar uma fase, reescreva os passos dela, tire o `fase`
 * e aumente VERSAO_TUTORIAL: o tutorial volta a abrir uma vez em cada conta.
 */
export const VERSAO_TUTORIAL = 1

export interface Passo {
  id: string
  titulo: string
  texto: string
  /** Tela aberta por trás do balão. */
  caminho: string
  /** Valor de data-tutorial do elemento destacado. Sem alvo, o balão fica no centro. */
  alvo?: string
  /** Fase em que o recurso chega, se ainda não existe. */
  fase?: number
  /** Só faz sentido fora do app instalado. */
  soSemInstalar?: boolean
}

const PASSOS: readonly Passo[] = [
  {
    id: 'inicio',
    titulo: 'Conheça o app',
    texto:
      'Um passeio de cerca de 1 minuto pelas telas. Se preferir, pule agora e veja depois em Mais → Tutorial.',
    caminho: '/hoje',
  },
  {
    id: 'navegacao',
    titulo: 'Tudo a um toque',
    texto:
      'Este menu está sempre à mão. As telas seguem o ciclo do estudo: fazer provas, entender os erros, revisar e acompanhar a evolução.',
    caminho: '/hoje',
    alvo: 'navegacao',
  },
  {
    id: 'hoje',
    titulo: 'Hoje: comece por aqui',
    texto:
      'Ao abrir o app, olhe esta tela primeiro. Ela vai mostrar o que fazer nas próximas 2 horas, com cronômetro e as horas da semana.',
    caminho: '/hoje',
    alvo: 'hoje-plano',
    fase: 2,
  },
  {
    id: 'provas',
    titulo: 'Provas: corrija aqui',
    texto:
      'Depois de resolver uma prova, você vai importar o PDF, marcar as respostas e ver a nota por área. As questões do MedCel continuam lá; o app complementa.',
    caminho: '/provas',
    alvo: 'nav/provas',
    fase: 3,
  },
  {
    id: 'erros',
    titulo: 'Erros: descubra o porquê',
    texto:
      'Cada questão errada vai para este caderno. Marque o motivo (não sabia, esqueci, desatenção…) e filtre por área ou tema para escolher o que estudar.',
    caminho: '/erros',
    alvo: 'nav/erros',
    fase: 3,
  },
  {
    id: 'revisar',
    titulo: 'Revisar: não esqueça',
    texto:
      'Os erros viram flashcards, que voltam na hora certa para fixar. Um pouco por dia rende mais do que acumular.',
    caminho: '/revisar',
    alvo: 'nav/revisar',
    fase: 5,
  },
  {
    id: 'evolucao',
    titulo: 'Evolução: ajuste a rota',
    texto:
      'Veja a nota de cada prova em relação à meta, os temas mais fracos e as horas por semana. Use para decidir a próxima semana de estudo.',
    caminho: '/evolucao',
    alvo: 'nav/evolucao',
    fase: 6,
  },
  {
    id: 'sincronizacao',
    titulo: 'Seus dados estão salvos?',
    texto:
      '“Sincronizado”: tudo na nuvem. “Pendente”: está salvo neste aparelho e sobe quando houver internet. Pode usar sem conexão, mas espere sincronizar antes de sair da conta.',
    caminho: '/hoje',
    alvo: 'sincronizacao',
  },
  {
    id: 'instalar',
    titulo: 'Instale na Tela de Início',
    texto:
      'No Safari, toque em Compartilhar → Adicionar à Tela de Início e faça login pelo ícone. O app abre em tela cheia e os dados ficam mais protegidos.',
    caminho: '/hoje',
    alvo: 'hoje-instalar',
    soSemInstalar: true,
  },
  {
    id: 'nome',
    titulo: 'Deixe do seu jeito',
    texto: 'Em Mais → Configurações, escolha como o app chama você. O nome vale para todos os seus aparelhos.',
    caminho: '/mais/configuracoes',
    alvo: 'config-nome',
  },
  {
    id: 'tema',
    titulo: 'Claro ou escuro',
    texto:
      'O tema escuro cansa menos a vista no plantão. A escolha vale só neste aparelho: o iPhone pode ficar escuro e o iPad, claro.',
    caminho: '/mais/configuracoes',
    alvo: 'config-tema',
  },
  {
    id: 'fim',
    titulo: 'Pronto para começar',
    texto: 'Para rever este passeio, toque em Mais → Tutorial.',
    caminho: '/mais',
    alvo: 'mais-tutorial',
  },
]

export function passosPara({ instalado }: { instalado: boolean }): Passo[] {
  return PASSOS.filter((p) => !(p.soSemInstalar && instalado))
}

/** Só abre sozinho com o perfil confirmado pelo servidor: o cache pode não saber que outro aparelho já mostrou. */
export function deveAbrirSozinho(perfil: { confirmado: boolean; tutorialVisto: number }): boolean {
  return perfil.confirmado && perfil.tutorialVisto < VERSAO_TUTORIAL
}
