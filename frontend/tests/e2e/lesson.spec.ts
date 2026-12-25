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
  const feedback = page.getByRole('status');
  await expect(feedback).toBeAttached();
  await expect(feedback).toHaveText('');
  await expect(feedback).toHaveAttribute('aria-live', 'polite');
  const initialOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(initialOverflow).toBe(false);
  const check = page.getByRole('button', { name: 'Check answer' });
  await expect(check).toBeDisabled();
  await page.getByRole('radio', { name: '15', exact: true }).check();
  await check.click();
  await expect(feedback).toContainText('Not quite yet');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(feedback).toHaveText('');
  await expect(check).toBeDisabled();
  await page.getByRole('radio', { name: '36', exact: true }).check();
  await check.click();
  await expect(feedback).toContainText('Correct!');
  await page.getByRole('button', { name: 'Practice again' }).click();
  await expect(feedback).toHaveText('');
  await expect(check).toBeDisabled();
  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);
});

test('footer text has normal-text contrast against the page', async ({
  page,
}) => {
  await page.goto('/');
  const contrast = await page.locator('.lesson-footer').evaluate((footer) => {
    function luminance(rgb: string) {
      const channels = rgb
        .match(/\d+(?:\.\d+)?/g)
        ?.slice(0, 3)
        .map(Number);
      if (!channels || channels.length !== 3)
        throw new Error('Expected computed RGB color');
      const weights = [0.2126, 0.7152, 0.0722];
      return channels.reduce((sum, channel, index) => {
        const value = channel / 255;
        const linear =
          value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        return sum + linear * (weights[index] ?? 0);
      }, 0);
    }
    const text = luminance(getComputedStyle(footer).color);
    const background = luminance(
      getComputedStyle(document.documentElement).backgroundColor,
    );
    return (
      (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05)
    );
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
});
