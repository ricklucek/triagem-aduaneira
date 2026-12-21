import type { Topic } from "./types";

export const admin: Topic[] = [
  {
    slug: "perfis",
    title: "Usuários e perfis",
    intro: "O perfil de acesso define as opções gerais da conta. As tags identificam as funções da pessoa na equipe e podem habilitar ações específicas.",
    sections: [
      {
        id: "cadastrar",
        title: "Cadastrar uma pessoa",
        steps: [
          "Com uma conta administrativa, abra **Configurações → Usuários e perfis → Novo usuário**.",
          "Informe nome, e-mail e setor. Escolha o **Perfil de acesso** de acordo com as tarefas da pessoa, defina a senha e confira a situação.",
          "Marque as tags necessárias para as atribuições e clique em **Salvar usuário**. Se precisar ajustar depois, abra **Editar usuário**."
        ],
        note: "Para encerrar um acesso, inative o usuário. Os vínculos históricos são preservados. Confira se é preciso redistribuir a carteira."
      },
      {
        id: "edicao",
        title: "Liberar edição sem trocar o perfil",
        steps: [
          "Em **Usuários e perfis**, localize a pessoa e abra **Editar usuário**.",
          "Mantenha o perfil atual, por exemplo, **Operação**. Marque a tag de sistema **Comercial** ativa e clique em **Salvar usuário**.",
          "Peça à pessoa para recarregar a tela e abrir um escopo publicado. O botão **Editar escopo** deve aparecer."
        ],
        bullets: [
          "**Comercial** como perfil ou tag de sistema ativa permite editar e publicar os escopos publicados da organização e os próprios rascunhos. Não é preciso ser o responsável comercial.",
          "**Operação** e **Credenciamento** mantêm as permissões do perfil. A tag Comercial, sozinha, não concede criação, exclusão, gestão de anexos nem administração.",
          "**Admin** pode acessar rascunhos da equipe e reativar um escopo. Escopos inativos não podem ser editados."
        ],
        note: "Uma tag personalizada com o nome Comercial não concede essa permissão. Remover a tag não revoga o acesso que já vem do perfil."
      },
      {
        id: "tags",
        title: "Gerenciar tags da equipe",
        text: "Use **Gerenciar tags** para manter as funções da equipe. Confira as tags Analista DA e Analista AE antes de atribuir uma pessoa a esses campos. A tag **Admin** é exclusiva: substitui as demais e concede acesso administrativo. Para removê-la, escolha outro perfil. Mantenha ao menos um administrador ativo.",
        links: [
          {
            target: "alteracao-em-massa",
            label: "Redistribuir uma carteira de escopos"
          }
        ]
      }
    ]
  },
  {
    slug: "prepostos",
    title: "Prepostos e credenciados",
    intro: "O atendimento é definido por localidade e operação. O mesmo preposto pode atender mais de um local, com tarifas e credenciados diferentes.",
    sections: [
      {
        id: "consulta",
        title: "Selecionar no escopo",
        steps: [
          "No formulário da operação, localize **Preposto por local de entrada** na importação ou **Preposto por local de saída** na exportação.",
          "Pesquise por cidade, UF, local ou nome. Confira a localidade e o contato antes de selecionar.",
          "Se houver mais de uma tarifa, confira a condição e escolha a que se aplica. Se a opção estiver ausente, peça ao administrador para conferir a localidade, a operação e a tarifa ativa."
        ]
      },
      {
        id: "cadastro",
        title: "Manter o catálogo",
        steps: [
          "Em **Configurações → Prepostos**, filtre por UF e operação para verificar se o atendimento já existe. Confira o local correspondente no cadastro.",
          "Para um novo registro, escolha **Novo preposto**. Preencha **Dados gerais** e cadastre a pessoa antes de incluir os outros dados.",
          "Em **Contatos**, use **Adicionar contato** e confira quem é o contato principal.",
          "Em **Localidades e tarifas**, use **Adicionar localidade**. No local correto, escolha **Nova tarifa**, informe a condição e confira se ela está ativa."
        ],
        note: "Excluir uma localidade também remove suas tarifas e seus vínculos com credenciados. Para ajustar um valor, edite apenas a tarifa."
      },
      {
        id: "vinculos",
        title: "Vincular um credenciado",
        text: "Em **Credenciados**, confira se a pessoa já está cadastrada como despachante ou ajudante. No cadastro do preposto, use **Credenciados → Vincular por localidade**. Confira os locais vinculados antes de salvar. Para retirar a pessoa de um local, desvincule-a ali. Inativar o cadastro afeta o uso da pessoa nos demais locais."
      }
    ]
  },
  {
    slug: "organizacao",
    title: "Minha organização",
    intro: "Esta área administrativa reúne os dados da empresa que opera a plataforma. Use Clientes para consultar as empresas atendidas.",
    sections: [
      {
        id: "dados",
        title: "Consultar o cadastro",
        text: "Abra **Configurações → Minha organização → Dados cadastrais**. Confira a identificação e os dados exibidos. Se a consulta falhar, tente novamente antes de iniciar uma alteração."
      },
      {
        id: "fixas",
        title: "Editar informações fixas",
        steps: [
          "Abra **Editar informações fixas** em Minha organização. Confira se a informação é da organização ou se pertence a um cliente específico.",
          "Revise os campos necessários. Em dados bancários, preserve os zeros iniciais. Confira a moeda e o formato dos valores.",
          "Salve, aguarde a confirmação e reabra a seção para conferir o resultado. Para sair sem gravar, cancele a edição."
        ],
        links: [
          {
            target: "novo-escopo#financeiro",
            label: "Configurar o financeiro de um único cliente"
          }
        ]
      }
    ]
  }
];
