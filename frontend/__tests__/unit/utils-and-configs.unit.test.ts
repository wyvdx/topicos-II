import { cn } from '@/lib/utils';
import {
  indexConfig,
  retrievalAssistantStreamConfig,
} from '@/constants/graphConfigs';

describe('frontend/lib/utils - cn', () => {
  it('concatenates class names and ignores falsy entries', () => {
    expect(cn('px-4', false && 'hidden', undefined, 'py-2')).toBe('px-4 py-2');
  });

  it('merges conflicting Tailwind utility classes keeping the latest', () => {
    expect(cn('px-2 py-1', 'px-6')).toBe('py-1 px-6');
  });
});

describe('frontend/constants/graphConfigs', () => {
  it('configures retrieval assistant with k=5 and supabase retriever', () => {
    expect(retrievalAssistantStreamConfig.k).toBe(5);
    expect(retrievalAssistantStreamConfig.retrieverProvider).toBe('supabase');
    expect(retrievalAssistantStreamConfig.queryModel).toContain('openai/');
  });

  it('configures ingestion without sample docs by default', () => {
    expect(indexConfig.useSampleDocs).toBe(false);
    expect(indexConfig.retrieverProvider).toBe('supabase');
  });
});
