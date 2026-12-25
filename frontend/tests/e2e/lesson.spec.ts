import { expect, test } from '@playwright/test';

test('loads the first lesson and supports feedback, retry and correct answer', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Values and expressions' }),
  ).toBeVisible();
  await expect(
    page.getByText('const total = price * quantity;', { exact: false }),
  ).toBeVisible();
  const check = page.getByRole('button', { name: 'Check answer' });
  await expect(check).toBeDisabled();
  await page.getByRole('radio', { name: '15', exact: true }).check();
  await check.click();
  await expect(page.getByRole('status')).toContainText('Not quite yet');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(check).toBeDisabled();
  await page.getByRole('radio', { name: '36', exact: true }).check();
  await check.click();
  await expect(page.getByRole('status')).toContainText('Correct!');
  await page.getByRole('button', { name: 'Practice again' }).click();
  await expect(check).toBeDisabled();
  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);
});
