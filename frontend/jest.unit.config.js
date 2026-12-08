const nextJest = require('next/jest');

const createJestConfig = nextJest({ dir: './' });

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'node',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  testMatch: ['**/__tests__/unit/**/*.test.ts'],
  collectCoverageFrom: [
    'lib/utils.ts',
    'lib/langgraph-base.ts',
    'lib/pdf.ts',
    'constants/graphConfigs.ts',
  ],
  coverageDirectory: '../reports/coverage/frontend',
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

module.exports = createJestConfig(customJestConfig);
