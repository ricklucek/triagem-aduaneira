# Anexos de escopos

## Dependência e implantação

Publicar primeiro a API com os endpoints `/scopes/{id}/attachments`, a tabela `scope_attachments` e o bucket privado configurado. O repositório `ricklucek/triagem-aduaneira-api` documenta migration, IAM, CORS, variáveis do workflow e limpeza em `docs/SCOPE_ATTACHMENTS.md`.

O front não contém nome de bucket ou chaves de serviço. A API retorna os limites e `can_manage`, aplicando os perfis Comercial/Admin e a visibilidade do escopo. A ausência de configuração do bucket desabilita o envio sem tornar anexos obrigatórios no formulário.

## Interface

- Última etapa do formulário: **Anexos (opcional)**. Drag/drop ou seleção múltipla, progresso por arquivo e até três uploads simultâneos. Sem anexos é possível publicar normalmente. Templates não incluem arquivos de clientes.
- Durante envios a navegação entre etapas e a publicação ficam bloqueadas; fechar/recarregar o navegador apresenta o aviso padrão. Sair por outra navegação interrompe os uploads em andamento, que não aparecem como anexos confirmados.
- Erros ficam por arquivo, com ação de repetir/cancelar. Uma falha na confirmação repete somente a confirmação, mantendo os arquivos já enviados. Uploads são independentes do JSON e das versões de publicação.
- Consulta: aba **Anexos**, lista/galeria, ícones por extensão (incluindo XML), tamanho, autor, data, download e remoção com confirmação. Miniaturas são apenas de imagens e usam URLs temporárias. O formato XML é informado pela API como `application/xml` e aceito pelo seletor de arquivos quando habilitado no servidor.
- Escopo publicado: na aba **Anexos**, clique na área de envio ou arraste os arquivos até ela. A lista atualiza ao concluir o lote. A fila mantém somente falhas que precisam de atenção.
- Escopo inativo: sem envio/remoção, respeitando a capacidade retornada pela API. Outros perfis não recebem botões de manutenção.
- PDF/Excel gerados a partir do formulário não incorporam os arquivos anexados; os anexos são baixados individualmente na nova aba.

## Testes

```bash
npm run test:attachments
npm run build
```

Os testes de componentes usam Vitest, Testing Library e JSDOM, com API/armazenamento simulados. Cobrem seleção múltipla, drag/drop, repetição de falhas, confirmação sem reenvio, permissões, galeria, exclusão com confirmação e o transporte multipart sem JWT.

O navegador deve enviar diretamente o multipart à URL retornada pelo GCS, sem passar pelo cliente autenticado da API. A assinatura, os campos da política e o arquivo são enviados como formulário; Content-Type multipart e boundary ficam a cargo do navegador.

Antes da produção, testar com a API/GCS reais no domínio autorizado em ambos os CORS: upload múltiplo e parcial, nomes acentuados, PDF/Excel/imagens, download/remoção, perfis de consulta e escopos inativos. Testes de DOM não substituem essa validação.
