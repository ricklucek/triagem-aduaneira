import type { Topic } from "./types";

export const sequences: Topic = {
  slug: "sequencias",
  title: "Diagramas de sequência",
  intro: "Siga as setas de cima para baixo. As linhas contínuas mostram pedidos e as tracejadas, respostas. Os diagramas destacam o caminho de sucesso no formulário individual, sem as consultas auxiliares da tela.",
  sections: [
    {
      id: "criacao",
      title: "Criação de um escopo",
      text: "O rascunho já existe quando a primeira etapa abre. A escolha entre começar em branco e usar um modelo determina o conteúdo inicial.",
      sequence: [
        ["Pessoa", "Interface", "Em branco ou modelo"],
        ["Interface", "API", "POST /scopes"],
        ["API", "PostgreSQL", "Cliente, se indicado"],
        ["PostgreSQL", "API", "Vínculo disponível"],
        ["API", "PostgreSQL", "Rascunho e evento"],
        ["PostgreSQL", "API", "Confirma a criação"],
        ["API", "Interface", "201 · ID do escopo"],
        ["Interface", "Pessoa", "Abre o formulário"]
      ],
      bullets: [
        "**Acesso:** a API exige perfil Administrador ou Comercial. A tag Comercial, sozinha, não permite criar.",
        "**Cliente:** se a criação partir de um cadastro, a API usa seus dados e verifica o vínculo. Um rascunho em branco pode começar sem cliente.",
        "**Resultado:** a API registra o autor e a criação. O contador começa em 1, mas ainda não existe uma cópia publicada no histórico de versões."
      ],
      note: "Se a API detectar que o cliente já tem escopo, responde 409. Abra o registro existente em vez de iniciar outro para a mesma empresa.",
      links: [
        { target: "novo-escopo#empresa", label: "Iniciar o preenchimento" },
        { target: "dados#relacoes", label: "Consultar os vínculos no DER" }
      ]
    },
    {
      id: "edicao",
      title: "Edição de um escopo",
      text: "Ao abrir a edição, a tela carrega o conteúdo de trabalho. Neste exemplo, a pessoa troca o responsável e escolhe **Salvar rascunho**.",
      sequence: [
        ["Pessoa", "Interface", "Abre a edição"],
        ["Interface", "API", "GET /scopes/{id}"],
        ["API", "PostgreSQL", "Consulta o escopo"],
        ["PostgreSQL", "API", "Dados do registro"],
        ["API", "Interface", "200 · Formulário"],
        ["Interface", "Pessoa", "Exibe os campos"],
        ["Pessoa", "Interface", "Altera e salva"],
        ["Interface", "API", "PUT /scopes/{id}"],
        ["API", "PostgreSQL", "Lê e bloqueia a linha"],
        ["PostgreSQL", "API", "Escopo atual"],
        ["API", "PostgreSQL", "Dados e vínculos"],
        ["PostgreSQL", "API", "Confirma a edição"],
        ["API", "Interface", "200 · Escopo salvo"],
        ["Interface", "Pessoa", "Confirma a edição"]
      ],
      bullets: [
        "**Antes do envio:** Próximo valida a etapa atual e salva antes de avançar. Salvar rascunho verifica o formulário completo. Se a validação falhar, a tela aponta as pendências e não envia o PUT.",
        "**Na API:** a consulta respeita a organização e a visibilidade. Ao gravar, a API bloqueia a linha durante a transação, verifica a permissão e a situação, normaliza os dados e confere o cliente pelo CNPJ.",
        "**No banco:** a API grava o formulário e o evento de edição na mesma transação em que atualiza a equipe, os serviços e os prepostos. O novo responsável passa a constar na atribuição. O número e a cópia da última publicação não mudam."
      ],
      note: "A API recusa a edição sem permissão (403) ou em escopo inativo (409). Se houver conflito de cliente, cancela a gravação em andamento.",
      links: [
        { target: "perfis#edicao", label: "Conferir o acesso por perfil e tag" },
        { target: "validacao-api#respostas", label: "Interpretar uma recusa da API" }
      ]
    },
    {
      id: "publicacao",
      title: "Publicação de um escopo",
      text: "Um clique em **Publicar** inicia duas gravações. A interface só pede a publicação depois de validar o formulário e concluir o salvamento da edição.",
      sequence: [
        ["Pessoa", "Interface", "Clica em Publicar"],
        ["Interface", "API", "PUT /scopes/{id}"],
        ["API", "PostgreSQL", "Salva a edição"],
        ["PostgreSQL", "API", "Confirma a edição"],
        ["API", "Interface", "200 · Dados salvos"],
        ["Interface", "API", "POST /scopes/{id}/publish"],
        ["API", "PostgreSQL", "Relê e bloqueia"],
        ["PostgreSQL", "API", "Conteúdo salvo"],
        ["API", "PostgreSQL", "Versão e evento"],
        ["PostgreSQL", "API", "Confirma a versão"],
        ["API", "Interface", "200 · Publicado"],
        ["Interface", "Pessoa", "Volta à lista"]
      ],
      bullets: [
        "**Primeira gravação:** o PUT segue o fluxo de edição. Se essa etapa falhar, a interface não solicita a publicação.",
        "**Segunda gravação:** o POST não reenvia o formulário. A API verifica o acesso e a situação de novo, usa o conteúdo salvo no momento da leitura e sincroniza os vínculos.",
        "**Resultado:** a API atualiza a situação, a data e a cópia publicada, incrementa o número e registra a versão com autoria e o evento na mesma transação."
      ],
      note: "Exemplo: se a edição foi salva e a publicação foi recusada, a versão 3 continua vigente. Se a resposta se perdeu, confira as versões e o Histórico antes de repetir: a versão 4 já pode ter sido criada.",
      links: [
        { target: "dados#versoes", label: "Distinguir versão e evento de auditoria" },
        { target: "consulta#versoes", label: "Conferir a publicação no sistema" }
      ]
    }
  ]
};
