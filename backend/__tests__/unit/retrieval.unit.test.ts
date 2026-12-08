import { jest } from '@jest/globals';

const mockAsRetriever = jest.fn<any>();
const mockOpenAIEmbeddings = jest.fn<any>();
const mockCreateClient = jest.fn<any>();
const mockSupabaseVectorStore = jest.fn<any>();

jest.unstable_mockModule('@langchain/openai', () => ({
  OpenAIEmbeddings: mockOpenAIEmbeddings,
}));

jest.unstable_mockModule('@supabase/supabase-js', () => ({
  createClient: mockCreateClient,
}));

jest.unstable_mockModule('@langchain/community/vectorstores/supabase', () => ({
  SupabaseVectorStore: mockSupabaseVectorStore,
}));

const { makeRetriever, makeSupabaseRetriever } = await import(
  '../../src/shared/retrieval.js'
);

describe('shared/retrieval - makeRetriever (com mocks de OpenAI e Supabase)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    mockAsRetriever.mockReset().mockReturnValue({ invoke: jest.fn() });
    mockOpenAIEmbeddings.mockReset().mockImplementation((cfg: any) => ({
      type: 'embeddings',
      cfg,
    }));
    mockCreateClient.mockReset().mockReturnValue({ type: 'supabase-client' });
    mockSupabaseVectorStore.mockReset().mockImplementation(() => ({
      asRetriever: mockAsRetriever,
    }));
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('throws when SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing', async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    await expect(
      makeSupabaseRetriever({
        retrieverProvider: 'supabase',
        filterKwargs: {},
        k: 5,
      }),
    ).rejects.toThrow(
      'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables are not defined',
    );
  });

  it('builds a Supabase retriever with k and filterKwargs via mocked dependencies', async () => {
    process.env.SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-role-key';

    const retriever = await makeRetriever({
      configurable: {
        retrieverProvider: 'supabase',
        k: 5,
        filterKwargs: { source: 'cafe.pdf' },
      },
    });

    expect(retriever).toBeDefined();
    expect(mockOpenAIEmbeddings).toHaveBeenCalledWith({
      model: 'text-embedding-3-small',
    });
    expect(mockCreateClient).toHaveBeenCalledWith(
      'https://mock.supabase.co',
      'mock-service-role-key',
    );
    expect(mockSupabaseVectorStore).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'embeddings' }),
      expect.objectContaining({
        tableName: 'documents',
        queryName: 'match_documents',
      }),
    );
    expect(mockAsRetriever).toHaveBeenCalledWith({
      k: 5,
      filter: { source: 'cafe.pdf' },
    });
  });

  it('throws on unsupported retriever provider', async () => {
    await expect(
      makeRetriever({
        configurable: {
          retrieverProvider: 'pinecone' as any,
        },
      }),
    ).rejects.toThrow('Unsupported retriever provider: pinecone');
  });
});
