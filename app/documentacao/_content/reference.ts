import { sequences } from "./sequences";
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
    title: "Arquitetura e tecnologias",
    intro: "Ao clicar em Publicar, você usa três partes da plataforma: a tela que confere o formulário, a API que aplica as regras e o banco que registra a versão.",
    sections: [
      {
        id: "componentes",
        title: "Como as partes se conectam",
        diagram: "architecture",
        text: "A interface envia requisições HTTP à API e recebe dados em JSON. Em um envio de anexo, a API autoriza a transferência e confere o arquivo antes de disponibilizá-lo. O desenho mostra as responsabilidades de cada parte."
      },
      {
        id: "tecnologias",
        title: "Qual é o papel de cada tecnologia?",
        bullets: [
          "**Next.js, React e TypeScript** organizam as páginas, os componentes e os tipos de dados da interface. O site é publicado na Vercel. A documentação usa páginas estáticas e pode ser lida sem consultar a API.",
          "**Tailwind CSS** define a apresentação da interface. O **Zod** confere os valores do formulário em tempo de execução, inclusive as condições que dependem da operação escolhida.",
          "**Python e Flask** recebem as requisições da aplicação no Cloud Run. O **Marshmallow** interpreta e valida parâmetros em rotas como a listagem de escopos e organiza respostas da API.",
          "**SQLAlchemy** representa os registros e seus vínculos em Python e agrupa gravações em transações. O **PostgreSQL** gerenciado pelo Supabase armazena os dados. Um pool de conexões permite reutilizar conexões com o banco.",
          "**Google Cloud Storage** guarda os arquivos em armazenamento privado. O banco mantém as informações que ligam cada anexo ao escopo."
        ]
      },
      {
        id: "publicacao",
        title: "O que acontece ao publicar",
        text: "Imagine que um escopo esteja na versão 3 e que a equipe troque o responsável comercial.",
        steps: [
          "**Conferir.** O formulário verifica as etapas aplicáveis. Se houver uma pendência, mostra o campo que precisa de correção.",
          "**Salvar.** A API recebe os dados, confere o acesso e atualiza o conteúdo em edição, os vínculos e a auditoria. O número da publicação continua 3.",
          "**Publicar.** Em uma segunda requisição, a API lê o conteúdo salvo, atualiza a cópia publicada, registra a versão 4 e o evento de publicação. O banco confirma essas gravações em conjunto."
        ],
        note: "Se o salvamento foi confirmado e a publicação falhou, a edição pode estar salva sem uma nova versão. Se a resposta se perdeu, consulte o número da versão e o Histórico antes de repetir.",
        links: [
          { target: "sequencias#publicacao", label: "Ver o diagrama de sequência da publicação" },
          { target: "dados#versoes", label: "Comparar conteúdo em edição, versão e histórico" }
        ]
      },
      {
        id: "permissoes",
        title: "Onde o acesso é verificado",
        text: "A interface mostra os comandos disponíveis para o registro. A API confere novamente as permissões ao receber uma alteração. Uma pessoa com a tag Comercial pode editar um publicado sem receber, por isso, permissão para gerenciar anexos.",
        links: [
          { target: "validacao-api#identidade", label: "Como a API verifica a identidade e a autorização" },
          { target: "perfis#edicao", label: "Regras de edição por perfil e tag" }
        ]
      }
    ]
  },
  {
    slug: "validacao-api",
    title: "Validação de dados na API",
    intro: "Um campo preenchido corretamente ainda pode entrar em conflito com outro cadastro. A interface, a API e o banco respondem a perguntas diferentes.",
    sections: [
      {
        id: "formulario",
        title: "O formulário está completo?",
        text: "Ao clicar em Próximo, o formulário valida a etapa atual. Salvar rascunho e Publicar verificam o conjunto de etapas aplicáveis. O Zod identifica os campos com problema e a interface conduz a pessoa à seção correspondente.",
        note: "Exemplo: sem operação selecionada, o formulário pede ao menos uma opção. Se a empresa só importa, os campos exclusivos de exportação não entram na validação completa."
      },
      {
        id: "identidade",
        title: "Quem fez a solicitação?",
        text: "Após o login, a plataforma usa um token de acesso no formato JWT para identificar a sessão. A API verifica a validade do token e se a conta continua ativa. Quando a sessão permite renovação, a interface pode obter um novo token de acesso sem pedir a senha novamente.",
        bullets: [
          "**Autenticação** identifica quem fez a requisição. **Autorização** determina se essa pessoa pode executar a ação para aquele escopo.",
          "Na edição individual, a API limita a consulta à organização e aos registros visíveis, confere a permissão de edição e impede mudanças em inativos. Um rascunho de outro autor não se torna editável só pela tag Comercial."
        ]
      },
      {
        id: "regras",
        title: "Quais dados a API verifica?",
        bullets: [
          "**Consultas:** na listagem de escopos, o Marshmallow verifica, entre outros parâmetros, a situação permitida, o tamanho da página e o ponto de início dos resultados.",
          "**Gravação:** o serviço combina o JSON recebido com a estrutura padrão do formulário e as configurações da organização. A interface formata o CNAE antes de enviá-lo. A API padroniza os códigos reconhecidos, preserva descrições sem código e trata o CNPJ sem a máscara para localizar a empresa.",
          "**Vínculos:** antes de associar o cliente, o serviço verifica se já existe outro escopo para a mesma empresa. Na alteração em massa, confere também a função da pessoa de destino e a compatibilidade da operação."
        ],
        note: "Normalizar um dado não comprova que ele é verdadeiro. Remover a máscara de um CNPJ, consultar o cadastro público e verificar se há escopo vinculado são três operações diferentes. As verificações de preenchimento do formulário e as da API não são idênticas."
      },
      {
        id: "respostas",
        title: "Como interpretar uma recusa",
        text: "Considere a mensagem junto com o código HTTP. Estes são exemplos de situações, não uma lista de todos os erros possíveis.",
        bullets: [
          "**400 · Dados inválidos.** Um parâmetro não atende à regra esperada, como uma situação inexistente na consulta. Revise os filtros.",
          "**401 · Sessão inválida.** Se a renovação não resolver, entre novamente com a conta da plataforma.",
          "**403 · Ação não permitida.** Confira o perfil, a tag e a ação solicitada. Fazer login de novo não concede uma permissão ausente.",
          "**409 · Conflito.** Se o cliente já tiver escopo, abra o existente. Se o escopo estiver inativo, solicite a reativação ao administrador."
        ],
        links: [
          { target: "duvidas#editar", label: "O que verificar quando o botão Editar não aparece" },
          { target: "dados#consistencia", label: "Como o banco evita vínculos duplicados" }
        ]
      }
    ]
  },
  {
    slug: "dados",
    title: "Modelo de dados",
    intro: "No PostgreSQL, a plataforma combina registros relacionados e documentos JSON. Cada representação facilita uma tarefa diferente: consultar uma carteira, reconstruir um formulário ou conferir uma publicação.",
    sections: [
      {
        id: "relacoes",
        title: "DER · Diagrama entidade-relacionamento",
        diagram: "data",
        text: "O diagrama mostra as relações principais do escopo. Leia o número junto de cada entidade: **1** significa exatamente um, **0..1** significa nenhum ou um e **0..N**, nenhum ou vários. **PK** identifica o registro e **FK** faz referência a outro registro.",
        bullets: [
          "**Cliente e escopo:** um cliente pode não ter escopo e um rascunho pode começar sem cliente. Quando existe, o vínculo é exclusivo nos dois sentidos.",
          "**Versões e anexos:** cada versão pertence a um escopo. O arquivo se vincula ao escopo, não a uma versão. Se o escopo for excluído, o registro do anexo pode ficar sem vínculo até a remoção do arquivo.",
          "**Equipe:** o autor, o responsável comercial e os analistas podem ser pessoas diferentes. Os vínculos registram a função e permitem localizar a carteira de cada pessoa.",
          "**Serviços:** o catálogo identifica tipos de serviço. Os registros vinculados ao escopo indicam quais estão habilitados e guardam condições específicas.",
          "**Prepostos:** os atendimentos se relacionam a localidades, tarifas e credenciados. O desenho omite esses detalhes e os campos de auditoria para destacar os vínculos do formulário."
        ],
        links: [{ target: "sequencias", label: "Acompanhar as gravações nos diagramas de sequência" }]
      },
      {
        id: "json",
        title: "Por que guardar também o formulário em JSON?",
        text: "Um escopo de importação pode ter blocos diferentes de um escopo de exportação. O JSON conserva essa estrutura, incluindo listas, observações e campos condicionais. Já as relações permitem consultar pessoas e serviços sem reconstruir cada formulário.",
        note: "Exemplo: ao substituir o responsável comercial, a API atualiza a informação no formulário e sincroniza os vínculos usados nas consultas. Um vínculo de atribuição que deixou de valer pode ser marcado como inativo."
      },
      {
        id: "consistencia",
        title: "Como o banco evita duplicidades",
        bullets: [
          "**Unicidade:** dentro de uma organização, o mesmo CNPJ não pode identificar dois cadastros. Um cliente não pode estar ligado a dois escopos, mesmo que um deles esteja inativo.",
          "**Chaves estrangeiras:** relacionam registros pelos identificadores. É assim que a versão aponta para o escopo ao qual pertence. O número da versão é único dentro daquele escopo.",
          "**Transações:** na edição individual, a API bloqueia a linha do escopo enquanto processa a gravação. Se identificar outro escopo para o cliente, cancela a transação em andamento. A operação anterior já confirmada permanece válida."
        ],
        links: [
          { target: "validacao-api#regras", label: "Onde a API verifica as regras de vínculo" }
        ]
      },
      {
        id: "versoes",
        title: "Rascunho, versão e evento",
        bullets: [
          "**Conteúdo em edição:** o formulário salvo pode mudar antes da próxima publicação, inclusive em um escopo que já está publicado.",
          "**Cópia publicada:** reúne os dados da publicação vigente. O histórico de versões conserva cópias numeradas com a autoria e a data.",
          "**Evento de auditoria:** identifica uma ação, o momento e o autor. Nas edições, permite comparar os valores anteriores e posteriores. Uma inativação gera um evento sem criar uma nova publicação."
        ],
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
  sequences,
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
          "A API compara o tamanho e o tipo recebidos com o envio autorizado. Para formatos como PDF e PNG, confere os bytes iniciais. No caso do XML, analisa a estrutura do documento inteiro.",
          "Depois da confirmação, o arquivo fica disponível. O banco guarda a referência, o nome, o tamanho e o vínculo com o escopo. O conteúdo do arquivo fica no armazenamento privado."
        ],
        note: "Um XML com estrutura válida não equivale a uma nota fiscal validada. A conferência do anexo não verifica o leiaute fiscal nem a autorização do documento.",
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
        text: "A interface usa **jsPDF** para gerar PDFs e **ExcelJS** para montar as planilhas. O PDF individual organiza as informações de um escopo para leitura. A planilha individual permite consultar os campos desse registro. A exportação de listas reúne o conjunto filtrado ou selecionado. Os arquivos baixados refletem o momento da geração; uma edição posterior exige nova exportação.",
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
