import { expect, Page } from '@playwright/test';

export async function choose(page: Page, label: string, name: string) {
  const field = page.getByRole('combobox', { name: label, exact: true });
  await expect(field).toHaveAttribute('aria-disabled', 'false');
  await field.click();
  await page.getByRole('option', { name, exact: true }).click();
}

export async function chooseMaadi(page: Page) {
  await choose(page, 'المحافظة', 'القاهرة');
  await choose(page, 'الحي', 'قسم المعادي');
  await choose(page, 'المنطقة', 'معادي السرايات الشرقية');
}
