import type { Topic } from "./types";

export const reference: Topic[] = [
  {
    slug: "duvidas",
    title: "Dúvidas frequentes",
    intro: "Identifique o que aparece na tela e siga a verificação indicada antes de repetir uma operação.",
    sections: [
      {
        id: "editar",
        title: "Por que o botão Editar não aparece?",
        text: "Confira se o escopo está publicado, em rascunho ou inativo. Em rascunhos de outra pessoa, só administradores têm acesso à edição. Inativos precisam de reativação. Em um publicado, recarregue a tela e peça ao administrador para conferir o perfil ou a tag Comercial de sistema. Mudar apenas o setor não libera edição.",
        links: [
          {
            target: "perfis#edicao",
            label: "Habilitar a edição para o perfil Operação"
          }
        ]
      },
      {
        id: "duplicado",
        title: "O CNPJ já tem escopo. E agora?",
        text: "Confira os caracteres do CNPJ. Se pertencer à empresa correta, use **Abrir escopo existente**. Se o registro não aparecer na lista, limpe os filtros e peça ao administrador para verificar rascunhos ou inativos. Não cadastre outra empresa para contornar o vínculo."
      },
      {
        id: "etapa",
        title: "Por que não vejo Serviços Exportação?",
        text: "Volte a **Operação** e confira se Exportação está marcada. A seleção determina as etapas disponíveis. Se a publicação ficar pendente, abra a lista de erros e selecione o campo apontado.",
        links: [
          {
            target: "novo-escopo#operacao",
            label: "Conferir as etapas da criação"
          }
        ]
      },
      {
        id: "resultados",
        title: "Por que o total do Excel é diferente?",
        text: "Confira a visão salva, o filtro de situação e o intervalo de atualização. **Todos os resultados** inclui as demais páginas filtradas; **Somente selecionados** considera as linhas marcadas. Confira também se você abriu Escopos ou Meus escopos."
      },
      {
        id: "ajuda",
        title: "O problema continua?",
        text: "Anote a tela, a ação realizada, a mensagem exibida e o horário. Encaminhe esses detalhes ao responsável pelo suporte da empresa. Oculte dados pessoais, valores, documentos e credenciais de qualquer imagem enviada."
      }
    ]
  },
  {
    slug: "arquitetura",
    title: "Arquitetura",
    intro: "A plataforma separa a interface que a equipe usa, as regras de negócio e a guarda das informações. O manual é público e funciona sem consultar dados da operação.",
    sections: [
      {
        id: "componentes",
        title: "Como as partes se conectam",
        diagram: "architecture",
        bullets: [
          "**Interface web:** apresenta páginas, validações do formulário, filtros, indicadores e relatórios.",
          "**API:** identifica a pessoa, verifica o acesso à operação solicitada e aplica regras como o vínculo único entre cliente e escopo.",
          "**Banco relacional:** mantém cadastros, vínculos, versões, referências de arquivos e histórico.",
          "**Armazenamento de arquivos:** mantém os documentos separados do conteúdo do formulário."
        ]
      },
      {
        id: "publicacao",
        title: "O que acontece ao publicar",
        steps: [
          "A interface verifica as etapas e indica os campos que precisam de correção.",
          "Ao receber os dados, a API verifica o acesso e a consistência do cadastro. Salvar as edições e publicar são ações distintas.",
          "Ao publicar, o sistema registra uma versão. A visualização permite conferir o número e a data da publicação."
        ],
        note: "Uma mensagem de falha após salvar não confirma que a publicação foi concluída. Confira a versão antes de repetir a ação."
      },
      {
        id: "permissoes",
        title: "Onde o acesso é verificado",
        text: "A disponibilidade dos comandos na tela depende do perfil, das tags e do estado do registro. O serviço verifica a autorização de cada operação. Um link para uma página não transfere a permissão de quem o enviou.",
        links: [
          {
            target: "perfis#edicao",
            label: "Regras de edição por perfil e tag"
          },
          {
            target: "dados#versoes",
            label: "Diferença entre versão e evento"
          }
        ]
      }
    ]
  },
  {
    slug: "dados",
    title: "Modelo de dados",
    intro: "O cliente identifica a empresa. O escopo reúne as condições de atendimento e conecta a empresa à equipe, aos serviços e aos documentos.",
    sections: [
      {
        id: "relacoes",
        title: "Cadastros e vínculos",
        bullets: [
          "**Cliente e escopo:** um cliente pode estar sem escopo ou ter um único escopo vinculado. Inativar não libera o vínculo.",
          "**Escopo e operações:** importação e exportação podem coexistir. Cada operação tem seus serviços e atribuições.",
          "**Equipe:** quem criou, quem responde comercialmente e quem atua como analista podem ser pessoas diferentes.",
          "**Prepostos:** as localidades organizam os atendimentos, as tarifas e os vínculos com credenciados."
        ]
      },
      {
        id: "versoes",
        title: "Rascunho, versão e evento",
        text: "O rascunho representa o trabalho de edição. A versão identifica uma publicação ou uma atualização versionada. Um evento explica uma ação no tempo: quem fez, quando e o que mudou. Uma inativação gera histórico sem criar uma nova publicação.",
        note: "Os anexos pertencem ao escopo atual. Consultar uma versão antiga não reconstrói a lista de arquivos daquela data."
      },
      {
        id: "contagem",
        title: "Conferir números entre visões",
        text: "Compare as mesmas unidades: empresas na lista de clientes, escopos na lista de escopos e presença de serviços no gráfico. Iguale filtros, vínculos e datas antes de comparar. Um atendimento com dois serviços conta uma vez em cada serviço.",
        links: [
          {
            target: "painel#datas",
            label: "Conferir criação e atualização"
          },
          {
            target: "historico#pesquisa",
            label: "Localizar eventos no Histórico"
          }
        ]
      }
    ]
  },
  {
    slug: "integracoes",
    title: "Integrações e arquivos",
    intro: "Estes fluxos explicam de onde vêm as informações e como verificar se uma troca de dados foi concluída.",
    sections: [
      {
        id: "cadastro",
        title: "Consulta de CNPJ",
        text: "Ao preencher o CNPJ, o formulário verifica se já existe um vínculo e pode consultar dados cadastrais públicos. As verificações têm objetivos diferentes: uma consulta pública indisponível não significa que o cliente esteja ausente da plataforma.",
        note: "Confira o cadastro retornado antes de prosseguir. Se houver conflito de vínculo, abra o escopo existente."
      },
      {
        id: "arquivos",
        title: "Confirmação de arquivos",
        steps: [
          "A plataforma confere se o usuário pode enviar arquivos e quais limites se aplicam ao escopo.",
          "O documento é transferido para armazenamento privado. A transferência ainda precisa ser confirmada.",
          "Após a confirmação, o documento aparece na lista de anexos do escopo. Se a tela indicar falha, use a opção de repetir no arquivo afetado e confira a lista antes de reenviar."
        ],
        links: [
          {
            target: "anexos",
            label: "Enviar e conferir anexos"
          }
        ]
      },
      {
        id: "exportacao",
        title: "Saída em PDF e Excel",
        text: "O PDF individual organiza as informações de um escopo para leitura. A planilha individual permite consultar os campos desse registro. A exportação de listas reúne o conjunto filtrado ou selecionado. Os arquivos baixados refletem o momento da geração; uma edição posterior exige nova exportação.",
        links: [
          {
            target: "relatorios#transferencia",
            label: "Exemplo de relatório com filtros"
          }
        ]
      }
    ]
  }
];
