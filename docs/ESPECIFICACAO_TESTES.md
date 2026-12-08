# Especificação de Requisitos e Casos de Teste

Este documento reúne os requisitos funcionais (RF-01 a RF-15) e os casos de teste manuais (CT-001 a CT-019) usados como base para a automação e para a tabela de rastreabilidade.

## 1. Requisitos funcionais

### Upload e ingestão de documentos

- RF-01: Aceitar o envio de um ou mais arquivos PDF por requisição.
- RF-02: Limitar o envio a no máximo 5 arquivos por requisição, retornando HTTP 400 se passar do limite.
- RF-03: Validar o tamanho de cada arquivo, aceitando apenas arquivos menores que 10 MB e retornando erro quando passar disso.
- RF-04: Rejeitar arquivos cujo tipo MIME não seja `application/pdf`.
- RF-05: Rejeitar requisições de ingestão enviadas sem arquivos.
- RF-06: Extrair o texto de PDFs válidos e associar os metadados do arquivo aos trechos gerados.
- RF-07: Tratar erros de leitura em PDFs corrompidos: avisar a falha no lote misto e retornar HTTP 500 se todos os arquivos falharem.
- RF-08: Retornar HTTP 200 quando o processamento der certo e salvar os documentos extraídos na base.
- RF-09: Fazer validações básicas na interface (como tipo de arquivo e campo vazio) sem mandar requisições inválidas para a API.
- RF-10: Mostrar feedback visual na tela após o upload (aviso de sucesso e prévia do documento).

### Chat e roteamento

- RF-11: Exigir mensagem e identificador válido de conversa (`threadId`) na rota de chat.
- RF-12: Decidir automaticamente entre resposta direta e busca nos documentos (RAG), conforme a pergunta e os arquivos disponíveis.
- RF-13: Nas respostas com RAG, usar até `k=5` trechos recuperados e exibir as fontes usadas na tela.
- RF-14: Enviar a resposta de forma progressiva por streaming SSE.
- RF-15: Manter o botão de envio desabilitado na interface enquanto a mensagem estiver vazia.

## 2. Casos de teste planejados

| ID | Título | Requisitos | Resultado esperado |
| --- | --- | --- | --- |
| CT-001 | Upload de PDF válido pela interface | RF-01, RF-06, RF-08, RF-10 | PDF aceito (HTTP 200), prévia e toast exibidos e documento salvo na base |
| CT-002 | Rejeição de arquivo não-PDF pela interface | RF-04, RF-09 | Arquivo `.txt` bloqueado na interface sem chamar `/api/ingest` (e HTTP 400 na API) |
| CT-003 | Rejeição de PDF corrompido | RF-04, RF-07 | API retorna HTTP 500, tela exibe erro e nada é salvo |
| CT-004 | Consulta geral com PDF na base | RF-12 | Resposta direta sem buscar trechos nem exibir fontes |
| CT-005 | Lote com 4 arquivos PDF (abaixo do limite) | RF-01, RF-02, RF-08 | Aceito com HTTP 200 e 4 documentos salvos |
| CT-006 | Lote com 5 arquivos PDF (no limite) | RF-01, RF-02, RF-08 | Aceito com HTTP 200 e 5 documentos salvos |
| CT-007 | Lote com 6 arquivos PDF (acima do limite) | RF-02 | Rejeitado com HTTP 400 informando o limite de 5 arquivos |
| CT-008 | PDF de 9,9 MB (abaixo do limite de tamanho) | RF-03, RF-08 | Aceito com HTTP 200 e documento salvo |
| CT-009 | PDF de exatamente 10 MB (no limite) | RF-03 | Deve ser rejeitado com HTTP 400 pela regra "menor que 10 MB" (reproduz BUG-001) |
| CT-010 | PDF de 10,1 MB (acima do limite de tamanho) | RF-03 | Rejeitado com HTTP 400 |
| CT-011 | Mensagem vazia ou só com espaços na interface | RF-09, RF-11, RF-15 | Botão de envio permanece desabilitado |
| CT-012 | Mensagem de 1 caractere | RF-11, RF-14, RF-15 | Botão habilita, envio funciona e resposta chega em SSE |
| CT-013 | Requisição de ingestão sem arquivos | RF-05 | Rejeitada com HTTP 400 |
| CT-014 | Lote misto (4 PDFs válidos e 1 corrompido) | RF-06, RF-07 | Deve informar falha parcial na resposta e na tela (reproduz BUG-002) |
| CT-015 | Lote inteiramente corrompido | RF-07 | Rejeitado com HTTP 500 sem salvar documentos |
| CT-016 | Rota `/api/chat` sem campo `message` | RF-11 | Rejeitada com HTTP 400 |
| CT-017 | Rota `/api/chat` com `threadId` inexistente | RF-11 | Retorna erro no stream sem gerar resposta |
| CT-018 | Consulta sobre o conteúdo do PDF enviado (RAG) | RF-12, RF-13, RF-14 | Resposta em SSE com fontes exibidas (`k <= 5`) |
| CT-019 | Consulta com a base vazia | RF-12 | Resposta direta sem fontes |
