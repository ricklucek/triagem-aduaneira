# Manual público de Gestão de Escopos

O acesso pelo login abre /documentacao em outra aba. A página inicial e os artigos são estáticos e usam o mesmo tema da aplicação. Não dependem da sessão nem consultam a API.

## Como atualizar

1. Altere o artigo em app/documentacao/_content. Use o tipo Topic, com um slug estável e um id estável por seção. O primeiro item de start é a página inicial. Os grupos e a ordem de leitura ficam em index.ts.
2. Use **negrito** para controles da interface, steps para sequências, bullets para alternativas e note para uma ressalva. Os links internos aceitam slug ou slug#secao. Novos tópicos usam o ícone padrão ou um ícone associado ao slug em Navigation.tsx.
3. A busca e os índices são gerados a partir do conteúdo. Para mudanças de fluxo, atualize o manual no mesmo PR do produto. Preserve links já compartilhados.
4. Rode npm run test:attachments e npm run build. Confira /login e os links diretos do manual no celular e no computador, sem sessão.

## Como revisar os diagramas

- Modelo de dados (/documentacao/dados#relacoes): confira as entidades, nulabilidade das chaves, unicidade e comportamento após exclusão nos modelos e nas migrações. Atualize os campos, as cardinalidades e a descrição de cada relação em _components/TechnicalDiagrams.tsx, além da explicação em _content/reference.ts.
- Sequências (/documentacao/sequencias): compare o formulário de criação, ScopeWizard, o cliente HTTP e os métodos de criação, edição e publicação da API. Confira o que é validado, onde a transação termina e o que permanece salvo em caso de erro. Edite as mensagens e o texto em _content/sequences.ts. As mesmas mensagens geram setas, descrição em texto e termos de busca.
- Use rótulos curtos. Confira os desenhos nos dois temas e em largura reduzida, inclusive a leitura por teclado. Preserve as âncoras de criação, edição e publicação ao atualizar os passos.

## Limite editorial

Trate todo o texto como público. Use somente cenários fictícios. Restrinja a referência técnica a conceitos, responsabilidades e comportamento observável. Não publique dados operacionais, imagens com cadastros reais, instruções de implantação, identificadores de infraestrutura ou segredos.

## Critério de revisão por PR

O check **Revisão do manual** roda em PRs para a main. Mudanças de fluxo, campo, permissão, validação, armazenamento ou tecnologia exigem revisar tanto o passo a passo quanto a referência técnica. O revisor deve comparar o comportamento novo com o trecho indicado.

- Site: atualize o artigo correspondente em app/documentacao/_content no mesmo PR. Alterar apenas o índice, tipos, testes ou layout não comprova atualização de conteúdo.
- API: abra um PR no site com a atualização. Registre na descrição do PR da API uma linha no formato `Manual: https://github.com/ricklucek/triagem-aduaneira/pull/NUMERO`, substituindo NUMERO pelo número real. O check exige que esse PR tenha alterado um artigo e já esteja integrado à main do site. Se o recurso ainda não estiver disponível, identifique isso no texto. Rode o check novamente após o merge do manual.
- Sem efeito no conteúdo: justifique na descrição em uma linha iniciada por `Sem impacto no manual:` e pelo menos 24 caracteres de motivo. Exemplo: `Sem impacto no manual: refatoração do cálculo sem mudar o resultado ou os dados persistidos.`
- PRs restritos a testes ou documentação não exigem justificativa. O check avalia arquivos e a declaração do autor, não se a explicação é correta. Rejeite referências sem relação com a mudança.

Para impedir que um PR seja integrado com falha, configure na proteção da main os requisitos de PR e de aprovação do check **Revisão do manual**. O workflow sozinho apenas informa o resultado.
