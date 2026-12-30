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
  const size = viewport ?? { width: 390, height: 844 };
  const mobile = size.width <= 600;
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: size,
    isMobile: mobile,
    hasTouch: mobile,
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
  await expect(page.getByText('0 of 10 checkpoints passed')).toBeVisible();
}
async function practice(page: Page) {
  await page.getByRole('button', { name: /Values and expressions/ }).click();
  await page.getByRole('radio', { name: '36', exact: true }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
}
async function answer(page: Page, label: string) {
  const reveal = page.getByRole('button', { name: 'Show answer choices' });
  if (await reveal.isVisible()) await reveal.click();
  await page.getByRole('radio', { name: label, exact: true }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
}
async function noOverflow(page: Page) {
  const layout = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return {
      width,
      scrollWidth: document.documentElement.scrollWidth,
      // Diagnostic only: overflowing code text inside its own scroll region
      // is allowed. Report boxes outside the viewport on an actual page error.
      outside: Array.from(document.querySelectorAll('body *'))
        .filter((element) => {
          if (element.closest('pre')) return false;
          const box = element.getBoundingClientRect();
          return box.width > 0 && (box.right > width + 1 || box.left < -1);
        })
        .slice(0, 10)
        .map((element) => ({
          tag: element.tagName,
          className: element.getAttribute('class'),
          width: Math.round(element.getBoundingClientRect().width),
        })),
    };
  });
  expect(layout.scrollWidth, JSON.stringify(layout)).toBeLessThanOrEqual(
    layout.width,
  );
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
      a.page.getByText('Saved to your private server.', { exact: true }),
    ).toBeVisible();
    await a.page
      .getByRole('button', { name: 'Start independent check' })
      .click();
    await answer(a.page, '27');
    await a.page.getByRole('button', { name: 'Next question' }).click();
    await answer(a.page, 'Replace + with *; the total should be 30.');
    await expect(a.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    releaseWrite?.();
    await expect(b.page.getByText(/Server revision changed/)).toBeVisible();
    await expect(
      b.page.getByRole('button', { name: 'Replace shared progress' }),
    ).toBeVisible();
    b.page.once('dialog', (dialog) => dialog.dismiss());
    await b.page
      .getByRole('button', { name: 'Replace shared progress' })
      .click();
    await expect(b.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    await expect(
      b.page.getByRole('button', { name: 'Discard pending change' }),
    ).toBeVisible();
    b.page.once('dialog', (dialog) => dialog.accept());
    await b.page
      .getByRole('button', { name: 'Discard pending change' })
      .click();
    await expect(b.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    await expect(
      b.page.getByRole('button', { name: /Conditions and boolean logic/ }),
    ).toBeEnabled();
    await noOverflow(b.page);
    b.page.once('dialog', (dialog) => dialog.accept());
    await b.page.getByRole('button', { name: 'Reset progress' }).click();
    await expect(b.page.getByText('0 of 10 checkpoints passed')).toBeVisible();
    await a.page.getByRole('button', { name: 'Refresh progress' }).click();
    await expect(a.page.getByText('0 of 10 checkpoints passed')).toBeVisible();
    await a.page.getByRole('button', { name: 'Sign out' }).click();
    await expect(
      a.page.getByRole('heading', { name: 'Sign in' }),
    ).toBeVisible();
    await expect(b.page.getByText('0 of 10 checkpoints passed')).toBeVisible();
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
      a.page.getByText('Saved to your private server.', { exact: true }),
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
      a.page.getByText(
        'Selected: 1 checkpoint passed, 1 practiced, 0 reviews.',
      ),
    ).toBeVisible();
    await a.page
      .getByRole('button', { name: 'Import selected progress' })
      .click();
    await expect(
      a.page.getByRole('button', { name: /Values and expressions/ }),
    ).toContainText('Checkpoint passed');
    await noOverflow(a.page);
    await a.page.getByRole('button', { name: 'Sign out' }).click();
    await expect(
      a.page.getByRole('heading', { name: 'Sign in' }),
    ).toBeVisible();
    await expect(a.page.getByText('1 of 10 checkpoints passed')).toHaveCount(0);
  } finally {
    await a?.context.close();
    await fixture.close();
  }
});

