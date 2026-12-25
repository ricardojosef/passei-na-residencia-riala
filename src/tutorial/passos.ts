/**
 * Roteiro do tutorial. Ao mudar uma tela, reescreva o passo dela e aumente
 * VERSAO_TUTORIAL: o tutorial volta a abrir uma vez em cada conta.
 */
export const VERSAO_TUTORIAL = 3

export interface Passo {
  id: string
  titulo: string
  texto: string
  /** Tela aberta por trás do balão. */
  caminho: string
  /** Valor de data-tutorial do elemento destacado. Sem alvo, o balão fica no centro. */
  alvo?: string
  /** Só faz sentido fora do app instalado. */
  soSemInstalar?: boolean
}

const PASSOS: readonly Passo[] = [
  {
    id: 'inicio',
    titulo: 'Conheça o app',
    texto:
      'Um passeio de cerca de 2 minutos pelas telas. Se preferir, pule agora e veja depois em Mais → Tutorial.',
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
      'O plano das próximas 2 horas já vem pronto, com o porquê de cada bloco. Toque em Começar: o cronômetro liga e a tela certa abre.',
    caminho: '/hoje',
    alvo: 'hoje-plano',
  },
  {
    id: 'cronometro',
    titulo: 'Conte o tempo com um toque',
    texto: 'Pode bloquear a tela ou fechar o app: o tempo continua certo. Esqueceu de ligar? Lance depois em Mais → Metas e tempo.',
    caminho: '/hoje',
    alvo: 'hoje-cronometro',
  },
  {
    id: 'semana',
    titulo: 'A meta é da semana',
    texto: 'Cada bolinha é um dia e enche conforme você estuda. Perdeu a terça? As horas se redistribuem até domingo. Marque os dias de plantão em Mais → Metas e tempo.',
    caminho: '/hoje',
    alvo: 'hoje-semana',
  },
  {
    id: 'provas',
    titulo: 'Provas: traga as suas',
    texto:
      'O anel mostra sua nota, e cada bolinha é uma questão: cheia é certa, vazada é errada. Importar prova lê o PDF e o gabarito. Depois, marque as respostas na grade, faça um simulado com relógio ou envie o PDF já respondido com o Pencil. Fez no MedCel? Use Registrar questões.',
    caminho: '/provas',
    alvo: 'provas-acoes',
  },
  {
    id: 'erros',
    titulo: 'Erros: descubra o porquê',
    texto:
      'Ao corrigir, marque com um toque o motivo de cada erro. Tudo vem para este caderno, com filtros por área, tema e motivo. Resolveu? Marque e ele sai da lista.',
    caminho: '/erros',
    alvo: 'nav/erros',
  },
  {
    id: 'revisar',
    titulo: 'Revisar: não esqueça',
    texto:
      'Crie cards a partir dos erros. Eles voltam na hora certa: responda e diga se errou, se foi difícil, bom ou fácil. Os rascunhos da IA só entram depois que você aprova.',
    caminho: '/revisar',
    alvo: 'revisar-acoes',
  },
  {
    id: 'evolucao',
    titulo: 'Evolução: ajuste a rota',
    texto:
      'Aqui estão a nota de cada prova em relação à meta, os temas a atacar primeiro, os motivos dos erros e as horas. O que mais cai no Einstein sai só das provas importadas.',
    caminho: '/evolucao',
    alvo: 'evolucao-notas',
  },
  {
    id: 'ia',
    titulo: 'IA, se quiser',
    texto:
      'Com uma chave gratuita do Gemini, o app lê suas marcas no PDF e explica os erros. É opcional. Nunca envie dados de pacientes.',
    caminho: '/mais/ia',
    alvo: 'ia-chave',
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
