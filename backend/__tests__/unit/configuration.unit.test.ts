import { ensureBaseConfiguration } from '../../src/shared/configuration.js';
import { ensureIndexConfiguration } from '../../src/ingestion_graph/configuration.js';
import { ensureAgentConfiguration } from '../../src/retrieval_graph/configuration.js';

describe('Configuration modules', () => {
  describe('ensureBaseConfiguration', () => {
    it('applies default values when config is empty', () => {
      expect(ensureBaseConfiguration({})).toEqual({
        retrieverProvider: 'supabase',
        filterKwargs: {},
        k: 5,
      });
    });

    it('preserves explicit configurable values', () => {
      expect(
        ensureBaseConfiguration({
          configurable: {
            retrieverProvider: 'supabase',
            filterKwargs: { source: 'cafe.pdf' },
            k: 8,
          },
        }),
      ).toEqual({
        retrieverProvider: 'supabase',
        filterKwargs: { source: 'cafe.pdf' },
        k: 8,
      });
    });
  });

  describe('ensureIndexConfiguration', () => {
    it('applies default ingestion settings', () => {
      expect(ensureIndexConfiguration({})).toEqual({
        retrieverProvider: 'supabase',
        filterKwargs: {},
        k: 5,
        docsFile: './src/sample_docs.json',
        useSampleDocs: false,
      });
    });

    it('overrides docsFile and useSampleDocs when provided', () => {
      expect(
        ensureIndexConfiguration({
          configurable: {
            docsFile: './custom.json',
            useSampleDocs: true,
            k: 3,
          },
        }),
      ).toEqual({
        retrieverProvider: 'supabase',
        filterKwargs: {},
        k: 3,
        docsFile: './custom.json',
        useSampleDocs: true,
      });
    });
  });

  describe('ensureAgentConfiguration', () => {
    it('applies default queryModel and base settings', () => {
      expect(ensureAgentConfiguration({})).toEqual({
        retrieverProvider: 'supabase',
        filterKwargs: {},
        k: 5,
        queryModel: 'openai/gpt-4o',
      });
    });

    it('overrides queryModel when specified', () => {
      expect(
        ensureAgentConfiguration({
          configurable: {
            queryModel: 'openai/gpt-4o-mini',
            k: 5,
          },
        }),
      ).toEqual({
        retrieverProvider: 'supabase',
        filterKwargs: {},
        k: 5,
        queryModel: 'openai/gpt-4o-mini',
      });
    });
  });
});
