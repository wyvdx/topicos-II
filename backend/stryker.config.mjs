export default {
  packageManager: 'npm',
  testRunner: 'jest',
  jest: {
    projectType: 'custom',
    configFile: 'jest.mutation.config.js',
    enableFindRelatedTests: false,
  },
  mutate: [
    'src/shared/state.ts',
    'src/shared/configuration.ts',
    'src/ingestion_graph/configuration.ts',
    'src/retrieval_graph/configuration.ts',
    'src/retrieval_graph/utils.ts',
  ],
  reporters: ['progress', 'clear-text', 'html', 'json'],
  htmlReporter: {
    fileName: '../reports/mutation/mutation.html',
  },
  jsonReporter: {
    fileName: '../reports/mutation/mutation.json',
  },
  coverageAnalysis: 'off',
  concurrency: 2,
  timeoutMS: 30000,
};
