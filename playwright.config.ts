import { defineConfig, devices } from '@playwright/test';

const mockPort = Number(process.env.PW_LANGGRAPH_PORT || 2125);
const frontendPort = Number(process.env.PW_FRONTEND_PORT || 3101);
const langgraphUrl = `http://127.0.0.1:${mockPort}`;
const frontendUrl = `http://127.0.0.1:${frontendPort}`;

export default defineConfig({
  testDir: './tests/ui',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: {
    timeout: 15_000,
  },
  globalSetup: './tests/ui/global-setup.ts',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/ui/html', open: 'never' }],
    ['junit', { outputFile: 'reports/ui/junit.xml' }],
  ],
  use: {
    baseURL: frontendUrl,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    viewport: { width: 1280, height: 800 },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'node tests/support/mock-langgraph-server.mjs',
      url: `${langgraphUrl}/ok`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        ...process.env,
        MOCK_LANGGRAPH_PORT: String(mockPort),
        MOCK_LANGGRAPH_HOST: '127.0.0.1',
      },
    },
    {
      command: `npx next dev -p ${frontendPort} -H 127.0.0.1`,
      cwd: './frontend',
      url: frontendUrl,
      reuseExistingServer: false,
      timeout: 90_000,
      env: {
        ...process.env,
        NEXT_PUBLIC_LANGGRAPH_API_URL: langgraphUrl,
        LANGGRAPH_INGESTION_ASSISTANT_ID: 'ingestion_graph',
        LANGGRAPH_RETRIEVAL_ASSISTANT_ID: 'retrieval_graph',
        LANGCHAIN_API_KEY: 'test-mock-api-key',
        NEXT_TELEMETRY_DISABLED: '1',
      },
    },
  ],
});
