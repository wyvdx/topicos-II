import path from 'node:path';
import { test, expect } from '@playwright/test';
import {
  fixturePath,
  openReadyChat,
  resetBackendState,
  SCREENSHOTS_DIR,
  toastRegion,
} from './helpers';

test.describe('Fluxo UI 3 - Conversacao e Roteamento Dinamico (Direto vs RAG)', () => {
  test.beforeEach(async () => {
    await resetBackendState();
  });

  test('CT-004: Consulta geral com documentos na base retorna resposta direta sem fontes', async ({
    page,
  }) => {
    const input = await openReadyChat(page);
    const toast = toastRegion(page);

    await page.locator('input[type="file"]').setInputFiles(fixturePath('cafe.pdf'));
    await expect(toast.getByText('1 file uploaded successfully')).toBeVisible();

    await input.fill('Quem foi Machado de Assis?');
    await page.locator('form button[type="submit"]').click();

    await expect(page.getByText('Quem foi Machado de Assis?')).toBeVisible();
    await expect(page.getByText(/Resposta direta:/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /View Sources/i })).toHaveCount(0);
  });

  test('CT-018: Consulta contextual apos upload ativa RAG, exibe streaming e fontes expansiveis', async ({
    page,
  }) => {
    const input = await openReadyChat(page);
    const toast = toastRegion(page);

    await page.locator('input[type="file"]').setInputFiles(fixturePath('cafe.pdf'));
    await expect(toast.getByText('1 file uploaded successfully')).toBeVisible();

    await input.fill('O que o documento diz sobre o cafe no Brasil?');
    await page.locator('form button[type="submit"]').click();

    await expect(page.getByText(/Com base nos documentos enviados/i)).toBeVisible();

    const sourcesToggle = page.getByRole('button', { name: /View Sources \(1\)/i });
    await expect(sourcesToggle).toBeVisible();
    await sourcesToggle.click();

    await expect(page.getByText(/Page 1/i)).toBeVisible();

    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, 'ct018-rag-com-fontes.png'),
      fullPage: true,
    });
  });

  test('CT-019: Consulta em base vazia ativa roteamento direto sem fontes inexistentes', async ({
    page,
  }) => {
    const input = await openReadyChat(page);

    await input.fill('Faca um resumo do documento enviado');
    await page.locator('form button[type="submit"]').click();

    await expect(page.getByText(/nao ha documentos indexados/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /View Sources/i })).toHaveCount(0);
  });
});
