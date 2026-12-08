# Relatório de Qualidade

Disciplina: Tópicos Especiais em Computação II - Verificação, Validação e Testes (ESTCMP069)  
Universidade do Estado do Amazonas (UEA) - Escola Superior de Tecnologia (EST)  
Equipe: Carlos Neves, Noah Hitotuzi e William Harada  
Sistema testado: ai-pdf-chatbot-langchain

## 1. Resumo dos resultados

| Suíte / Métrica | Ferramenta | Resultado | Onde conferir |
| --- | --- | --- | --- |
| Testes de UI | Playwright (Chromium) | 18 de 18 passaram em 4 fluxos (16 normais e 2 com test.fail para os bugs abertos) | reports/ui/html/index.html |
| Testes de API | pytest + requests | 24 passaram, 2 xfail, 0 falhas (19 testes em /api/ingest e /api/chat + 7 de contrato LangGraph) | reports/api/report.html |
| Testes de unidade | Jest | 39 de 39 passaram em 12 módulos (29 no backend e 10 no frontend) | backend/__tests__/unit/ e frontend/__tests__/unit/ |
| Cobertura (backend) | Jest / Istanbul | 100% linhas, 100% statements, 100% funções e 96,29% branches | reports/coverage/backend/index.html |
| Cobertura (frontend) | Jest / Istanbul | 95,74% linhas, 96,07% statements, 89,47% funções e 100% branches | reports/coverage/frontend/index.html |
| Mutation testing | StrykerJS | 93,69% (104 mutantes mortos de 111; 7 sobreviveram) | reports/mutation/mutation.html |

## 2. Defeitos encontrados e status

Como o código do sistema original não foi alterado, os defeitos encontrados nos testes seguem abertos e são reproduzidos pelas suítes automatizadas.

| ID | Onde está | O que acontece | Como foi coberto | Status |
| --- | --- | --- | --- | --- |
| BUG-001 | frontend/app/api/ingest/route.ts | O código verifica `file.size > MAX_FILE_SIZE` em vez de `>=`. Com isso, um PDF de exatamente 10 MB é aceito, mesmo a regra e a mensagem de erro dizendo que precisa ser menor que 10 MB (CT-009). | test_ingest_api.py (xfail) e flow-upload.spec.ts (test.fail) | Aberto |
| BUG-002 | frontend/app/api/ingest/route.ts e frontend/app/page.tsx | Ao enviar 4 PDFs válidos junto com 1 corrompido (CT-014), o backend ignora o arquivo inválido sem avisar na resposta e a tela mostra mensagem de sucesso para os 5 arquivos. | test_ingest_api.py (xfail) e flow-upload.spec.ts (test.fail) | Aberto |
| BUG-003 | backend/__tests__/ingestion_graph/state.test.ts | Um teste que já existia no repositório original falha ao comparar `metadata` com `toEqual`, porque a função `reduceDocs()` adiciona um campo `uuid` que o teste antigo não espera. | Testado em backend/__tests__/unit/state.unit.test.ts | Aberto no teste original |

## 3. Considerações finais

Conseguimos automatizar todos os 19 casos de teste descritos em `docs/ESPECIFICACAO_TESTES.md`, além de incluir testes para as rotas do LangGraph e para cenários de erro na tela. Montar um servidor local simulando o LangGraph resolveu o principal problema para rodar tudo em qualquer máquina e no GitHub Actions, já que não precisamos deixar chaves da OpenAI ou do Supabase no repositório.

Na parte de testes de unidade, a cobertura passou de 95% nas linhas dos módulos testados. Rodar o StrykerJS ajudou a conferir se esses testes não estavam apenas passando pelo código sem validar nada: 104 dos 111 mutantes foram mortos (93,69%). Os 7 mutantes que sobreviveram ficaram em definições de schema (`Annotation.Root`) e em uma checagem simples de `metadata?.uuid`.

A principal limitação dessa abordagem é justamente o uso do servidor simulado. Como não chamamos a OpenAI nem o Supabase de verdade durante as execuções, os testes garantem as regras de validação, os contratos das rotas e o fluxo da interface, mas não medem se a resposta de um modelo real faz sentido nem como a busca vetorial se comporta com muitos PDFs no banco. Para isso, ainda seria preciso testar manualmente ou em um ambiente com chaves reais.

Se fôssemos corrigir o sistema original, as duas prioridades diretas seriam ajustar o operador `>` para `>=` na checagem de 10 MB (BUG-001) e mudar a resposta do `/api/ingest` para retornar quais arquivos foram aceitos e quais falharam, exibindo esse aviso na interface (BUG-002).
