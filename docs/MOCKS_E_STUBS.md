# Mocks e Stubs usados nos testes

Para rodar o projeto localmente e no GitHub Actions sem precisar de chave da OpenAI nem de um banco real no Supabase, substituímos as dependências externas de duas formas.

## 1. Mocks nos testes de unidade (Jest)

| Módulo testado | Dependência mockada | Arquivo de teste |
| --- | --- | --- |
| `backend/src/shared/utils.ts` (`loadChatModel`) | `initChatModel` de `langchain/chat_models/universal` | `backend/__tests__/unit/utils.unit.test.ts` |
| `backend/src/shared/retrieval.ts` (`makeRetriever`) | `OpenAIEmbeddings`, `createClient` (Supabase) e `SupabaseVectorStore` | `backend/__tests__/unit/retrieval.unit.test.ts` |
| `frontend/lib/langgraph-base.ts` (`LangGraphBase`) | `Client` de `@langchain/langgraph-sdk` | `frontend/__tests__/unit/langgraph-base.unit.test.ts` |
| `frontend/lib/pdf.ts` (`processPDF`) | `PDFLoader` | `frontend/__tests__/unit/pdf.unit.test.ts` |

## 2. Servidor local no lugar do LangGraph (testes de UI e API)

Nos testes de integração e interface, usamos o arquivo `tests/support/mock-langgraph-server.mjs` para responder às rotas do LangGraph (`/ok`, `/threads`, `/threads/{id}`, `/threads/search`, `/threads/{id}/runs/wait` e `/threads/{id}/runs/stream`). Os documentos enviados ficam guardados em memória e são limpos antes de cada teste via `POST /__test__/reset`.

Assim o frontend Next.js roda normalmente (telas, validações no cliente, rotas `/api/ingest` e `/api/chat`, leitura real de PDF com `pdf-parse` e streaming SSE), mas sem fazer chamadas reais para a OpenAI ou o Supabase. Nos testes de chat (`test_chat_api.py` e `flow-chat-rag.spec.ts`), o roteamento entre resposta direta e busca nos documentos é simulado pelo servidor local, enquanto os testes de `test_langgraph_api.py` checam apenas o contrato HTTP padrão do LangGraph.

No teste de erro da interface (`tests/ui/flow-error-resilience.spec.ts`), também usamos `page.route('**/api/chat', ...)` do Playwright para simular um erro HTTP 500 e checar se o aviso aparece na tela.
