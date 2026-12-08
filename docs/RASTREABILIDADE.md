# Tabela de Rastreabilidade

Relação entre os testes automatizados deste repositório, os casos de teste planejados (CT-001 a CT-019) e os requisitos funcionais (RF-01 a RF-15) descritos em [docs/ESPECIFICACAO_TESTES.md](ESPECIFICACAO_TESTES.md).

## 1. Testes de UI (Playwright - `tests/ui/`)

| Teste automatizado | Fluxo | Caso manual | Requisitos | O que verifica |
| --- | --- | --- | --- | --- |
| `flow-upload.spec.ts` (CT-001) | Upload de PDF | CT-001 | RF-01, RF-06, RF-08, RF-10 | Sobe PDF válido, mostra prévia/toast, persiste e remove |
| `flow-upload.spec.ts` (CT-002) | Upload de PDF | CT-002 | RF-04, RF-09 | Bloqueia arquivo `.txt` na tela sem chamar a API |
| `flow-upload.spec.ts` (CT-003) | Upload de PDF | CT-003 | RF-04, RF-07 | Rejeita PDF corrompido, mostra erro e não salva |
| `flow-upload.spec.ts` (CT-005) | Upload de PDF | CT-005 | RF-01, RF-02, RF-08 | Aceita lote com 4 PDFs (abaixo do limite) |
| `flow-upload.spec.ts` (CT-006) | Upload de PDF | CT-006 | RF-01, RF-02, RF-08 | Aceita lote com 5 PDFs (no limite) |
| `flow-upload.spec.ts` (CT-007) | Upload de PDF | CT-007 | RF-02 | Rejeita lote com 6 PDFs (acima do limite) |
| `flow-upload.spec.ts` (CT-008) | Upload de PDF | CT-008 | RF-03, RF-08 | Aceita PDF de 9,9 MB |
| `flow-upload.spec.ts` (CT-009) | Upload de PDF | CT-009 | RF-03 | PDF de 10 MB exatos (`test.fail()`, reproduz BUG-001) |
| `flow-upload.spec.ts` (CT-010) | Upload de PDF | CT-010 | RF-03 | Rejeita PDF de 10,1 MB |
| `flow-upload.spec.ts` (CT-014) | Upload de PDF | CT-014 | RF-06, RF-07 | Lote misto com 4 válidos e 1 corrompido (`test.fail()`, reproduz BUG-002) |
| `flow-upload.spec.ts` (CT-015) | Upload de PDF | CT-015 | RF-07 | Rejeita lote só com PDFs corrompidos |
| `flow-chat-controls.spec.ts` (CT-011) | Controles do chat | CT-011 | RF-09, RF-11, RF-15 | Mensagem vazia ou só espaços mantém botão desabilitado |
| `flow-chat-controls.spec.ts` (CT-012) | Controles do chat | CT-012 | RF-11, RF-14, RF-15 | Mensagem de 1 caractere habilita envio e recebe resposta |
| `flow-chat-controls.spec.ts` (CT-UI-001) | Controles do chat | Novo | RF-15 | Clique nos prompts de exemplo preenche o campo |
| `flow-chat-rag.spec.ts` (CT-004) | Chat direto e RAG | CT-004 | RF-12 | Pergunta geral com PDF na base responde direto, sem fontes |
| `flow-chat-rag.spec.ts` (CT-018) | Chat direto e RAG | CT-018 | RF-12, RF-13, RF-14 | Pergunta sobre o PDF retorna streaming e botão `View Sources (1)` |
| `flow-chat-rag.spec.ts` (CT-019) | Chat direto e RAG | CT-019 | RF-12 | Pergunta com base vazia responde direto, sem fontes |
| `flow-error-resilience.spec.ts` (CT-UI-002) | Erro na API | Novo | RF-11 | Erro 500 em `/api/chat` exibe toast e aviso de erro na tela |

## 2. Testes de API (pytest + requests - `tests/api/`)

Os arquivos `test_ingest_api.py` e `test_chat_api.py` validam diretamente as duas rotas do aplicativo Next.js (`/api/ingest` e `/api/chat`, cobrindo diferentes operações de upload, validação e streaming). O arquivo `test_langgraph_api.py` verifica o contrato HTTP das rotas do LangGraph contra o servidor stub local (ou contra um servidor LangGraph real usando `EXTERNAL_SERVERS=true`).

