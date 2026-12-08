import path from 'node:path';
import { test, expect } from '@playwright/test';
import {
  fixturePath,
  getPersistedDocCount,
  openReadyChat,
  resetBackendState,
  SCREENSHOTS_DIR,
  toastRegion,
} from './helpers';

test.describe('Fluxo UI 1 - Upload e Ingestao de Documentos PDF', () => {
  test.beforeEach(async () => {
    await resetBackendState();
  });

  test('CT-001: Upload de PDF valido exibe previa, toast de sucesso, persiste e permite remocao', async ({
    page,
  }) => {
    await openReadyChat(page);
    const toast = toastRegion(page);

    await page.locator('input[type="file"]').setInputFiles(fixturePath('cafe.pdf'));

    await expect(toast.getByText('1 file uploaded successfully')).toBeVisible();
    await expect(page.getByText('cafe.pdf', { exact: true })).toBeVisible();
    expect(await getPersistedDocCount()).toBe(1);

    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, 'ct001-upload-sucesso.png'),
      fullPage: true,
    });

    const previewCard = page
      .locator('div')
      .filter({ has: page.getByText('cafe.pdf', { exact: true }) })
      .filter({ has: page.getByRole('button') })
      .last();
    await previewCard.getByRole('button').click();
    await expect(toast.getByText('cafe.pdf has been removed')).toBeVisible();
    await expect(page.getByText('cafe.pdf', { exact: true })).toHaveCount(0);
  });

  test('CT-002: Rejeicao local de arquivo nao-PDF (.txt) sem disparar requisicao ao servidor', async ({
    page,
  }) => {
    await openReadyChat(page);
    const toast = toastRegion(page);

    let ingestRequests = 0;
    page.on('request', (req) => {
      if (req.url().includes('/api/ingest')) ingestRequests += 1;
    });

    await page.locator('input[type="file"]').setInputFiles(fixturePath('arquivo.txt'));

    await expect(toast.getByText('Invalid file type')).toBeVisible();
    await expect(toast.getByText('Please upload PDF files only')).toBeVisible();
    expect(ingestRequests).toBe(0);
    expect(await getPersistedDocCount()).toBe(0);
  });

  test('CT-003: Rejeicao de PDF corrompido pela interface sem persistencia', async ({
    page,
  }) => {
    await openReadyChat(page);
    const toast = toastRegion(page);

    await page.locator('input[type="file"]').setInputFiles(fixturePath('falso.pdf'));

    await expect(toast.getByText('Upload failed')).toBeVisible();
    await expect(toast.getByText(/No valid documents extracted from uploaded files/i)).toBeVisible();
    await expect(page.getByText('falso.pdf', { exact: true })).toHaveCount(0);
    expect(await getPersistedDocCount()).toBe(0);
  });

  test('CT-005: Lote com 4 PDFs validos (abaixo do limite) persiste e lista os 4 arquivos', async ({
    page,
  }) => {
    await openReadyChat(page);
    const toast = toastRegion(page);

    const files = [1, 2, 3, 4].map((i) => fixturePath(`doc_${i}.pdf`));
    await page.locator('input[type="file"]').setInputFiles(files);

    await expect(toast.getByText('4 files uploaded successfully')).toBeVisible();
    for (let i = 1; i <= 4; i++) {
      await expect(page.getByText(`doc_${i}.pdf`, { exact: true })).toBeVisible();
    }
    expect(await getPersistedDocCount()).toBe(4);
  });

  test('CT-006: Lote com 5 PDFs validos (no limite maximo) persiste todos os 5 arquivos', async ({
    page,
  }) => {
    await openReadyChat(page);
    const toast = toastRegion(page);

    const files = [1, 2, 3, 4, 5].map((i) => fixturePath(`doc_${i}.pdf`));
    await page.locator('input[type="file"]').setInputFiles(files);

    await expect(toast.getByText('5 files uploaded successfully')).toBeVisible();
    for (let i = 1; i <= 5; i++) {
      await expect(page.getByText(`doc_${i}.pdf`, { exact: true })).toBeVisible();
    }
    expect(await getPersistedDocCount()).toBe(5);
  });

  test('CT-007: Lote com 6 PDFs (acima do limite) e rejeitado com mensagem de erro', async ({
    page,
  }) => {
    await openReadyChat(page);
    const toast = toastRegion(page);

    const files = [1, 2, 3, 4, 5, 6].map((i) => fixturePath(`doc_${i}.pdf`));
    await page.locator('input[type="file"]').setInputFiles(files);

    await expect(toast.getByText('Upload failed')).toBeVisible();
    await expect(toast.getByText(/Maximum 5 files allowed/i)).toBeVisible();
    expect(await getPersistedDocCount()).toBe(0);
  });

  test('CT-008: PDF de 9,9 MB (abaixo do limite) e aceito com sucesso', async ({
    page,
  }) => {
    await openReadyChat(page);
    const toast = toastRegion(page);

    await page.locator('input[type="file"]').setInputFiles(fixturePath('size_9_9mb.pdf'));

    await expect(toast.getByText('1 file uploaded successfully')).toBeVisible();
    await expect(page.getByText('size_9_9mb.pdf', { exact: true })).toBeVisible();
    expect(await getPersistedDocCount()).toBe(1);
  });

  test('CT-009 [BUG-001 aberto]: PDF de exatamente 10 MB deveria ser bloqueado pela regra < 10MB', async ({
    page,
  }) => {
    test.fail(true, 'BUG-001 aberto: backend aceita 10 MB exatos por usar > em vez de >=');
    await openReadyChat(page);
    const toast = toastRegion(page);

    await page.locator('input[type="file"]').setInputFiles(fixturePath('size_10_0mb_exact.pdf'));

    await expect(toast.getByText('Upload failed')).toBeVisible({ timeout: 5000 });
    await expect(toast.getByText(/less than 10MB/i)).toBeVisible({ timeout: 5000 });
  });

  test('CT-010: PDF de 10,1 MB (acima do limite) e rejeitado com aviso de tamanho', async ({
    page,
  }) => {
    await openReadyChat(page);
    const toast = toastRegion(page);

    await page.locator('input[type="file"]').setInputFiles(fixturePath('size_10_1mb.pdf'));

    await expect(toast.getByText('Upload failed')).toBeVisible();
    await expect(toast.getByText(/less than 10MB/i)).toBeVisible();
    expect(await getPersistedDocCount()).toBe(0);
  });

  test('CT-014 [BUG-002 aberto]: Lote misto deveria alertar sucesso parcial e omitir arquivo corrompido', async ({
    page,
  }) => {
    test.fail(true, 'BUG-002 aberto: interface exibe sucesso para todos os 5 arquivos');
    await openReadyChat(page);
    const toast = toastRegion(page);

    const mixed = [1, 2, 3, 4]
      .map((i) => fixturePath(`doc_${i}.pdf`))
      .concat(fixturePath('falso.pdf'));
    await page.locator('input[type="file"]').setInputFiles(mixed);

    await expect(toast.getByText(/4 files/i)).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('falso.pdf', { exact: true })).toHaveCount(0);
  });

  test('CT-015: Lote inteiramente corrompido e rejeitado sem persistencia', async ({
    page,
  }) => {
    await openReadyChat(page);
    const toast = toastRegion(page);

    await page
      .locator('input[type="file"]')
      .setInputFiles([fixturePath('falso1.pdf'), fixturePath('falso2.pdf')]);

    await expect(toast.getByText('Upload failed')).toBeVisible();
    await expect(toast.getByText(/No valid documents extracted from uploaded files/i)).toBeVisible();
    expect(await getPersistedDocCount()).toBe(0);
  });
});
