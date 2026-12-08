import path from 'node:path';
import { test, expect } from '@playwright/test';
import {
  openReadyChat,
  resetBackendState,
  SCREENSHOTS_DIR,
  toastRegion,
} from './helpers';

test.describe('Fluxo UI 4 - Tratamento de Erros na Interface', () => {
  test.beforeEach(async () => {
    await resetBackendState();
  });

  test('CT-UI-002: Falha HTTP 500 na API /api/chat exibe toast de erro e mensagem controlada', async ({
    page,
  }) => {
    const input = await openReadyChat(page);
    const toast = toastRegion(page);

    await page.route('**/api/chat', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' }),
      });
    });

    await input.fill('Teste de falha controlada');
    await page.locator('form button[type="submit"]').click();

    await expect(page.getByText('Sorry, there was an error processing your message.')).toBeVisible();
    await expect(toast.getByText(/Failed to send message/i)).toBeVisible();
    await expect(input).toBeEnabled();

    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, 'ct-ui-002-resiliencia-erro.png'),
      fullPage: true,
    });
  });
});
