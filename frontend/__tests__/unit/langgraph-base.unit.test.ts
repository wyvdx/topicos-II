import { LangGraphBase } from '@/lib/langgraph-base';

describe('frontend/lib/langgraph-base - LangGraphBase (com mock de LangGraph SDK)', () => {
  const createMockSdkClient = () => ({
    threads: {
      create: jest.fn().mockResolvedValue({ thread_id: 'thread-123' }),
      get: jest.fn().mockResolvedValue({ thread_id: 'thread-123', status: 'idle' }),
      search: jest.fn().mockResolvedValue([{ thread_id: 'thread-123' }]),
      getState: jest.fn().mockResolvedValue({ values: { messages: [] } }),
      updateState: jest.fn().mockResolvedValue({ checkpoint_id: 'cp-1' }),
      delete: jest.fn().mockResolvedValue(undefined),
      getHistory: jest.fn().mockResolvedValue([{ checkpoint_id: 'cp-1' }]),
    },
    runs: {
      stream: jest.fn().mockResolvedValue('mock-stream'),
    },
  });

  it('delegates thread CRUD and state operations to SDK client', async () => {
    const sdk = createMockSdkClient();
    const base = new LangGraphBase(sdk as any);

    expect(await base.createThread({ env: 'test' })).toEqual({ thread_id: 'thread-123' });
    expect(sdk.threads.create).toHaveBeenCalledWith({ metadata: { env: 'test' } });

    expect(await base.getThread('thread-123')).toEqual({
      thread_id: 'thread-123',
      status: 'idle',
    });

    await base.searchThreads({ metadata: { env: 'test' } });
    expect(sdk.threads.search).toHaveBeenCalledWith({
      metadata: { env: 'test' },
      limit: 10,
      offset: 0,
    });

    await base.searchThreads({ limit: 25, offset: 5 });
    expect(sdk.threads.search).toHaveBeenCalledWith({
      metadata: undefined,
      limit: 25,
      offset: 5,
    });

    await base.getThreadState('thread-123');
    expect(sdk.threads.getState).toHaveBeenCalledWith('thread-123');

    await base.updateThreadState('thread-123', { query: 'hello' }, 'nodeA');
    expect(sdk.threads.updateState).toHaveBeenCalledWith('thread-123', {
      values: { query: 'hello' },
      asNode: 'nodeA',
    });

    await base.deleteThread('thread-123');
    expect(sdk.threads.delete).toHaveBeenCalledWith('thread-123');

    await base.getThreadHistory('thread-123');
    expect(sdk.threads.getHistory).toHaveBeenCalledWith('thread-123', { limit: 10 });

    await base.getThreadHistory('thread-123', 3);
    expect(sdk.threads.getHistory).toHaveBeenCalledWith('thread-123', { limit: 3 });
  });

  it('detects interrupted threads and extracts interrupt values', () => {
    const sdk = createMockSdkClient();
    const base = new LangGraphBase(sdk as any);

    expect(base.isThreadInterrupted({ interrupts: {} } as any)).toBe(false);
    expect(base.isThreadInterrupted({} as any)).toBe(false);
    expect(base.getThreadInterrupts({} as any)).toBeUndefined();

    const tupleThread = {
      interrupts: {
        task1: [['id-1', { value: 'approve-me' }]],
      },
    } as any;
    expect(base.isThreadInterrupted(tupleThread)).toBe(true);
    expect(base.getThreadInterrupts(tupleThread)).toEqual(['approve-me']);

    const listThread = {
      interrupts: {
        task2: [{ value: 'step-1' }, { value: 'step-2' }],
      },
    } as any;
    expect(base.getThreadInterrupts(listThread)).toEqual(['step-1', 'step-2']);
  });

  it('resumes an interrupted thread via runs.stream', async () => {
    const sdk = createMockSdkClient();
    const base = new LangGraphBase(sdk as any);

    const stream = await base.resumeThread('thread-123', 'retrieval_graph', true, {
      configurable: { k: 5 },
    });

    expect(stream).toBe('mock-stream');
    expect(sdk.runs.stream).toHaveBeenCalledWith('thread-123', 'retrieval_graph', {
      command: { resume: true },
      config: { configurable: { k: 5 } },
    });
  });
});