| Teste automatizado | Endpoint | Caso manual | Requisitos | O que verifica |
| --- | --- | --- | --- | --- |
| `test_ingest_api.py::test_ct001_upload_valid_pdf` | `POST /api/ingest` | CT-001 | RF-01, RF-06, RF-08 | Retorna 200 e grava o documento |
| `test_ingest_api.py::test_ct002_reject_non_pdf_mime_type` | `POST /api/ingest` | CT-002 | RF-04 | Retorna 400 para `text/plain` |
| `test_ingest_api.py::test_ct003_reject_corrupted_pdf` | `POST /api/ingest` | CT-003 | RF-04, RF-07 | Retorna 500 para PDF corrompido |
| `test_ingest_api.py::test_ct005_four_pdfs_below_limit` | `POST /api/ingest` | CT-005 | RF-01, RF-02, RF-08 | Retorna 200 e salva 4 docs |
| `test_ingest_api.py::test_ct006_five_pdfs_at_limit` | `POST /api/ingest` | CT-006 | RF-01, RF-02, RF-08 | Retorna 200 e salva 5 docs |
| `test_ingest_api.py::test_ct007_six_pdfs_above_limit` | `POST /api/ingest` | CT-007 | RF-02 | Retorna 400 para 6 PDFs |
| `test_ingest_api.py::test_ct008_pdf_9_9mb_below_size_limit` | `POST /api/ingest` | CT-008 | RF-03, RF-08 | Retorna 200 para 9,9 MB |
| `test_ingest_api.py::test_ct009_pdf_exact_10mb_should_be_rejected_bug001` | `POST /api/ingest` | CT-009 | RF-03 | `xfail` - reproduz BUG-001 (10 MB exatos) |
| `test_ingest_api.py::test_ct010_pdf_10_1mb_above_size_limit` | `POST /api/ingest` | CT-010 | RF-03 | Retorna 400 para 10,1 MB |
| `test_ingest_api.py::test_ct013_empty_payload_without_files` | `POST /api/ingest` | CT-013 | RF-05 | Retorna 400 sem arquivos |
| `test_ingest_api.py::test_ct014_mixed_batch_should_report_partial_failure_bug002` | `POST /api/ingest` | CT-014 | RF-06, RF-07 | `xfail` - reproduz BUG-002 (lote misto) |
| `test_ingest_api.py::test_ct015_all_corrupted_batch_rejected` | `POST /api/ingest` | CT-015 | RF-07 | Retorna 500 quando todos estão corrompidos |
| `test_chat_api.py::test_ct016_missing_message_returns_400` | `POST /api/chat` | CT-016 | RF-11 | Retorna 400 sem `message` |
| `test_chat_api.py::test_missing_thread_id_returns_400` | `POST /api/chat` | Novo | RF-11 | Retorna 400 sem `threadId` |
| `test_chat_api.py::test_ct017_invalid_thread_returns_controlled_error` | `POST /api/chat` | CT-017 | RF-11 | Retorna erro no stream para thread inexistente |
| `test_chat_api.py::test_ct012_single_char_message_streams_sse` | `POST /api/chat` | CT-012 | RF-11, RF-14 | Retorna 200 SSE para mensagem de 1 caractere |
| `test_chat_api.py::test_ct004_general_query_routes_directly_without_sources` | `POST /api/chat` | CT-004 | RF-12, RF-14 | Responde sem evento `retrieveDocuments` |
| `test_chat_api.py::test_ct018_contextual_query_triggers_rag_and_returns_sources` | `POST /api/chat` | CT-018 | RF-12, RF-13, RF-14 | Responde via SSE com fontes (`k <= 5`) |
| `test_chat_api.py::test_ct019_empty_database_routes_directly_without_sources` | `POST /api/chat` | CT-019 | RF-12 | Responde direto com base vazia |
| `test_langgraph_api.py::test_get_ok_healthcheck` | `GET /ok` | Novo | Healthcheck | Retorna 200 com `ok: true` |
| `test_langgraph_api.py::test_post_threads_creates_thread_with_metadata` | `POST /threads` | Novo | RF-11 | Cria thread e devolve UUID |
| `test_langgraph_api.py::test_get_thread_by_id_success_and_404` | `GET /threads/{id}` | CT-017 | RF-11 | Retorna 200 para existente e 404 para inexistente |
| `test_langgraph_api.py::test_post_threads_search_filters_and_paginates` | `POST /threads/search` | Novo | Threads | Filtra por metadata e pagina resultados |
| `test_langgraph_api.py::test_delete_thread_lifecycle_and_404` | `DELETE /threads/{id}` | Novo | Threads | Remove thread e devolve 404 na consulta seguinte |
| `test_langgraph_api.py::test_post_runs_wait_ingestion_success_and_errors` | `POST /threads/{id}/runs/wait` | CT-001, CT-013, CT-017 | RF-01, RF-05, RF-08 | Testa 200, 400 (`docs` vazio) e 404 |
| `test_langgraph_api.py::test_post_runs_stream_retrieval_success_and_errors` | `POST /threads/{id}/runs/stream` | CT-016, CT-017, CT-018 | RF-11 a RF-14 | Testa 200 SSE, 400 (sem `query`) e 404 |

## 3. Testes de unidade (Jest)

| Arquivo | Módulos cobertos | Requisitos |
| --- | --- | --- |
| `backend/__tests__/unit/state.unit.test.ts` | `backend/src/shared/state.ts` | RF-06, RF-08 |
| `backend/__tests__/unit/configuration.unit.test.ts` | `shared/configuration.ts`, `ingestion_graph/configuration.ts`, `retrieval_graph/configuration.ts` | RF-12, RF-13 |
| `backend/__tests__/unit/retrieval-utils-and-prompts.unit.test.ts` | `retrieval_graph/utils.ts`, `retrieval_graph/prompts.ts` | RF-12, RF-13 |
| `backend/__tests__/unit/utils.unit.test.ts` | `backend/src/shared/utils.ts` | RF-12 |
| `backend/__tests__/unit/retrieval.unit.test.ts` | `backend/src/shared/retrieval.ts` | RF-08, RF-13 |
| `frontend/__tests__/unit/utils-and-configs.unit.test.ts` | `frontend/lib/utils.ts`, `frontend/constants/graphConfigs.ts` | RF-13 |
| `frontend/__tests__/unit/langgraph-base.unit.test.ts` | `frontend/lib/langgraph-base.ts` | RF-11, RF-14 |
| `frontend/__tests__/unit/pdf.unit.test.ts` | `frontend/lib/pdf.ts` | RF-06, RF-07 |
