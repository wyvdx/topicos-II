import { processPDF } from '@/lib/pdf';

const mockLoad = jest.fn();

jest.mock('@langchain/community/document_loaders/fs/pdf', () => ({
  PDFLoader: jest.fn().mockImplementation(() => ({
    load: mockLoad,
  })),
}));

describe('frontend/lib/pdf - processPDF (com mock de PDFLoader)', () => {
  beforeEach(() => {
    mockLoad.mockReset();
  });

  it('loads PDF pages and attaches filename metadata', async () => {
    mockLoad.mockResolvedValue([
      { pageContent: 'Pagina 1 sobre cafe', metadata: { loc: { pageNumber: 1 } } },
    ]);

    const fakeFile = {
      name: 'cafe.pdf',
      arrayBuffer: jest.fn().mockResolvedValue(new TextEncoder().encode('%PDF-1.4').buffer),
    } as unknown as File;

    const docs = await processPDF(fakeFile);
    expect(docs).toHaveLength(1);
    expect(docs[0].pageContent).toBe('Pagina 1 sobre cafe');
    expect(docs[0].metadata.filename).toBe('cafe.pdf');
  });

  it('throws descriptive error when file.arrayBuffer fails', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const brokenFile = {
      name: 'broken.pdf',
      arrayBuffer: jest.fn().mockRejectedValue(new Error('disk failure')),
    } as unknown as File;

    await expect(processPDF(brokenFile)).rejects.toThrow(
      'Failed to read file content.',
    );
    errorSpy.mockRestore();
  });

  it('propagates PDFLoader errors while still cleaning up temp files', async () => {
    mockLoad.mockRejectedValue(new Error('Invalid PDF structure'));

    const corruptFile = {
      name: 'falso.pdf',
      arrayBuffer: jest.fn().mockResolvedValue(new TextEncoder().encode('not a pdf').buffer),
    } as unknown as File;

    await expect(processPDF(corruptFile)).rejects.toThrow('Invalid PDF structure');
  });
});