test('same-total review conflicts show different outcomes before either choice', async ({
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
    await practice(a.page);
    await expect(
      a.page.getByText('Saved to your private server.', { exact: true }),
    ).toBeVisible();
    await a.page
      .getByRole('button', { name: 'Start independent check' })
      .click();
    await answer(a.page, '27');
    await a.page.getByRole('button', { name: 'Next question' }).click();
    await answer(a.page, 'Replace + with *; the total should be 30.');
    await expect(a.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    await a.page.getByRole('button', { name: 'Return to path' }).click();
    await b.page.getByRole('button', { name: 'Refresh progress' }).click();
    await expect(b.page.getByText('1 of 10 checkpoints passed')).toBeVisible();

    const writeGate = new Promise<void>((resolve) => {
      releaseWrite = resolve;
    });
    await b.page.route('**/api/progress', async (route) => {
      if (route.request().method() === 'PUT') await writeGate;
      await route.continue();
    });
    await b.page
      .getByRole('button', { name: 'Start recommended review' })
      .click();
    await answer(b.page, '20');
    await expect(b.page.getByText('Working…')).toBeVisible();
    await a.page
      .getByRole('button', { name: 'Start recommended review' })
      .click();
    await answer(a.page, '22');
    await expect(
      a.page.getByText('Saved to your private server.', { exact: true }),
    ).toBeVisible();
    releaseWrite?.();

    await expect(b.page.getByText(/Server revision changed/)).toBeVisible();
    await expect(
      b.page.getByText('Pending: 1 checkpoint passed, 1 practiced, 1 reviews.'),
    ).toBeVisible();
    await expect(
      b.page.getByText(
        'Server: 1 checkpoint passed, 1 practiced, 1 reviews (revision 3).',
      ),
    ).toBeVisible();
    const comparison = b.page.getByRole('region', {
      name: 'Progress differences',
    });
    await expect(comparison).toBeVisible();
    await expect(
      comparison.getByText('Values and expressions', { exact: true }),
    ).toBeVisible();
    await expect(
      comparison.getByText(
        'Pending: Checkpoint passed, incorrect review (saved order 1).',
      ),
    ).toBeVisible();
    await expect(
      comparison.getByText(
        'Server: Checkpoint passed, correct review (saved order 1).',
      ),
    ).toBeVisible();
    await noOverflow(b.page);
    b.page.once('dialog', (dialog) => dialog.dismiss());
    await b.page
      .getByRole('button', { name: 'Replace shared progress' })
      .click();
    await expect(comparison).toBeVisible();
    b.page.once('dialog', (dialog) => dialog.accept());
    await b.page
      .getByRole('button', { name: 'Discard pending change' })
      .click();
    await expect(comparison).toHaveCount(0);
    const response = await b.context.request.get(
      fixture.origin + '/api/progress',
      {
        headers: { 'X-Run-Request': '1' },
        ignoreHTTPSErrors: true,
      },
    );
    expect(response.ok()).toBe(true);
    expect(await response.json()).toEqual({
      revision: 3,
      progress: {
        version: 1,
        practiced: [LESSON_IDS[0]],
        mastered: [LESSON_IDS[0]],
        reviews: [{ lessonId: LESSON_IDS[0], correct: true }],
      },
    });
    expect(
      await b.page.evaluate(() => sessionStorage.getItem('run:shared-pending')),
    ).toBeNull();
  } finally {
    releaseWrite?.();
    await a?.context.close();
    await b?.context.close();
    await fixture.close();
  }
});

test('confirmed conflict replacement checks the latest revision and clears the pending draft', async ({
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
    // Hold B's initial practice write while A saves a revision on the actual service.
    let gate = new Promise<void>((resolve) => {
      releaseWrite = resolve;
    });
    await b.page.route('**/api/progress', async (route) => {
      if (route.request().method() === 'PUT') await gate;
      await route.continue();
    });
    await practice(b.page);
    await expect(b.page.getByText('Working…')).toBeVisible();
    await practice(a.page);
    await expect(
      a.page.getByText('Saved to your private server.', { exact: true }),
    ).toBeVisible();
    releaseWrite?.();
    await expect(b.page.getByText(/Server revision changed/)).toBeVisible();
    const comparison = b.page.getByRole('region', {
      name: 'Progress differences',
    });
    await expect(
      comparison.getByText(
        'No lesson or review differences. The server revision still changed.',
      ),
    ).toBeVisible();

    // B confirms the replacement, but A advances the server once more while
    // the replacement request is delayed. CAS must reject it a second time.
    gate = new Promise<void>((resolve) => {
      releaseWrite = resolve;
    });
    b.page.once('dialog', (dialog) => dialog.accept());
    await b.page
      .getByRole('button', { name: 'Replace shared progress' })
      .click();
    await expect(b.page.getByText('Working…')).toBeVisible();
    await a.page
      .getByRole('button', { name: 'Start independent check' })
      .click();
    await answer(a.page, '27');
    await a.page.getByRole('button', { name: 'Next question' }).click();
    await answer(a.page, 'Replace + with *; the total should be 30.');
    await expect(a.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    releaseWrite?.();
    await expect(b.page.getByText(/Server revision changed/)).toBeVisible();
    await expect(b.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    await expect(b.page.getByText(/\(revision 2\)/)).toBeVisible();
    await expect(
      comparison.getByText('Values and expressions', { exact: true }),
    ).toBeVisible();
    await expect(
      comparison.getByText('Pending: Practiced, no review.'),
    ).toBeVisible();
    await expect(
      comparison.getByText('Server: Checkpoint passed, no review.'),
    ).toBeVisible();

    // Deliberate replacement now applies against revision 2, creating revision 3.
    b.page.once('dialog', (dialog) => dialog.accept());
    await b.page
      .getByRole('button', { name: 'Replace shared progress' })
      .click();
    await expect(
      b.page.getByText('Saved to your private server.', { exact: true }),
    ).toBeVisible();
    await expect(b.page.getByText('0 of 10 checkpoints passed')).toBeVisible();
    const response = await b.context.request.get(
      fixture.origin + '/api/progress',
      { headers: { 'X-Run-Request': '1' }, ignoreHTTPSErrors: true },
    );
    expect(response.ok()).toBe(true);
    expect(await response.json()).toEqual({
      revision: 3,
      progress: { version: 1, practiced: [LESSON_IDS[0]], mastered: [] },
    });
    expect(
      await b.page.evaluate(() => sessionStorage.getItem('run:shared-pending')),
    ).toBeNull();
    await a.page.getByRole('button', { name: 'Refresh progress' }).click();
    await expect(a.page.getByText('0 of 10 checkpoints passed')).toBeVisible();
  } finally {
    releaseWrite?.();
    await a?.context.close();
    await b?.context.close();
    await fixture.close();
  }
});

test('older file read cannot replace newer import and successful import retry resets active lesson', async ({
  browser,
  viewport,
}) => {
  const fixture = await launchSharedFixture();
  let deviceA: Awaited<ReturnType<typeof device>> | undefined;
  try {
    deviceA = await device(browser, fixture.origin, viewport);
    const { page } = deviceA;
    await signIn(page);
    // Only the synthetic slow file waits for a test event. The real readImport
    // handler must accept the latest selection, not the last completed read.
    await page.evaluate(() => {
      const original = File.prototype.text;
      File.prototype.text = async function () {
        if (this.name === 'slow.json') {
          await new Promise<void>((resolve) =>
            window.addEventListener('run-release-file', () => resolve(), {
              once: true,
            }),
          );
          const result = await original.call(this);
          document.documentElement.dataset.slowFileRead = 'done';
          return result;
        }
        return original.call(this);
      };
    });
    await page.getByText('Import existing progress', { exact: true }).click();
    const input = page.getByLabel('Choose an exported Rún progress file');
    const empty = { version: 1, practiced: [], mastered: [] };
    const mastered = {
      version: 1,
      practiced: [LESSON_IDS[0]],
      mastered: [LESSON_IDS[0]],
    };
    await input.setInputFiles({
      name: 'slow.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(empty)),
    });
    await input.setInputFiles({
      name: 'newest.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(mastered)),
    });
    await expect(
      page.getByText('Selected: 1 checkpoint passed, 1 practiced, 0 reviews.'),
    ).toBeVisible();
    await page.evaluate(() =>
      window.dispatchEvent(new Event('run-release-file')),
    );
    await expect(page.locator('html')).toHaveAttribute(
      'data-slow-file-read',
      'done',
    );
    await expect(
      page.getByText('Selected: 1 checkpoint passed, 1 practiced, 0 reviews.'),
    ).toBeVisible();
    page.once('dialog', (dialog) => dialog.accept());
    await page
      .getByRole('button', { name: 'Import selected progress' })
      .click();
    await expect(page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    await page
      .getByRole('button', { name: /Conditions and boolean logic/ })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Conditions and boolean logic' }),
    ).toBeVisible();
    await page.getByText('Import existing progress', { exact: true }).click();
    await input.setInputFiles({
      name: 'reset.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(empty)),
    });
    await page.route('**/api/progress', (route) =>
      route.request().method() === 'PUT' ? route.abort() : route.continue(),
    );
    page.once('dialog', (dialog) => dialog.accept());
    await page
      .getByRole('button', { name: 'Import selected progress' })
      .click();
    await expect(
      page.getByText(/Not saved. Your pending change/),
    ).toBeVisible();
    await page.unroute('**/api/progress');
    await page.getByRole('button', { name: 'Retry save' }).click();
    await expect(page.getByText('0 of 10 checkpoints passed')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Conditions and boolean logic' }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: /Conditions and boolean logic/ }),
    ).toBeDisabled();
  } finally {
    await deviceA?.context.close();
    await fixture.close();
  }
});

test('mismatched save confirmations retain pending data and block learning', async ({
  browser,
  viewport,
}) => {
  const fixture = await launchSharedFixture();
  let deviceA: Awaited<ReturnType<typeof device>> | undefined;
  try {
    deviceA = await device(browser, fixture.origin, viewport);
    const { page } = deviceA;
    await signIn(page);
    // These are synthetic malformed application responses, not server writes.
    let wrongRevision = true;
    await page.route('**/api/progress', async (route) => {
      if (route.request().method() !== 'PUT') return route.continue();
      const draft = route.request().postDataJSON() as {
        revision: number;
        progress: unknown;
      };
      const response = wrongRevision
        ? { revision: draft.revision + 2, progress: draft.progress }
        : {
            revision: draft.revision + 1,
            progress: { version: 1, practiced: [], mastered: [] },
          };
      await route.fulfill({ status: 200, json: response });
    });
    await practice(page);
    await expect(
      page.getByText(/Not saved. Your pending change/),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Start independent check' }),
    ).toBeDisabled();
    const pending = await page.evaluate(() =>
      sessionStorage.getItem('run:shared-pending'),
    );
    expect(pending).not.toBeNull();
    wrongRevision = false;
    await page.getByRole('button', { name: 'Retry save' }).click();
    await expect(
      page.getByText(/Not saved. Your pending change/),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Start independent check' }),
    ).toBeDisabled();
    expect(
      await page.evaluate(() => sessionStorage.getItem('run:shared-pending')),
    ).toBe(pending);
    await page.unroute('**/api/progress');
    await page.getByRole('button', { name: 'Retry save' }).click();
    await expect(
      page.getByText('Saved to your private server.', { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Values and expressions/ }),
    ).toContainText('Practiced');
    expect(
      await page.evaluate(() => sessionStorage.getItem('run:shared-pending')),
    ).toBeNull();
  } finally {
    await deviceA?.context.close();
    await fixture.close();
  }
});

// Headless Chromium does not consistently report native tab activation across
// separate browser contexts. Drive the document visibility boundary explicitly;
// the production event listener, network requests and SQLite service are real.
async function changeVisibility(page: Page, state: 'hidden' | 'visible') {
  return page.evaluate((visibility) => {
    const requests: string[] = [];
    const originalFetch = window.fetch;
    window.fetch = (input, init) => {
      const url = new URL(
        input instanceof Request ? input.url : String(input),
        window.location.href,
      );
      if (url.pathname === '/api/progress') {
        requests.push(init?.method ?? 'GET');
      }
      return originalFetch.call(window, input, init);
    };
    try {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: visibility,
      });
      document.dispatchEvent(new Event('visibilitychange'));
      return requests;
    } finally {
      window.fetch = originalFetch;
    }
  }, state);
}

test('returning to a tab refreshes shared progress but never refreshes or resends a pending draft', async ({
  browser,
  viewport,
}) => {
  const fixture = await launchSharedFixture();
  let a: Awaited<ReturnType<typeof device>> | undefined;
  let b: Awaited<ReturnType<typeof device>> | undefined;
  try {
    a = await device(browser, fixture.origin, viewport);
    b = await device(browser, fixture.origin, viewport);
    await signIn(a.page);
    await signIn(b.page);
    expect(await changeVisibility(b.page, 'hidden')).toEqual([]);
    await practice(a.page);
    await expect(
      a.page.getByText('Saved to your private server.', { exact: true }),
    ).toBeVisible();
    await a.page
      .getByRole('button', { name: 'Start independent check' })
      .click();
    await answer(a.page, '27');
    await a.page.getByRole('button', { name: 'Next question' }).click();
    await answer(a.page, 'Replace + with *; the total should be 30.');
    await expect(a.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    await expect(b.page.getByText('0 of 10 checkpoints passed')).toBeVisible();
    expect(await changeVisibility(b.page, 'visible')).toEqual(['GET']);
    await expect(b.page.getByText('Shared progress refreshed.')).toBeVisible();
    await expect(b.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    await expect(
      b.page.getByRole('button', { name: /Conditions and boolean logic/ }),
    ).toBeEnabled();

    // Create a genuine unconfirmed reset on B, without changing the service.
    await b.page.route('**/api/progress', (route) =>
      route.request().method() === 'PUT' ? route.abort() : route.continue(),
    );
    b.page.once('dialog', (dialog) => dialog.accept());
    await b.page.getByRole('button', { name: 'Reset progress' }).click();
    await expect(
      b.page.getByText(/Not saved. Your pending change/),
    ).toBeVisible();
    const pending = await b.page.evaluate(() =>
      sessionStorage.getItem('run:shared-pending'),
    );
    expect(pending).not.toBeNull();
    await expect(b.page.getByText(/\(revision 2\)/)).toBeVisible();
    await b.page.unroute('**/api/progress');
    expect(await changeVisibility(b.page, 'hidden')).toEqual([]);
    a.page.once('dialog', (dialog) => dialog.accept());
    await a.page.getByRole('button', { name: 'Reset progress' }).click();
    await expect(a.page.getByText('0 of 10 checkpoints passed')).toBeVisible();
    await expect(
      a.page.getByText('Saved to your private server.', { exact: true }),
    ).toBeVisible();

    // The visibility callback runs synchronously up to its first fetch. Neither
    // GET nor PUT may be issued with a pending draft, even back online.
    expect(await changeVisibility(b.page, 'visible')).toEqual([]);
    await expect(
      b.page.getByText(/Not saved. Your pending change/),
    ).toBeVisible();
    await expect(
      b.page.getByRole('button', { name: 'Retry save' }),
    ).toBeVisible();
    await expect(b.page.getByText(/\(revision 2\)/)).toBeVisible();
    expect(
      await b.page.evaluate(() => sessionStorage.getItem('run:shared-pending')),
    ).toBe(pending);
    const response = await a.context.request.get(
      fixture.origin + '/api/progress',
      { headers: { 'X-Run-Request': '1' }, ignoreHTTPSErrors: true },
    );
    expect(response.ok()).toBe(true);
    expect(await response.json()).toEqual({
      revision: 3,
      progress: { version: 1, practiced: [], mastered: [] },
    });
    b.page.once('dialog', (dialog) => dialog.accept());
    await b.page
      .getByRole('button', { name: 'Discard pending change' })
      .click();
    await expect(b.page.getByText('0 of 10 checkpoints passed')).toBeVisible();
    expect(
      await b.page.evaluate(() => sessionStorage.getItem('run:shared-pending')),
    ).toBeNull();
  } finally {
    await a?.context.close();
    await b?.context.close();
    await fixture.close();
  }
});

test('private service refuses live maintenance and restored SQLite progress survives service restart', async ({
  browser,
  viewport,
}) => {
  const fixture = await launchSharedFixture();
  let a: Awaited<ReturnType<typeof device>> | undefined;
  try {
    a = await device(browser, fixture.origin, viewport);
    await signIn(a.page);
    await practice(a.page);
    await expect(
      a.page.getByText('Saved to your private server.', { exact: true }),
    ).toBeVisible();
    await a.page
      .getByRole('button', { name: 'Start independent check' })
      .click();
    await answer(a.page, '27');
    await a.page.getByRole('button', { name: 'Next question' }).click();
    await answer(a.page, 'Replace + with *; the total should be 30.');
    await expect(a.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    const whileRunning = fixture.maintenance('backup');
    expect(whileRunning.status).not.toBe(0);
    expect(whileRunning.stderr).toContain('database is in use');
    await fixture.stopService();
    const backedUp = fixture.maintenance('backup');
    expect(backedUp.status, backedUp.stderr).toBe(0);
    const name = /Backup created: (\S+)/.exec(backedUp.stdout)?.[1];
    if (!name) throw new Error('Expected backup name');
    await fixture.startService();
    await a.page.reload();
    await a.page.getByLabel('Owner password').fill(PASSWORD);
    await a.page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(a.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    const liveRestore = fixture.maintenance('restore', name, '--confirm');
    expect(liveRestore.status).not.toBe(0);
    expect(liveRestore.stderr).toContain('database is in use');
    a.page.once('dialog', (dialog) => dialog.accept());
    await a.page.getByRole('button', { name: 'Reset progress' }).click();
    await expect(a.page.getByText('0 of 10 checkpoints passed')).toBeVisible();
    await fixture.stopService();
    const restored = fixture.maintenance('restore', name, '--confirm');
    expect(restored.status, restored.stderr).toBe(0);
    expect(restored.stdout).toContain('Pre-restore backup:');
    await fixture.startService();
    await a.page.reload();
    await a.page.getByLabel('Owner password').fill(PASSWORD);
    await a.page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(a.page.getByText('1 of 10 checkpoints passed')).toBeVisible();
    await expect(
      a.page.getByRole('button', { name: /Conditions and boolean logic/ }),
    ).toBeEnabled();
    await noOverflow(a.page);
  } finally {
    await a?.context.close();
    await fixture.close();
  }
});

test('shared login, failed save and retry maintain accessible focus and touch targets', async ({
  browser,
  viewport,
}) => {
  const fixture = await launchSharedFixture();
  let a: Awaited<ReturnType<typeof device>> | undefined;
  try {
    a = await device(browser, fixture.origin, viewport);
    const { page } = a;
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeFocused();
    const password = page.getByLabel('Owner password');
    expect((await password.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(
      await password.evaluate((element) =>
        parseFloat(getComputedStyle(element).fontSize),
      ),
    ).toBeGreaterThanOrEqual(16);
    await page.keyboard.press('Tab');
    await expect(password).toBeFocused();
    await page.keyboard.type(PASSWORD);
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: 'Sign in', exact: true }),
    ).toBeFocused();
    await page.keyboard.press('Enter');
    const sync = page.getByRole('heading', { name: 'Shared progress' });
    await expect(sync).toBeFocused();
    const disclosure = page.getByText('Import existing progress', {
      exact: true,
    });
    expect((await disclosure.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
    if (touch) await disclosure.tap();
    else await disclosure.press('Enter');
    await expect(
      page.getByLabel('Choose an exported Rún progress file'),
    ).toBeVisible();
    await noOverflow(page);
    if (touch)
      await page.getByRole('button', { name: /Values and expressions/ }).tap();
    else
      await page
        .getByRole('button', { name: /Values and expressions/ })
        .press('Enter');
    await expect(
      page.getByRole('heading', { name: 'Values and expressions' }),
    ).toBeFocused();
    await page.route('**/api/progress', (route) =>
      route.request().method() === 'PUT' ? route.abort() : route.continue(),
    );
    const choice = page.locator('label.choice').filter({ hasText: /^36$/ });
    expect((await choice.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    if (touch) await choice.tap();
    else await page.getByRole('radio', { name: '36', exact: true }).check();
    const submit = page.getByRole('button', { name: 'Check answer' });
    if (touch) await submit.tap();
    else await submit.press('Enter');
    await expect(
      page.getByText(/Not saved. Your pending change/),
    ).toBeVisible();
    await expect(sync).toBeFocused();
    await page.unroute('**/api/progress');
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: 'Retry save' }),
    ).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(
      page.getByText('Saved to your private server.', { exact: true }),
    ).toBeVisible();
    await expect(sync).toBeFocused();
    await expect(
      page.getByRole('button', { name: /Values and expressions/ }),
    ).toContainText('Practiced');
    await noOverflow(page);
  } finally {
    await a?.context.close();
    await fixture.close();
  }
});
