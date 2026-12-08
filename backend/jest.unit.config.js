export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { useESM: true }],
  },
  testMatch: ['**/__tests__/unit/**/*.test.ts'],
  collectCoverageFrom: [
    'src/shared/state.ts',
    'src/shared/configuration.ts',
    'src/shared/utils.ts',
    'src/shared/retrieval.ts',
    'src/ingestion_graph/configuration.ts',
    'src/retrieval_graph/configuration.ts',
    'src/retrieval_graph/utils.ts',
    'src/retrieval_graph/prompts.ts',
  ],
  coverageDirectory: '../reports/coverage/backend',
  coverageReporters: ['text', 'html', 'lcov', 'json-summary'],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
  verbose: true,
};
