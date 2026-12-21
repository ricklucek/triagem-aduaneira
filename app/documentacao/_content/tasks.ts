import type { Topic } from "./types";

export const tasks: Topic[] = [
  {
    slug: "relatorios",
    title: "Filtros e relatórios",
    intro: "Use a lista de Clientes para obter uma linha por empresa ou a lista de Escopos para trabalhar com as condições de atendimento.",
    sections: [
      {
        id: "transferencia",
        title: "Clientes com pagamento por transferência",
        steps: [
          "Em **Clientes**, deixe a busca vazia e limpe os filtros anteriores. Abra **Opções da tabela** (•••) e escolha **Filtros**.",
          "Em **Preferência de pagamento**, selecione **Transferência**. Se a solicitação incluir apenas escopos vigentes, selecione também **Publicado** em **Situação do escopo**.",
          "Clique em **Aplicar filtros** e confira o total. Em **Colunas**, inclua **Pagamento** se quiser conferir os valores antes de exportar.",
          "Selecione **Exportar Excel**. Escolha **Todos os resultados** e confira a quantidade, inclusive das outras páginas. Em **Campos da planilha**, escolha as colunas desejadas e clique em **Baixar Excel**."
        ],
        note: "O filtro usa a preferência cadastrada em Financeiro. Transferência, por si só, não comprova autorização de débito automático."
      },
      {
        id: "visoes",
        title: "Reutilizar uma consulta",
        steps: [
          "Ajuste busca, filtros, colunas e ordenação. Abra **Opções da tabela → Salvar visão** e dê um nome, por exemplo, “Clientes com transferência”.",
          "Na próxima consulta, abra **Visões salvas** no mesmo menu e escolha o nome da visão.",
          "Em **Opções da tabela → Configurações**, selecione a visão de entrada, renomeie ou exclua uma visão. Use **Visão padrão** para recomeçar."
        ],
        note: "Uma visão guarda os critérios. Se o cadastro mudar, os resultados da próxima consulta também podem mudar."
      },
      {
        id: "selecao",
        title: "Baixar apenas algumas linhas",
        text: "Marque os registros desejados e confira o contador. Ao exportar, escolha **Somente selecionados**. Use **Colunas da tabela** para reproduzir a seleção de campos da tela ou **Todas as colunas disponíveis** para ampliar a planilha.",
        links: [
          {
            target: "consulta#versoes",
            label: "Baixar um escopo individual"
          }
        ]
      }
    ]
  },
  {
    slug: "alteracao-em-massa",
    title: "Alteração em massa",
    intro: "Reatribua uma carteira de escopos publicados a outra pessoa. A prévia permite revisar o impacto antes de confirmar a mudança.",
    sections: [
      {
        id: "selecionar",
        title: "Delimitar a carteira",
        steps: [
          "Em **Escopos** ou **Meus escopos**, escolha **Alteração em massa** nas opções da tabela ou marque as linhas e use **Alterar em massa**.",
          "Combine a pesquisa com os filtros de responsável comercial, analista DA ou analista AE. Confira a seleção acumulada entre páginas.",
          "Em **Campo a substituir**, escolha o vínculo e, para analistas, confira se a operação é importação ou exportação. Busque o novo responsável por nome ou e-mail."
        ],
        note: "O destino precisa estar ativo e ter a tag do campo. Em uma atribuição de analistas, a pessoa escolhida substitui todos os analistas daquele campo."
      },
      {
        id: "revisar",
        title: "Revisar e confirmar",
        steps: [
          "Selecione **Revisar impactos** e compare os valores de antes e depois. Rascunhos e inativos não entram na alteração.",
          "Confira os ignorados. Um registro pode já ter a pessoa escolhida ou não incluir a operação selecionada.",
          "Confirme o campo, o destino e a quantidade. Digite **ALTERAR**, aplique e aguarde o resultado."
        ]
      },
      {
        id: "interrupcao",
        title: "Tratar uma interrupção",
        text: "Diferencie os registros atualizados, os que ficaram sem confirmação e os que não foram enviados. Consulte o Histórico antes de repetir a operação. Faça uma nova prévia só do que ainda precisa ser alterado.",
        links: [
          {
            target: "historico#reverter",
            label: "Quando uma alteração pode ser revertida?"
          }
        ]
      }
    ]
  },
  {
    slug: "historico",
    title: "Histórico",
    intro: "Use o Histórico para investigar uma mudança. Para ver apenas as publicações de um escopo, use o número da versão na própria visualização.",
    sections: [
      {
        id: "pesquisa",
        title: "Localizar e comparar eventos",
        steps: [
          "Abra **Histórico** e pesquise por cliente, ação ou autor.",
          "Em **Filtros**, escolha o intervalo e a ação. Confira se a data inicial não ultrapassa a final e clique em **Aplicar filtros**.",
          "Abra o evento. Compare o valor anterior e o novo, confira o autor e use **Ver escopo** quando o registro estiver disponível."
        ],
        note: "Usuários comuns consultam eventos dos escopos a que têm acesso. Administradores também podem consultar mudanças de usuários e tags."
      },
      {
        id: "reverter",
        title: "Reverter uma edição elegível",
        text: "Um administrador pode reverter edições individuais ou em massa elegíveis. O sistema preserva alterações posteriores e não desfaz exclusões, criações ou publicações por esse caminho.",
        steps: [
          "Abra o evento original e confira os campos e registros elegíveis para reversão.",
          "Apenas se o resultado estiver correto, digite **REVERTER** e escolha **Reverter elegíveis**.",
          "Confira o novo evento no Histórico. A reversão mantém o registro da ação original e gera uma nova versão para os publicados."
        ]
      }
    ]
  }
];
