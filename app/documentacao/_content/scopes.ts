import type { Topic } from "./types";

export const scopes: Topic[] = [
  {
    slug: "clientes",
    title: "Clientes e escopos",
    intro: "Comece pela lista de Clientes para conferir o cadastro. Para saber como executar a operação, abra o escopo vinculado.",
    sections: [
      {
        id: "buscar",
        title: "Buscar um cadastro",
        steps: [
          "Entre em **Clientes**. Pesquise pelo CNPJ, pela razão social ou pelo nome resumido que a equipe usa no dia a dia.",
          "Confira o CNPJ abaixo dos nomes, especialmente quando houver filiais com nomes parecidos.",
          "Abra a linha. Em **Dados cadastrais**, confira inscrições e atividade. No bloco **Escopo**, veja a situação e selecione **Ver escopo**."
        ],
        note: "Se a lista estiver vazia, confira a visão ativa e use **Limpar filtros** antes de concluir que o cliente não existe."
      },
      {
        id: "vinculo",
        title: "Identificar clientes sem escopo",
        text: "Use o indicador **Clientes sem escopo**. Com permissão de criação, abra as ações da linha e escolha **Criar escopo**. Se aparecer **Acesso restrito**, já existe um vínculo: solicite acesso ao responsável pelo cadastro.",
        links: [
          {
            target: "novo-escopo#empresa",
            label: "Preencher os dados da empresa"
          }
        ]
      },
      {
        id: "meus",
        title: "Conferir Meus escopos",
        text: "Em **Meus escopos**, use **Criados por mim**, **Como comercial** ou **Como analista**. Quando você combina dois desses filtros, a lista mostra somente os registros em que acumula os dois vínculos. Desmarque um deles para ampliar o resultado.",
        note: "Estar vinculado ao atendimento não concede automaticamente permissão para editar.",
        links: [
          {
            target: "perfis#edicao",
            label: "Consultar regras de edição"
          }
        ]
      }
    ]
  },
  {
    slug: "novo-escopo",
    title: "Criar e publicar",
    intro: "Abra Novo escopo para começar em branco ou aproveitar um modelo da equipe. A sequência do formulário depende das operações escolhidas.",
    sections: [
      {
        id: "empresa",
        title: "Identificar a empresa",
        steps: [
          "Escolha **Criar escopo em branco** ou localize um modelo e clique em **Usar template**.",
          "Em **Sobre a Empresa**, informe o CNPJ e aguarde a consulta. Confira a razão social, o nome resumido, as inscrições e os endereços. Selecione o responsável comercial.",
          "Use **Próximo** para validar a etapa, salvar e avançar. Em **Contatos**, confira quem deve ser acionado e preencha os canais de contato."
        ],
        note: "Se aparecer **Cliente já possui escopo**, confira o número. Para corrigir um erro de digitação, escolha **Permanecer neste formulário**. Se o CNPJ estiver certo, use **Abrir escopo existente**.",
        links: [{ target: "sequencias#criacao", label: "Quando o rascunho é criado" }]
      },
      {
        id: "cnaes",
        title: "Preencher o CNAE principal e os secundários",
        text: "Em **Sobre a Empresa**, informe uma atividade principal. Os **CNAEs secundários** são opcionais. Cole uma atividade por linha.",
        bullets: [
          "Com código: cole o código e a descrição como aparecem no cartão CNPJ. **46.23-1-09**, **4623-1/09** e **4623109** representam a mesma atividade. Não é preciso trocar a pontuação. Na consulta automática, a tela usa o formato do cartão.",
          "Sem código: digite a descrição. O aviso permite continuar e o sistema mantém o texto sem atribuir um número.",
          "Se começar pelo código, confira os sete dígitos e acrescente a descrição. Nos secundários, a mensagem indica a linha a corrigir, contando também as linhas em branco."
        ],
        note: "A formatação não confirma se a atividade pertence à empresa. Confira os dados no comprovante de inscrição do CNPJ."
      },
      {
        id: "operacao",
        title: "Definir operações e serviços",
        steps: [
          "Em **Operação**, marque Importação, Exportação ou ambas. Só aparecem as etapas das operações selecionadas.",
          "Em cada operação, revise as informações fiscais e operacionais. Em **Serviços Importação** ou **Serviços Exportação**, informe as condições de cada serviço contratado.",
          "Quando houver preposto, confira o local de entrada ou saída e escolha a tarifa que se aplica ao atendimento."
        ],
        links: [
          {
            target: "prepostos#consulta",
            label: "Como escolher um preposto"
          }
        ]
      },
      {
        id: "financeiro",
        title: "Registrar as condições financeiras",
        text: "Em **Financeiro**, confira a **Preferência de pagamento** para devolução de saldo. Para Transferência, confira os dados bancários e use **Adicionar conta** quando necessário. Para PIX, confira a chave. Registre as exceções nas observações."
      },
      {
        id: "publicar",
        title: "Salvar ou publicar",
        steps: [
          "Em **Anexos (opcional)**, adicione os documentos necessários. Aguarde o término de qualquer envio.",
          "Escolha **Salvar rascunho** para manter o trabalho sem publicar ou **Publicar** na última etapa para disponibilizar a versão. Ambas as ações verificam as pendências do formulário.",
          "Se aparecer uma lista de pendências, clique em uma delas, corrija o campo indicado e repita a ação. Aguarde a confirmação de sucesso."
        ],
        note: "Usar o menu de etapas apenas muda a seção. Antes de sair, confira se o rodapé indica **Salvo**.",
        links: [{ target: "sequencias#publicacao", label: "Por que salvar e publicar são operações separadas" }]
      },
      {
        id: "modelos",
        title: "Criar um template para reutilizar",
        text: "Em **Novo escopo → Novo template**, dê um nome que identifique o cenário, por exemplo, “Importação marítima”. Preencha apenas o que a equipe deve reaproveitar e clique em **Salvar template**. Confira o conteúdo a cada uso. Os arquivos anexados a um cliente não fazem parte do modelo."
      }
    ]
  },
  {
    slug: "consulta",
    title: "Consultar e editar",
    intro: "A visualização reúne a situação, os dados da empresa e as instruções do escopo. Confira o nome e o CNPJ antes de editar ou baixar um documento.",
    sections: [
      {
        id: "secoes",
        title: "Encontrar uma informação",
        bullets: [
          "**Resumo** reúne os principais dados. Em **Dados do cliente** e **Sobre a empresa**, confira contatos e informações cadastrais.",
          "**Tributos** concentra as informações fiscais. **Comercial CASCO** reúne as condições comerciais.",
          "Consulte diretamente **Assessoria especial**, **Seguro internacional**, **Frete internacional**, **Despacho aduaneiro** ou **Frete rodoviário** para conhecer as condições de atendimento.",
          "**Financeiro** mostra as instruções de pagamento. Em **Anexos**, abra os documentos complementares."
        ],
        note: "Nos campos com indicador, verde significa Sim, vermelho significa Não e amarelo significa Caso a caso. Leia também as observações antes de seguir."
      },
      {
        id: "editar",
        title: "Alterar um escopo publicado",
        steps: [
          "Em **Escopos**, abra o registro e selecione **Editar escopo**. Você também pode usar o menu de ações da linha.",
          "Abra a etapa correspondente e revise os campos relacionados. Por exemplo, ao alterar o pagamento para Transferência, confira as contas para devolução.",
          "Avance até a última etapa, selecione **Publicar** e resolva as pendências. Reabra a visualização e confira a versão e os valores."
        ],
        links: [
          {
            target: "duvidas#editar",
            label: "Não encontro o botão Editar"
          },
          {
            target: "sequencias#edicao",
            label: "O que muda ao salvar uma edição"
          }
        ]
      },
      {
        id: "versoes",
        title: "Conferir versões e baixar",
        text: "Clique em **Versão** no cabeçalho para consultar as publicações e identificar autor e data. Em **Baixar**, escolha **Baixar PDF** ou **Baixar Excel (.xlsx)** para o escopo individual. Para investigar quem mudou um campo, consulte o Histórico.",
        links: [
          {
            target: "historico",
            label: "Comparar alterações no Histórico"
          },
          {
            target: "relatorios",
            label: "Exportar uma lista de vários escopos"
          }
        ]
      },
      {
        id: "inativo",
        title: "Inativar ou reativar",
        text: "Um administrador pode escolher **Inativar** nas ações da lista e confirmar. Para retomar, localize o registro em **Inativos** e use **Reativar**. A inativação preserva o vínculo, os responsáveis e as versões. Ela não altera a situação cadastral do cliente.",
        note: "Para interromper um atendimento temporariamente, use a inativação. **Excluir escopo** é uma ação distinta e não pode ser desfeita pelo Histórico."
      }
    ]
  },
  {
    slug: "anexos",
    title: "Anexos",
    intro: "Os anexos complementam as instruções de atendimento. Você pode publicar sem arquivos e adicioná-los depois, se tiver permissão.",
    sections: [
      {
        id: "enviar",
        title: "Enviar um ou vários arquivos",
        steps: [
          "Abra o escopo e selecione a aba **Anexos**. Na criação ou edição, use a última etapa do formulário.",
          "Clique na área de envio ou arraste os arquivos até ela. Confira formatos e limites indicados na tela.",
          "Aguarde a confirmação de cada arquivo. Confira se os documentos aparecem na lista. Se algum falhar, repita apenas o envio pendente."
        ],
        note: "Enquanto houver um envio em andamento, mantenha a página aberta. Sair pode interromper a transferência."
      },
      {
        id: "consultar",
        title: "Consultar e remover",
        text: "Alterne entre lista e galeria. Confira nome, tamanho, autor e data antes de baixar. Para remover, escolha a ação no arquivo correto e confirme. A remoção de anexos não é desfeita pelo histórico de publicação."
      },
      {
        id: "permissao",
        title: "Quando o envio não está disponível",
        text: "Verifique se o escopo está ativo e se o perfil é Comercial ou Admin. A tag Comercial sozinha permite edição individual, mas não a gestão de anexos. Se a área informar indisponibilidade, peça apoio à equipe de TI.",
        links: [
          {
            target: "integracoes#arquivos",
            label: "Como funciona a confirmação de arquivos"
          }
        ]
      }
    ]
  }
];
