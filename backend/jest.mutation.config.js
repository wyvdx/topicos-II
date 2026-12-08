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
  testMatch: [
    '**/__tests__/unit/state.unit.test.ts',
    '**/__tests__/unit/configuration.unit.test.ts',
    '**/__tests__/unit/retrieval-utils-and-prompts.unit.test.ts',
  ],
  verbose: false,
};
