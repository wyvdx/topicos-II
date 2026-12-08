import path from 'node:path';
import { expect, Locator, Page } from '@playwright/test';

export const LANGGRAPH_URL = `http://127.0.0.1:${process.env.PW_LANGGRAPH_PORT || 2125}`;
export const FIXTURES_DIR = path.resolve('test_fixtures');
export const SCREENSHOTS_DIR = path.resolve('reports/ui/screenshots');

export function fixturePath(name: string): string {
  return path.join(FIXTURES_DIR, name);
}

export function toastRegion(page: Page): Locator {
  return page.getByRole('region', { name: /Notifications/i });
}

export async function resetBackendState() {
  const res = await fetch(`${LANGGRAPH_URL}/__test__/reset`, { method: 'POST' });
  expect(res.ok).toBeTruthy();
}

export async function getPersistedDocCount(): Promise<number> {
  const res = await fetch(`${LANGGRAPH_URL}/__test__/documents`);
  expect(res.ok).toBeTruthy();
  const body = (await res.json()) as { count: number };
  return body.count;
}

export async function openReadyChat(page: Page) {
  await page.goto('/');
  const messageInput = page.getByPlaceholder('Send a message...');
  await expect(messageInput).toBeVisible();
  await expect(messageInput).toBeEnabled();
  return messageInput;
}
