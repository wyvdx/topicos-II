import { jest } from '@jest/globals';

const mockInitChatModel = jest.fn<any>();

jest.unstable_mockModule('langchain/chat_models/universal', () => ({
  initChatModel: mockInitChatModel,
}));

const { loadChatModel } = await import('../../src/shared/utils.js');

describe('shared/utils - loadChatModel (com mock de initChatModel)', () => {
  beforeEach(() => {
    mockInitChatModel.mockReset();
    mockInitChatModel.mockResolvedValue({ invoke: jest.fn() });
  });

  it('loads provider/model pair with default temperature 0.2', async () => {
    const model = await loadChatModel('openai/gpt-4o-mini');
    expect(model).toBeDefined();
    expect(mockInitChatModel).toHaveBeenCalledWith('gpt-4o-mini', {
      modelProvider: 'openai',
      temperature: 0.2,
    });
  });

  it('forwards custom temperature for provider/model pair', async () => {
    await loadChatModel('anthropic/claude-3-5-sonnet', 0.7);
    expect(mockInitChatModel).toHaveBeenCalledWith('claude-3-5-sonnet', {
      modelProvider: 'anthropic',
      temperature: 0.7,
    });
  });

  it('loads bare supported provider name without slash', async () => {
    await loadChatModel('openai', 0.5);
    expect(mockInitChatModel).toHaveBeenCalledWith('openai', {
      temperature: 0.5,
    });
  });

  it('throws on unsupported provider in provider/model format', async () => {
    await expect(loadChatModel('unknown_provider/gpt-4o')).rejects.toThrow(
      'Unsupported provider: unknown_provider',
    );
    expect(mockInitChatModel).not.toHaveBeenCalled();
  });

  it('throws on unsupported bare model name', async () => {
    await expect(loadChatModel('not-a-supported-provider')).rejects.toThrow(
      'Unsupported model: not-a-supported-provider',
    );
    expect(mockInitChatModel).not.toHaveBeenCalled();
  });
});
