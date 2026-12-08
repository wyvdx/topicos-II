import { Document } from '@langchain/core/documents';
import { reduceDocs } from '../../src/shared/state.js';

describe('shared/state - reduceDocs', () => {
  it('returns empty array when action is "delete"', () => {
    const existing = [
      new Document({ pageContent: 'doc 1', metadata: { uuid: 'id-1' } }),
    ];
    expect(reduceDocs(existing, 'delete')).toEqual([]);
  });

  it('returns empty array when existing and newDocs are undefined', () => {
    expect(reduceDocs(undefined, undefined)).toEqual([]);
  });

  it('wraps a single string into a Document with generated uuid', () => {
    const result = reduceDocs([], 'conteudo textual');
    expect(result).toHaveLength(1);
    expect(result[0].pageContent).toBe('conteudo textual');
    expect(typeof result[0].metadata.uuid).toBe('string');
    expect(result[0].metadata.uuid.length).toBeGreaterThan(0);
  });

  it('wraps an array of strings into Documents with distinct uuids', () => {
    const result = reduceDocs(undefined, ['texto A', 'texto B']);
    expect(result).toHaveLength(2);
    expect(result[0].pageContent).toBe('texto A');
    expect(result[1].pageContent).toBe('texto B');
    expect(result[0].metadata.uuid).not.toBe(result[1].metadata.uuid);
  });

  it('preserves existing metadata and assigns uuid to Document objects', () => {
    const doc = new Document({
      pageContent: 'conteudo PDF',
      metadata: { source: 'cafe.pdf', page: 1 },
    });
    const result = reduceDocs([], [doc]);
    expect(result).toHaveLength(1);
    expect(result[0].pageContent).toBe('conteudo PDF');
    expect(result[0].metadata).toMatchObject({ source: 'cafe.pdf', page: 1 });
    expect(typeof result[0].metadata.uuid).toBe('string');
  });

  it('deduplicates documents sharing the same uuid with existing list or within batch', () => {
    const existing = [
      new Document({ pageContent: 'original', metadata: { uuid: 'dup-1' } }),
    ];
    const incoming = [
      new Document({ pageContent: 'duplicado', metadata: { uuid: 'dup-1' } }),
      new Document({ pageContent: 'novo 1', metadata: { uuid: 'new-1' } }),
      new Document({ pageContent: 'novo dup', metadata: { uuid: 'new-1' } }),
    ];
    const result = reduceDocs(existing, incoming);
    expect(result).toHaveLength(2);
    expect(result.map((d) => d.pageContent)).toEqual(['original', 'novo 1']);
  });

  it('converts generic metadata objects without pageContent into empty-content Documents', () => {
    const result = reduceDocs([], [{ source: 'meta.pdf', page: 3 }]);
    expect(result).toHaveLength(1);
    expect(result[0].pageContent).toBe('');
    expect(result[0].metadata).toMatchObject({ source: 'meta.pdf', page: 3 });
    expect(typeof result[0].metadata.uuid).toBe('string');
  });

  it('handles Document-like objects with undefined metadata', () => {
    const result = reduceDocs([], [{ pageContent: 'sem metadata' } as any]);
    expect(result).toHaveLength(1);
    expect(result[0].pageContent).toBe('sem metadata');
    expect(typeof result[0].metadata.uuid).toBe('string');
  });
});
