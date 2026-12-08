# Testes Funcionais Automatizados - AI PDF Chatbot

[![CI - Testes Automatizados](https://github.com/wyvdx/topicos-II/actions/workflows/ci.yml/badge.svg)](https://github.com/wyvdx/topicos-II/actions/workflows/ci.yml)

Trabalho de Tópicos Especiais em Computação II - Verificação, Validação e Testes (ESTCMP069), UEA / EST.

Equipe: Carlos Neves, Noah Hitotuzi e William Harada  
Professor: Jonathas Silva dos Santos  
Sistema testado: ai-pdf-chatbot-langchain

## Requisitos para rodar

- Node.js 20+ e npm
- Python 3.10+ e pip
- Git

Não precisa criar `.env` nem ter chave da OpenAI ou conta no Supabase. Ao rodar os testes, o projeto sobe o frontend Next.js junto com um servidor local que simula o LangGraph (`tests/support/mock-langgraph-server.mjs`), usando os arquivos de teste da equipe.

## Instalação

```bash
git clone https://github.com/wyvdx/topicos-II.git
cd topicos-II

npm install --legacy-peer-deps
npx playwright install chromium
python -m pip install -r requirements-test.txt
```

No Linux, troque a linha do Playwright por `npx playwright install --with-deps chromium`.

## Como rodar as suítes

### Testes de UI (Playwright)

```bash
npm run test:ui
```

Roda 18 testes em `tests/ui/` cobrindo 4 fluxos principais da tela: upload e validação de PDFs, comportamento do campo de mensagem, conversa com e sem RAG (fontes) e erro 500 na rota de chat. Os resultados ficam em `reports/ui/html/index.html`, `reports/ui/junit.xml` e `reports/ui/screenshots/`.

### Testes de API (pytest + requests)

```bash
npm run test:api
```

Roda 26 testes em `tests/api/` testando 8 rotas HTTP (`/api/ingest`, `/api/chat`, `/ok`, `/threads`, `/threads/{id}`, `/threads/search`, `/threads/{id}/runs/wait` e `/threads/{id}/runs/stream`), incluindo cenários de erro. O relatório HTML sai em `reports/api/report.html` e o XML em `reports/api/junit.xml`.

### Testes de unidade e cobertura (Jest)

```bash
npm run test:unit
```

Roda 39 testes unitários em 12 módulos (backend e frontend) e salva a cobertura em `reports/coverage/backend/index.html` e `reports/coverage/frontend/index.html`.

### Mutation testing (StrykerJS)

```bash
npm run test:mutation
```

Aplica mutações nos módulos do backend e gera o relatório em `reports/mutation/mutation.html` e `reports/mutation/mutation.json`.

## Documentação e evidências

- Requisitos e casos de teste: [docs/ESPECIFICACAO_TESTES.md](docs/ESPECIFICACAO_TESTES.md)
- Tabela de rastreabilidade: [docs/RASTREABILIDADE.md](docs/RASTREABILIDADE.md)
- Relatório de qualidade: [docs/RELATORIO_QUALIDADE.md](docs/RELATORIO_QUALIDADE.md) e [docs/RELATORIO_QUALIDADE.pdf](docs/RELATORIO_QUALIDADE.pdf)
- Mocks e servidor stub: [docs/MOCKS_E_STUBS.md](docs/MOCKS_E_STUBS.md)
- Relatórios de UI: [reports/ui/html/index.html](reports/ui/html/index.html), [reports/ui/junit.xml](reports/ui/junit.xml) e capturas em `reports/ui/screenshots/`
- Relatórios de API: [reports/api/report.html](reports/api/report.html) e [reports/api/junit.xml](reports/api/junit.xml)

Observação sobre os bugs conhecidos: mantivemos o código do aplicativo original sem mudanças. Por causa disso, os testes do CT-009 (PDF de exatamente 10 MB sendo aceito - BUG-001) e do CT-014 (lote com 4 PDFs válidos e 1 corrompido mostrando sucesso para todos - BUG-002) estão marcados como falha esperada (`xfail` no pytest e `test.fail()` no Playwright).

## Recursos e relatórios incluídos

| Item | Onde está | Resumo |
| --- | --- | --- |
| Testes de unidade | `backend/__tests__/unit/` e `frontend/__tests__/unit/` | 39 testes passando em 12 módulos (8 no backend, 4 no frontend) |
| Cobertura de código | [reports/coverage/backend/index.html](reports/coverage/backend/index.html) e [reports/coverage/frontend/index.html](reports/coverage/frontend/index.html) | Backend com 100% de linhas (96,29% branches) e frontend com 95,74% de linhas (100% branches) |
| Mocks e stubs | [docs/MOCKS_E_STUBS.md](docs/MOCKS_E_STUBS.md) e [tests/support/mock-langgraph-server.mjs](tests/support/mock-langgraph-server.mjs) | Isola OpenAI, Supabase, LangGraph SDK e PDFLoader |
| Pipeline de CI/CD | [.github/workflows/ci.yml](.github/workflows/ci.yml) e badge no início deste arquivo | Roda unidade, API e UI no GitHub Actions a cada push ou PR |
| Mutation testing | [backend/stryker.config.mjs](backend/stryker.config.mjs) e [reports/mutation/mutation.html](reports/mutation/mutation.html) | Score de 93,69% (104 de 111 mutantes mortos) |
| Relatório de qualidade | [docs/RELATORIO_QUALIDADE.md](docs/RELATORIO_QUALIDADE.md) e [docs/RELATORIO_QUALIDADE.pdf](docs/RELATORIO_QUALIDADE.pdf) | Resultados das suítes, status dos bugs e considerações finais |
