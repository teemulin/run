import { expect, test } from '@playwright/test';
import type { Browser, Page, ViewportSize } from '@playwright/test';
import { launchSharedFixture, PASSWORD } from './fixture';
import { LESSON_IDS } from '../../../shared/lesson-ids';

async function device(
  browser: Browser,
  origin: string,
  viewport: ViewportSize | null | undefined,
) {
  // The only ignored certificate error is the disposable self-signed loopback
  // proxy. Reject every other network origin; production uses trusted HTTPS.
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: viewport ?? { width: 390, height: 844 },
  });
  await context.route('**/*', (route) => {
    if (new URL(route.request().url()).origin === origin)
      return route.continue();
    return route.abort();
  });
  try {
    const page = await context.newPage();
    await page.goto(origin);
    return { context, page };
  } catch (error) {
    await context.close();
    throw error;
  }
}
async function signIn(page: Page) {
  await page.getByLabel('Owner password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('0 of 10 mastered')).toBeVisible();
}
async function practice(page: Page) {
  await page.getByRole('button', { name: /Values and expressions/ }).click();
  await page.getByRole('radio', { name: '36', exact: true }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
}
async function answer(page: Page, label: string) {
  await page.getByRole('radio', { name: label, exact: true }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
}

test('two actual private-browser sessions preserve CAS, conflict, logout and reset', async ({
  browser,
  viewport,
}) => {
  const fixture = await launchSharedFixture();
  let a: Awaited<ReturnType<typeof device>> | undefined;
  let b: Awaited<ReturnType<typeof device>> | undefined;
  let releaseWrite: (() => void) | undefined;
  try {
    a = await device(browser, fixture.origin, viewport);
    b = await device(browser, fixture.origin, viewport);
    await signIn(a.page);
    await signIn(b.page);
    const cookies = await a.context.cookies();
    expect(cookies.find((c) => c.name === '__Host-run-session')).toMatchObject({
      secure: true,
      httpOnly: true,
      sameSite: 'Strict',
    });
    const writeGate = new Promise<void>((resolve) => {
      releaseWrite = resolve;
    });
    await b.page.route('**/api/progress', async (route) => {
      if (route.request().method() === 'PUT') await writeGate;
      await route.continue();
    });
    await practice(b.page); // hold an actual write from the initial revision
    await expect(b.page.getByText('Working…')).toBeVisible();
    await practice(a.page);
    await expect(
      a.page.getByText('Saved to your private server.'),
    ).toBeVisible();
    await a.page
      .getByRole('button', { name: 'Start independent check' })
      .click();
    await answer(a.page, '27');
    await a.page.getByRole('button', { name: 'Next question' }).click();
    await answer(a.page, 'Replace + with *; the total should be 30.');
    await expect(a.page.getByText('1 of 10 mastered')).toBeVisible();
    releaseWrite?.();
    await expect(b.page.getByText(/Server revision changed/)).toBeVisible();
    await expect(
      b.page.getByRole('button', { name: 'Replace shared progress' }),
    ).toBeVisible();
    b.page.once('dialog', (dialog) => dialog.dismiss());
    await b.page
      .getByRole('button', { name: 'Replace shared progress' })
      .click();
    await expect(b.page.getByText('1 of 10 mastered')).toBeVisible();
    await expect(
      b.page.getByRole('button', { name: 'Discard pending change' }),
    ).toBeVisible();
    b.page.once('dialog', (dialog) => dialog.accept());
    await b.page
      .getByRole('button', { name: 'Discard pending change' })
      .click();
    await expect(b.page.getByText('1 of 10 mastered')).toBeVisible();
    await expect(
      b.page.getByRole('button', { name: /Conditions and boolean logic/ }),
    ).toBeEnabled();
    await noOverflow(b.page);
    b.page.once('dialog', (dialog) => dialog.accept());
    await b.page.getByRole('button', { name: 'Reset progress' }).click();
    await expect(b.page.getByText('0 of 10 mastered')).toBeVisible();
    await a.page.getByRole('button', { name: 'Refresh progress' }).click();
    await expect(a.page.getByText('0 of 10 mastered')).toBeVisible();
    await a.page.getByRole('button', { name: 'Sign out' }).click();
    await expect(
      a.page.getByRole('heading', { name: 'Sign in' }),
    ).toBeVisible();
    await expect(b.page.getByText('0 of 10 mastered')).toBeVisible();
  } finally {
    releaseWrite?.();
    await a?.context.close();
    await b?.context.close();
    await fixture.close();
  }
});

test('failed save keeps pending draft, reload recovers, explicit import and logout', async ({
  browser,
  viewport,
}) => {
  const fixture = await launchSharedFixture();
  let a: Awaited<ReturnType<typeof device>> | undefined;
  try {
    a = await device(browser, fixture.origin, viewport);
    await signIn(a.page);
    await a.page.route('**/api/progress', (route) =>
      route.request().method() === 'PUT' ? route.abort() : route.continue(),
    );
    await practice(a.page);
    await expect(
      a.page.getByText(/Not saved. Your pending change/),
    ).toBeVisible();
    await expect(
      a.page.getByRole('button', { name: 'Start independent check' }),
    ).toBeDisabled();
    await a.page.unroute('**/api/progress');
    a.page.on('dialog', async (dialog) => {
      await dialog.accept();
    });
    await a.page.reload();
    await expect(
      a.page.getByRole('button', { name: 'Retry save' }),
    ).toBeVisible();
    await a.page.getByRole('button', { name: 'Retry save' }).click();
    await expect(
      a.page.getByText('Saved to your private server.'),
    ).toBeVisible();
    await expect(
      a.page.getByRole('button', { name: /Values and expressions/ }),
    ).toContainText('Practiced');
    await a.page.getByText('Import existing progress', { exact: true }).click();
    await a.page
      .getByLabel('Choose an exported Rún progress file')
      .setInputFiles({
        name: 'invalid.json',
        mimeType: 'application/json',
        buffer: Buffer.from('{}'),
      });
    await expect(
      a.page.getByText('Invalid or unsupported Rún progress file.'),
    ).toBeVisible();
    await expect(
      a.page.getByRole('button', { name: /Values and expressions/ }),
    ).toContainText('Practiced');
    await a.page
      .getByLabel('Choose an exported Rún progress file')
      .setInputFiles({
        name: 'run-progress.json',
        mimeType: 'application/json',
        buffer: Buffer.from(
          JSON.stringify({
            version: 1,
            practiced: [LESSON_IDS[0]],
            mastered: [LESSON_IDS[0]],
          }),
        ),
      });
    await expect(
      a.page.getByText('Selected: 1 mastered, 1 practiced, 0 reviews.'),
    ).toBeVisible();
    await a.page
      .getByRole('button', { name: 'Import selected progress' })
      .click();
    await expect(
      a.page.getByRole('button', { name: /Values and expressions/ }),
    ).toContainText('Mastered');
    await noOverflow(a.page);
    await a.page.getByRole('button', { name: 'Sign out' }).click();
    await expect(
      a.page.getByRole('heading', { name: 'Sign in' }),
    ).toBeVisible();
    await expect(a.page.getByText('1 of 10 mastered')).toHaveCount(0);
  } finally {
    await a?.context.close();
    await fixture.close();
  }
});
