import { expect, test } from '@playwright/test';
import { choose, chooseMaadi } from './places';

test('@p12 search from home, compare branch prices, change area, language and history', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.name));
  await page.goto('/ar');
  await chooseMaadi(page);
  await page.getByLabel('اسم المنتج').fill('تيشرت أبيض');
  await page.getByLabel('اسم المنتج').press('Enter');
  await expect(page).toHaveURL(/\/ar\/search\?q=/);
  const cards = page.locator('app-product-card');
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({ hasText: 'فرع شارع 9' })).toContainText('250');
  await expect(cards.filter({ hasText: 'فرع دجلة' })).toContainText('230');
  const shared = page.url();
  await expect
    .poll(() =>
      cards
        .locator('img')
        .evaluateAll((all) => all.map((i) => (i as HTMLImageElement).naturalWidth)),
    )
    .toEqual([320, 320]);

  await choose(page, 'المنطقة', 'معادي السرايات الغربية');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('فرع الكورنيش');
  await expect(page.getByLabel('اسم المنتج')).toHaveValue('تيشرت أبيض');
  await page.goBack();
  await expect(cards).toHaveCount(2);
  await expect(page.getByRole('combobox', { name: 'المنطقة', exact: true })).toContainText(
    'الشرقية',
  );
  await page.goForward();
  await expect(cards).toHaveCount(1);

  await page.goto(shared);
  await expect(cards).toHaveCount(2);
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/search\?q=/);
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText('Available');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('@p12 a shared link keeps the area saved on this device', async ({ page, browser }) => {
  await page.goto('/ar/search');
  await expect(page.getByText('اختر المحافظة والحي والمنطقة لعرض النتائج.')).toBeVisible();
  await chooseMaadi(page);
  await expect(page.locator('app-product-card').first()).toBeVisible();
  const other = await browser.newPage({ baseURL: new URL(page.url()).origin });
  await other.goto('/ar');
  await chooseMaadi(other);
  await choose(other, 'المنطقة', 'معادي السرايات الغربية');
  const saved = () => other.evaluate(() => localStorage.getItem('hn-place'));
  const before = await saved();
  await other.goto(page.url());
  await expect(other.getByRole('combobox', { name: 'المنطقة', exact: true })).toContainText(
    'الشرقية',
  );
  expect(await saved()).toBe(before);
  await other.close();
});

test('@p12 browse nested categories and filter the results', async ({ page }) => {
  const response = await page.goto('/ar');
  expect(response!.ok()).toBe(true);
  await chooseMaadi(page);
  await page.getByRole('link', { name: 'ملابس وإكسسوارات' }).click();
  await expect(page).toHaveURL(/\/ar\/categories#/);
  await page.getByRole('button', { name: 'أقسام ملابس رجالي' }).click();
  await page.getByRole('link', { name: 'تيشرتات' }).click();
  const cards = page.locator('app-product-card');
  await expect(cards).toHaveCount(4);
  for (const card of await cards.all()) await expect(card).toContainText('تيشرت');
  await expect(page.getByText('ملابس وإكسسوارات / ملابس رجالي / تيشرتات')).toBeVisible();
  await page.reload();
  await expect(cards).toHaveCount(4);
  await page.getByRole('button', { name: 'إزالة التصنيف' }).click();
  await expect(cards).toHaveCount(20);
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(cards).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'التالي' })).toBeDisabled();
  await page.goBack();
  await expect(cards).toHaveCount(20);
});

test('@p12 empty, invalid and edited searches stay clear and safe', async ({ page }) => {
  const response = await page.goto('/ar/search?area=../admin&category=%3Cscript%3E&page=-5');
  expect(response!.status()).toBe(200);
  expect(response!.headers()['x-robots-tag']).toBe('noindex');
  await chooseMaadi(page);
  const box = page.getByLabel('اسم المنتج');
  await box.fill('زرافة بنفسجية');
  await box.press('Enter');
  await expect(page.getByText(/لا توجد منتجات مطابقة/)).toBeVisible();
  await box.fill('!!!');
  await box.press('Enter');
  await expect(page.getByText(/اكتب كلمة واضحة/)).toBeVisible();
  const html = await (await page.goto('/en/categories'))!.text();
  expect(html.includes('Clothing and accessories')).toBe(true);
});
