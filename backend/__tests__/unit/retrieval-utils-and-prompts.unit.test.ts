import { Document } from '@langchain/core/documents';
import { formatDoc, formatDocs } from '../../src/retrieval_graph/utils.js';
import {
  ROUTER_SYSTEM_PROMPT,
  RESPONSE_SYSTEM_PROMPT,
} from '../../src/retrieval_graph/prompts.js';

describe('retrieval_graph/utils - formatDoc & formatDocs', () => {
  it('formats a single document with metadata attributes', () => {
    const doc = new Document({
      pageContent: 'O Brasil produz cafe.',
      metadata: { source: 'cafe.pdf', page: 1 },
    });
    expect(formatDoc(doc)).toBe(
      '<document  source=cafe.pdf page=1>\nO Brasil produz cafe.\n</document>',
    );
  });

  it('formats a document with empty metadata cleanly', () => {
    const doc = { pageContent: 'Texto puro', metadata: {} } as Document;
    expect(formatDoc(doc)).toBe('<document>\nTexto puro\n</document>');
  });

  it('formats a document with undefined metadata safely', () => {
    const doc = { pageContent: 'Sem meta' } as unknown as Document;
    expect(formatDoc(doc)).toBe('<document>\nSem meta\n</document>');
  });

  it('returns empty XML container when docs is undefined or empty', () => {
    expect(formatDocs(undefined)).toBe('<documents></documents>');
    expect(formatDocs([])).toBe('<documents></documents>');
  });

  it('formats multiple documents inside <documents> wrapper', () => {
    const docs = [
      new Document({ pageContent: 'Doc 1', metadata: { id: 1 } }),
      new Document({ pageContent: 'Doc 2', metadata: { id: 2 } }),
    ];
    const result = formatDocs(docs);
    expect(result).toContain('<documents>');
    expect(result).toContain('<document  id=1>\nDoc 1\n</document>');
    expect(result).toContain('<document  id=2>\nDoc 2\n</document>');
    expect(result).toContain('</documents>');
  });
});

describe('retrieval_graph/prompts', () => {
  it('interpolates query into ROUTER_SYSTEM_PROMPT', async () => {
    const formatted = await ROUTER_SYSTEM_PROMPT.invoke({
      query: 'O que o documento diz sobre cafe?',
    });
    const text = formatted.toString();
    expect(text).toContain('routing assistant');
    expect(text).toContain("'retrieve'");
    expect(text).toContain("'direct'");
    expect(text).toContain('O que o documento diz sobre cafe?');
  });

  it('interpolates question and context into RESPONSE_SYSTEM_PROMPT', async () => {
    const formatted = await RESPONSE_SYSTEM_PROMPT.invoke({
      question: 'Qual o maior produtor?',
      context: '<documents><document>Brasil</document></documents>',
    });
    const text = formatted.toString();
    expect(text).toContain('Qual o maior produtor?');
    expect(text).toContain('<documents><document>Brasil</document></documents>');
  });
});
