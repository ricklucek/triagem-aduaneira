# Manual público de Gestão de Escopos

O acesso pelo login abre /documentacao em outra aba. A página inicial e os artigos são estáticos e usam o mesmo tema da aplicação. Não dependem da sessão nem consultam a API.

## Como atualizar

1. Altere o artigo em app/documentacao/_content. Use o tipo Topic, com um slug estável e um id estável por seção. O primeiro item de start é a página inicial. Os grupos e a ordem de leitura ficam em index.ts.
2. Use **negrito** para controles da interface, steps para sequências, bullets para alternativas e note para uma ressalva. Os links internos aceitam slug ou slug#secao. Novos tópicos usam o ícone padrão ou um ícone associado ao slug em Navigation.tsx.
3. A busca e os índices são gerados a partir do conteúdo. Para mudanças de fluxo, atualize o manual no mesmo PR do produto. Preserve links já compartilhados.
4. Rode npm run test:attachments e npm run build. Confira /login e os links diretos do manual no celular e no computador, sem sessão.

## Limite editorial

Trate todo o texto como público. Use somente cenários fictícios. Restrinja a referência técnica a conceitos, responsabilidades e comportamento observável. Não publique dados operacionais, imagens com cadastros reais, instruções de implantação, identificadores de infraestrutura ou segredos.
