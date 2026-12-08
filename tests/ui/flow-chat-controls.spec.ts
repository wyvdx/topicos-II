import { test, expect } from '@playwright/test';
import { openReadyChat, resetBackendState } from './helpers';

test.describe('Fluxo UI 2 - Controles de Chat, Validacao de Entrada e Prompts', () => {
  test.beforeEach(async () => {
    await resetBackendState();
  });

  test('CT-011: Botao de envio permanece desabilitado com campo vazio ou apenas espacos', async ({
    page,
  }) => {
    const input = await openReadyChat(page);
    const submitButton = page.locator('form button[type="submit"]');

    await expect(input).toHaveValue('');
    await expect(submitButton).toBeDisabled();

    await input.fill('    ');
    await expect(submitButton).toBeDisabled();

    await input.fill('');
    await expect(submitButton).toBeDisabled();
  });

  test('CT-012: Mensagem de 1 caractere habilita envio e recebe resposta por streaming', async ({
    page,
  }) => {
    const input = await openReadyChat(page);
    const submitButton = page.locator('form button[type="submit"]');

    await input.fill('A');
    await expect(submitButton).toBeEnabled();
    await submitButton.click();

    await expect(page.getByText('A', { exact: true })).toBeVisible();
    await expect(page.getByText(/Resposta direta:/i)).toBeVisible();
    await expect(input).toHaveValue('');
  });

  test('CT-UI-001: Selecionar prompt de exemplo preenche o campo e habilita envio', async ({
    page,
  }) => {
    const input = await openReadyChat(page);
    const submitButton = page.locator('form button[type="submit"]');

    await expect(submitButton).toBeDisabled();
    await page.getByText('What is this document about?').click();

    await expect(input).toHaveValue('What is this document about?');
    await expect(submitButton).toBeEnabled();
  });
});
