import type { Topic } from "./types";

export const start: Topic[] = [
  {
    slug: "inicio",
    title: "Guia da plataforma",
    intro: "Consulte as rotinas de gestão de escopos do Grupo Casco. Comece com uma tarefa ou pesquise pelo nome que aparece na tela.",
    sections: [
      {
        id: "tarefas",
        title: "O que você precisa fazer?",
        links: [
          {
            target: "clientes#buscar",
            label: "Localizar um cliente pelo nome ou CNPJ"
          },
          {
            target: "novo-escopo",
            label: "Criar e publicar um escopo"
          },
          {
            target: "consulta#editar",
            label: "Editar um escopo já publicado"
          },
          {
            target: "relatorios#transferencia",
            label: "Exportar clientes com pagamento por transferência"
          },
          {
            target: "duvidas#editar",
            label: "Entender por que o botão Editar não aparece"
          }
        ]
      },
      {
        id: "primeiro-passo",
        title: "Antes de criar um escopo",
        text: "O **cliente** reúne os dados cadastrais da empresa. O **escopo** registra como atender essa empresa: operações, serviços, responsáveis e condições financeiras. Cada cliente pode ter um único escopo.",
        diagram: "client"
      },
      {
        id: "por-area",
        title: "Guias por área",
        links: [
          {
            target: "painel#equipe",
            label: "Gestão · Consultar a carteira da equipe"
          },
          {
            target: "perfis",
            label: "Administração · Configurar acessos e tags"
          },
          {
            target: "arquitetura",
            label: "TI · Entender a arquitetura e o fluxo dos dados"
          },
          {
            target: "validacao-api",
            label: "TI · Entender a validação e os erros da API"
          },
          {
            target: "dados#relacoes",
            label: "TI · Consultar o DER dos escopos"
          },
          {
            target: "sequencias",
            label: "TI · Acompanhar criação, edição e publicação"
          }
        ]
      }
    ]
  },
  {
    slug: "acesso",
    title: "Acesso e navegação",
    intro: "Use a conta da plataforma fornecida pela equipe. Para consultar este manual, basta abrir o link no rodapé da tela de login.",
    sections: [
      {
        id: "entrar",
        title: "Entrar e sair",
        steps: [
          "Em **Entrar na plataforma**, informe o e-mail e a senha da sua conta. Use o ícone de olho se precisar conferir a digitação.",
          "Selecione **Entrar**. A primeira página depende do seu perfil e da preferência salva neste navegador.",
          "Ao terminar, abra o menu com o seu nome no rodapé da barra lateral e saia da conta."
        ],
        note: "Se o acesso falhar, confira o e-mail e peça ao administrador para verificar se o cadastro está ativo. Não envie sua senha."
      },
      {
        id: "pesquisa",
        title: "Pesquisar em qualquer tela",
        text: "Na plataforma, use **Ctrl + K** ou **⌘ + K**. Digite a razão social, o nome resumido ou o CNPJ. Confira o tipo do resultado: Cliente abre o cadastro; Escopo abre as instruções de atendimento. A busca também pode mostrar atalhos de configuração e usuários, conforme seu acesso.",
        links: [
          {
            target: "clientes#buscar",
            label: "Pesquisar dentro das listas"
          }
        ]
      },
      {
        id: "preferencias",
        title: "Escolher a página inicial e o tema",
        steps: [
          "Abra o menu do seu nome e entre em **Minha conta**.",
          "Em **Preferências neste navegador**, escolha a **Página inicial** entre as opções do seu perfil.",
          "Selecione o tema **Claro** ou **Escuro**. Em outro navegador, ajuste essas preferências novamente."
        ],
        note: "Página inicial define onde você entra. Uma visão salva define os filtros dentro de uma lista. Personalizar o painel muda os indicadores da Visão geral."
      }
    ]
  },
  {
    slug: "painel",
    title: "Visão geral",
    intro: "Use o painel para decidir o que revisar primeiro e para localizar os escopos vinculados a uma pessoa. Os blocos disponíveis variam conforme o perfil.",
    sections: [
      {
        id: "pendencias",
        title: "Priorizar pendências",
        steps: [
          "Em **Visão geral**, escolha um indicador: sem atualização há 6 ou 12 meses, rascunhos ou clientes sem escopo.",
          "Confira os registros mais antigos e abra um nome para consultar os detalhes. Use o atalho da lista para trabalhar com o conjunto completo.",
          "Em **Personalizar painel**, escolha quais blocos manter. Se precisar recomeçar, restaure o padrão do perfil."
        ],
        note: "Um escopo sem atualização há 12 meses também atende ao filtro de 6 meses. Não some esses dois cartões."
      },
      {
        id: "datas",
        title: "Interpretar a última atualização",
        text: "Em **Última atualização**, as faixas de idade separam os publicados pela data da última mudança. **Criados neste mês** e **Criados nesta semana** consideram a criação. Editar hoje um escopo antigo não o transforma em uma nova criação."
      },
      {
        id: "equipe",
        title: "Localizar a carteira de uma pessoa",
        steps: [
          "Se houver um filtro de perfil da equipe, confira a tag selecionada. Volte a **Todos os perfis** se estiver procurando alguém de outra função.",
          "Na consulta da equipe, escolha o vínculo: responsável comercial ou analista DA/AE. Busque pelo nome ou e-mail e selecione a pessoa.",
          "Na carteira, busque o cliente pelo nome resumido. Abra o resultado para consultar o escopo correspondente."
        ]
      },
      {
        id: "servicos",
        title: "Ler o gráfico de serviços",
        text: "Em **Serviços nos escopos**, escolha a operação. O percentual indica a parcela de escopos publicados do grupo que inclui cada serviço. Um escopo pode ter despacho e seguro ao mesmo tempo, por isso a soma pode ultrapassar 100%."
      }
    ]
  }
];
