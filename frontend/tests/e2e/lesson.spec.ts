import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const first = 'Values and expressions';
const second = 'Conditions and boolean logic';
const third = 'Functions and parameters';

function lessonButton(page: Page, title: string) {
  return page.getByRole('button', { name: new RegExp(title) });
}
async function answer(page: Page, label: string) {
  const reveal = page.getByRole('button', { name: 'Show answer choices' });
  if (await reveal.isVisible()) await reveal.click();
  await page.getByRole('radio', { name: label, exact: true }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
}
async function revealAfterReasoning(page: Page, firstOption: string) {
  await expect(page.getByRole('radio')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Check answer' })).toHaveCount(
    0,
  );
  const reveal = page.getByRole('button', { name: 'Show answer choices' });
  await expect(reveal).toBeVisible();
  await reveal.click();
  await expect(
    page.getByRole('radio', { name: firstOption, exact: true }),
  ).toBeFocused();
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

async function monitorLocalPreview(page: Page, baseURL: string | undefined) {
  if (!baseURL) throw new Error('Expected the local preview URL');
  const origin = new URL(baseURL).origin;
  const unexpected: string[] = [];
  let staticRequests = 0;
  // Allow the built preview assets, but record and block other HTTP traffic.
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const type = request.resourceType();
    const staticPreview =
      url.origin === origin &&
      request.method() === 'GET' &&
      ((url.pathname === '/' && type === 'document') ||
        (url.pathname.startsWith('/assets/') &&
          ['script', 'stylesheet', 'font', 'image'].includes(type)) ||
        (url.pathname === '/favicon.ico' && type === 'image'));
    if (staticPreview) {
      staticRequests += 1;
      await route.continue();
    } else {
      unexpected.push(`${request.method()} ${request.url()}`);
      await route.abort();
    }
  });
  await page.routeWebSocket('**/*', (socket) => {
    unexpected.push(`WebSocket ${socket.url()}`);
    socket.close();
  });
  return () => {
    expect(staticRequests).toBeGreaterThan(0);
    expect(unexpected).toEqual([]);
  };
}

test('practice and passing checkpoints differ, with retry, reload and reset', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByText('0 of 10 checkpoints passed')).toBeVisible();
  await expect(lessonButton(page, second)).toBeDisabled();
  await lessonButton(page, first).click();
  await expect(page.getByRole('heading', { name: first })).toBeVisible();
  await expect(
    page.getByText('const total = price * quantity;', { exact: false }),
  ).toBeVisible();
  const feedback = page.getByRole('status');
  await expect(feedback).toBeAttached();
  await expect(feedback).toHaveText('');
  await expect(feedback).toHaveAttribute('aria-live', 'polite');
  await noOverflow(page);
  await expect(
    page.getByRole('button', { name: 'Check answer' }),
  ).toBeDisabled();
  await answer(page, '15');
  await expect(feedback).toContainText('Not quite yet');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(feedback).toHaveText('');
  await answer(page, '36');
  await expect(feedback).toContainText('Correct!');
  await expect(lessonButton(page, first)).toContainText('Practiced');
  await expect(lessonButton(page, second)).toBeDisabled();

  // Refresh persists practice but it cannot count as mastery.
  await page.reload();
  await expect(lessonButton(page, first)).toContainText('Practiced');
  await expect(page.getByText('0 of 10 checkpoints passed')).toBeVisible();
  await lessonButton(page, first).click();
  await answer(page, '36');
  await page.getByRole('button', { name: 'Start independent check' }).click();
  await expect(page.getByText('Independent check 1 of 2')).toBeVisible();
  await expect(page.getByText('The idea')).toHaveCount(0);
  await answer(page, '27');
  await page.getByRole('button', { name: 'Next question' }).click();
  await expect(lessonButton(page, second)).toBeDisabled();
  await answer(page, 'The proposal already meets the requirement.');
  await expect(feedback).toContainText('Not quite yet');
  await expect(lessonButton(page, first)).toContainText('Practiced');
  await page.getByRole('button', { name: 'Back to practice' }).click();
  await answer(page, '36');
  await page.getByRole('button', { name: 'Start independent check' }).click();
  await answer(page, '27');
  await page.getByRole('button', { name: 'Next question' }).click();
  await noOverflow(page);
  await answer(page, 'Replace + with *; the total should be 30.');
  await expect(feedback).toContainText('Checkpoint passed!');
  await expect(lessonButton(page, first)).toContainText('Checkpoint passed');
  await expect(lessonButton(page, second)).toBeEnabled();
  await page.getByRole('button', { name: 'Return to path' }).click();
  await expect(
    page.getByRole('heading', { name: 'TypeScript foundations' }),
  ).toBeFocused();
  await page.reload();
  await expect(page.getByText('1 of 10 checkpoints passed')).toBeVisible();
  await expect(lessonButton(page, first)).toContainText('Checkpoint passed');
  await expect(lessonButton(page, second)).toBeEnabled();
  await expect(lessonButton(page, third)).toBeDisabled();

  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('button', { name: 'Reset progress' }).click();
  await expect(page.getByText('1 of 10 checkpoints passed')).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Reset progress' }).click();
  await page.reload();
  await expect(page.getByText('0 of 10 checkpoints passed')).toBeVisible();
  await expect(lessonButton(page, second)).toBeDisabled();
  await noOverflow(page);
});

test('completes all ten lessons locally and can revisit completed lessons', async ({
  page,
  baseURL,
}) => {
  const assertLocal = await monitorLocalPreview(page, baseURL);
  await page.goto('/');
  for (const [title, practice, checkOne, checkTwo] of [
    [first, '36', '27', 'Replace + with *; the total should be 30.'],
    [second, 'Pass', 'false', 'Keep it; test ages 17, 18 and 19.'],
    [third, '14', '8', 'return price * count;'],
    ['Arrays and iteration', '[3, 5, 7]', '10', 'Use i < names.length.'],
    [
      'Object shapes and interfaces',
      "{ title: 'Runes', pages: 120 }",
      'false',
      'Keep it; test different item prices.',
    ],
    [
      'Type annotations and inference',
      'number',
      'const count: number = 12;',
      'Return String(count).',
    ],
    [
      'Unions and narrowing',
      "'RUN'",
      "return result.kind === 'ok' ? result.value : 0;",
      'Keep it; test a number and a string.',
    ],
    [
      'Optional values and errors',
      '0',
      "'Guest'",
      "Return 'Unavailable' in catch.",
    ],
    [
      'Generic functions',
      'number',
      'string | undefined',
      'Keep it; result is a boolean array.',
    ],
    [
      'Review and test an AI-style proposal',
      'Use >=; test 49, 50 and 51.',
      'Keep it; test 0, 1, 5, 6 and 2.5.',
      'payable(100, true) → 90; payable(100, false) → 100',
    ],
  ] as const) {
    await lessonButton(page, title).click();
    await answer(page, practice);
    await page.getByRole('button', { name: 'Start independent check' }).click();
    await answer(page, checkOne);
    await page.getByRole('button', { name: 'Next question' }).click();
    await answer(page, checkTwo);
    await expect(page.getByRole('status')).toContainText('Checkpoint passed!');
    await noOverflow(page);
    await page.getByRole('button', { name: 'Return to path' }).click();
  }
  await expect(page.getByText('10 of 10 checkpoints passed')).toBeVisible();
  await page.reload();
  await expect(
    page.getByText('All 10 introductory checkpoints passed.', {
      exact: false,
    }),
  ).toBeVisible();
  await lessonButton(page, first).click();
  await answer(page, '15');
  await expect(lessonButton(page, first)).toContainText('Checkpoint passed');
  await expect(page.getByText('10 of 10 checkpoints passed')).toBeVisible();
  assertLocal();
});

test('restores legacy three-lesson progress and unlocks the expanded path', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    const ids = [
      'values-and-expressions',
      'conditions-and-boolean-logic',
      'functions-and-parameters',
    ];
    localStorage.setItem(
      'run:progress',
      JSON.stringify({ version: 1, practiced: ids, mastered: ids }),
    );
  });
  await page.reload();
  await expect(page.getByText('3 of 10 checkpoints passed')).toBeVisible();
  await expect(lessonButton(page, first)).toContainText('Checkpoint passed');
  await expect(lessonButton(page, 'Arrays and iteration')).toBeEnabled();
  await expect(
    lessonButton(page, 'Object shapes and interfaces'),
  ).toBeDisabled();
  await lessonButton(page, 'Arrays and iteration').click();
  await answer(page, '[3, 5, 7]');
  await page.getByRole('button', { name: 'Start independent check' }).click();
  await answer(page, '10');
  await page.getByRole('button', { name: 'Next question' }).click();
  await answer(page, 'Use i < names.length.');
  await expect(page.getByText('4 of 10 checkpoints passed')).toBeVisible();
  await page.reload();
  await expect(page.getByText('4 of 10 checkpoints passed')).toBeVisible();
});

test('preserves unreadable saved data until explicit reset', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('run:progress', '{"version":99}');
    localStorage.setItem('other-app', 'untouched');
  });
  await page.reload();
  await expect(
    page.getByText('Saved progress could not be read.', { exact: false }),
  ).toBeVisible();
  await lessonButton(page, first).click();
  await answer(page, '36');
  expect(await page.evaluate(() => localStorage.getItem('run:progress'))).toBe(
    '{"version":99}',
  );
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Reset progress' }).click();
  await page.reload();
  await expect(page.getByText('Progress stays in this browser.')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('other-app'))).toBe(
    'untouched',
  );
  await expect(page.getByText('0 of 10 checkpoints passed')).toBeVisible();
});

test('continues in memory and warns if storage writes fail', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Unavailable', 'QuotaExceededError');
    };
  });
  await page.goto('/');
  await lessonButton(page, first).click();
  await answer(page, '36');
  await expect(
    page.getByText('Browser storage is unavailable.', { exact: false }),
  ).toBeVisible();
  await expect(lessonButton(page, first)).toContainText('Practiced');
  await expect(lessonButton(page, second)).toBeDisabled();
});

test('focus moves to lesson content before the answer controls', async ({
  page,
}) => {
  await page.goto('/');
  await lessonButton(page, first).click();
  const heading = page.getByRole('heading', { name: first });
  const code = page.locator('pre[aria-label="TypeScript example"]');
  await expect(heading).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(code).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('radio', { name: '15', exact: true }),
  ).toBeFocused();
  await answer(page, '15');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(heading).toBeFocused();
  await answer(page, '36');
  await page.getByRole('button', { name: 'Start independent check' }).click();
  await expect(
    page.getByRole('heading', { name: 'Independent check 1 of 2' }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(code).toBeFocused();
  await answer(page, '27');
  await page.getByRole('button', { name: 'Next question' }).click();
  await expect(
    page.getByRole('heading', { name: 'Independent check 2 of 2' }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(code).toBeFocused();
  await answer(page, 'The proposal already meets the requirement.');
  await page.getByRole('button', { name: 'Back to practice' }).click();
  await expect(heading).toBeFocused();
});

test('review queue prioritizes a missed skill without changing passed checkpoints and persists across reload', async ({
  page,
  baseURL,
}) => {
  const assertLocal = await monitorLocalPreview(page, baseURL);
  await page.goto('/');
  await expect(
    page.getByText('Pass your first checkpoint to unlock review.'),
  ).toBeVisible();
  await page.evaluate(() => {
    const ids = ['values-and-expressions', 'conditions-and-boolean-logic'];
    localStorage.setItem(
      'run:progress',
      JSON.stringify({ version: 1, practiced: ids, mastered: ids }),
    );
  });
  await page.reload();
  await expect(
    page.getByText('Recommended: Values and expressions · New review'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Start recommended review' }).click();
  await expect(page.getByRole('heading', { name: first })).toBeFocused();
  await revealAfterReasoning(page, '11');
  await answer(page, '20');
  await expect(page.getByRole('status')).toContainText('Not quite yet');
  await page.getByRole('button', { name: 'Return to review queue' }).click();
  await expect(
    page.getByText('Recommended: Values and expressions · Needs review'),
  ).toBeVisible();
  await expect(page.getByText('2 of 10 checkpoints passed')).toBeVisible();
  await page.reload();
  await expect(
    page.getByText('Recommended: Values and expressions · Needs review'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Start recommended review' }).click();
  await revealAfterReasoning(page, '11');
  await answer(page, '22');
  await page.getByRole('button', { name: 'Return to review queue' }).click();
  await expect(
    page.getByText('Recommended: Conditions and boolean logic · New review'),
  ).toBeVisible();
  await page.getByText('All skills with passed checkpoints (2)').click();
  await expect(
    page.getByRole('button', {
      name: 'Review Values and expressions Reviewed',
    }),
  ).toBeVisible();
  await expect(page.getByText('2 of 10 checkpoints passed')).toBeVisible();
  await noOverflow(page);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Reset progress' }).click();
  await page.reload();
  await expect(
    page.getByText('Pass your first checkpoint to unlock review.'),
  ).toBeVisible();
  await expect(page.getByText('0 of 10 checkpoints passed')).toBeVisible();
  assertLocal();
});

test('optional diagnostic recommends practice without unlocking or changing stored passed checkpoints', async ({
  page,
  baseURL,
}) => {
  const assertLocal = await monitorLocalPreview(page, baseURL);
  await page.goto('/');
  await page.evaluate(() => {
    const ids = ['values-and-expressions'];
    localStorage.setItem(
      'run:progress',
      JSON.stringify({ version: 1, practiced: ids, mastered: ids }),
    );
  });
  await page.reload();
  const prior = await page.evaluate(() => localStorage.getItem('run:progress'));
  await page.getByRole('button', { name: 'Start diagnostic' }).click();
  await expect(page.getByText('Diagnostic 1 of 5')).toBeVisible();
  await revealAfterReasoning(page, '10');
  await answer(page, '10');
  await page.getByRole('button', { name: 'Next question' }).click();
  await revealAfterReasoning(page, '3');
  await answer(page, '-3');
  await page.getByRole('button', { name: 'Next question' }).click();
  await revealAfterReasoning(page, 'let enabled: boolean = false;');
  await answer(page, 'let enabled: boolean = false;');
  await page.getByRole('button', { name: 'Next question' }).click();
  await revealAfterReasoning(page, 'Use value.length for both types.');
  await answer(page, 'Keep it; the typeof guard narrows the union.');
  await page.getByRole('button', { name: 'Next question' }).click();
  await revealAfterReasoning(page, '5 only');
  await answer(page, '-1, 0, 10 and 11');
  await page.getByRole('button', { name: 'See diagnostic result' }).click();
  await expect(
    page.getByRole('heading', { name: 'Diagnostic result' }),
  ).toBeFocused();
  await expect(page.getByText('4 of 5 correct')).toBeVisible();
  await expect(
    page.getByText('Recommended next lesson: Values and expressions'),
  ).toBeVisible();
  await expect(page.getByText('1 of 10 checkpoints passed')).toBeVisible();
  await expect(lessonButton(page, third)).toBeDisabled();
  expect(await page.evaluate(() => localStorage.getItem('run:progress'))).toBe(
    prior,
  );
  await noOverflow(page);
  await page.getByRole('button', { name: 'Return to path' }).click();
  await expect(
    page.getByRole('heading', { name: 'TypeScript foundations' }),
  ).toBeFocused();
  assertLocal();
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

test('exports browser-local progress without sending it to a service', async ({
  page,
}) => {
  await page.goto('/');
  await lessonButton(page, first).click();
  await answer(page, '36');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export progress' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('run-progress.json');
  const filepath = await download.path();
  expect(filepath).not.toBeNull();
  if (!filepath) throw new Error('Missing export');
  const doc = JSON.parse(await readFile(filepath, 'utf8')) as {
    version: number;
    practiced: unknown[];
    mastered: unknown[];
  };
  expect(doc.version).toBe(1);
  expect(doc.practiced).toHaveLength(1);
  expect(doc.mastered).toEqual([]);
  await page.reload();
  await expect(lessonButton(page, first)).toContainText('Practiced');
});

test('touch targets and keyboard navigation reach feedback, next question and back to the path', async ({
  page,
}) => {
  await page.goto('/');
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const firstLesson = lessonButton(page, first);
  const pathBox = await firstLesson.boundingBox();
  expect(pathBox?.height).toBeGreaterThanOrEqual(44);
  expect(pathBox?.width).toBeGreaterThanOrEqual(44);
  if (touch) await firstLesson.tap();
  else await firstLesson.press('Enter');
  await expect(page.getByRole('heading', { name: first })).toBeFocused();
  const code = page.locator('pre[aria-label="TypeScript example"]');
  await page.keyboard.press('Tab');
  await expect(code).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('radio', { name: '15', exact: true }),
  ).toBeFocused();
  for (const choice of await page.locator('label.choice').all()) {
    const box = await choice.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }
  await page.keyboard.press('ArrowDown');
  await expect(
    page.getByRole('radio', { name: '36', exact: true }),
  ).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Check answer' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  const feedback = page.getByRole('status');
  await expect(feedback).toHaveText(/Correct!/);
  await expect(feedback).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Start independent check' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Independent check 1 of 2' }),
  ).toBeFocused();
  const back = page.getByRole('button', { name: 'Back to learning path' });
  expect((await back.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  if (touch) await back.tap();
  else await back.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'TypeScript foundations' }),
  ).toBeFocused();
  await expect(page.getByText('0 of 10 checkpoints passed')).toBeVisible();
  await noOverflow(page);
});

test('larger text and narrow screens keep exercise layout and disclosure targets usable', async ({
  page,
}) => {
  await page.goto('/');
  // Deterministic enlargement of rem-based text and spacing, not a claim
  // about native Safari zoom or system accessibility settings.
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  await noOverflow(page);
  await lessonButton(page, first).click();
  await noOverflow(page);
  const pre = page.locator('pre[aria-label="TypeScript example"]');
  await expect(pre).toBeVisible();
  const scrollPolicy = await pre.evaluate(
    (element) => getComputedStyle(element).overflowX,
  );
  expect(scrollPolicy).toBe('auto');
  await answer(page, '36');
  await page.getByRole('button', { name: 'Start independent check' }).click();
  await answer(page, '27');
  await page.getByRole('button', { name: 'Next question' }).click();
  await answer(page, 'Replace + with *; the total should be 30.');
  await noOverflow(page);
  await page.getByRole('button', { name: 'Return to path' }).click();
  const disclosure = page.getByText('All skills with passed checkpoints (1)', {
    exact: true,
  });
  expect((await disclosure.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await disclosure.click();
  await expect(
    page.getByRole('button', { name: /Review Values and expressions/ }),
  ).toBeVisible();
  await noOverflow(page);
});

test('checkpoint asks for reasoning before showing options and resets that pause on retry', async ({
  page,
}) => {
  await page.goto('/');
  await lessonButton(page, first).click();
  await answer(page, '36');
  await page.getByRole('button', { name: 'Start independent check' }).click();
  await expect(
    page.getByText('Work out the answer before seeing the choices.'),
  ).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Check answer' })).toHaveCount(
    0,
  );
  await expect(page.getByText('Need a hint?', { exact: true })).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(
    page.locator('pre[aria-label="TypeScript example"]'),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Show answer choices' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('radio', { name: '7', exact: true }),
  ).toBeFocused();
  await answer(page, '7');
  await expect(lessonButton(page, second)).toBeDisabled();
  await page.getByRole('button', { name: 'Back to practice' }).click();
  await answer(page, '36');
  await page.getByRole('button', { name: 'Start independent check' }).click();
  await expect(page.getByRole('radio')).toHaveCount(0);
  await expect(lessonButton(page, first)).toContainText('Practiced');
  await page.getByRole('button', { name: 'Show answer choices' }).click();
  await answer(page, '27');
  await page.getByRole('button', { name: 'Next question' }).click();
  await expect(page.getByRole('radio')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show answer choices' }).click();
  await answer(page, 'Replace + with *; the total should be 30.');
  await expect(lessonButton(page, first)).toContainText('Checkpoint passed');
  await expect(lessonButton(page, second)).toBeEnabled();
  await page.reload();
  await expect(page.getByText('1 of 10 checkpoints passed')).toBeVisible();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('run:progress')!),
  );
  expect(saved).toMatchObject({
    version: 1,
    mastered: ['values-and-expressions'],
  });
  await noOverflow(page);
});

test('practice hint and optional written self-check never grant progress or reveal the answer early', async ({
  page,
}) => {
  await page.goto('/');
  await lessonButton(page, first).click();
  const before = await page.evaluate(() =>
    localStorage.getItem('run:progress'),
  );
  const hint = page.getByText('Need a hint?', { exact: true });
  await expect(hint).toBeVisible();
  await expect(
    page.getByText('Read the operator and multiply before combining values.'),
  ).toBeHidden();
  await hint.click();
  await expect(
    page.getByText('Read the operator and multiply before combining values.'),
  ).toBeVisible();
  const transfer = page.getByRole('region', { name: 'Try without choices' });
  await expect(transfer).toBeVisible();
  await expect(transfer.getByRole('radio')).toHaveCount(0);
  await expect(
    transfer.getByText('const total = 4 * 3 + 2;', { exact: true }),
  ).toBeVisible();
  await expect(
    transfer.getByText('14: multiply 4 by 3 first, then add 2.'),
  ).toBeHidden();
  await transfer.getByText('Compare your reasoning', { exact: true }).click();
  await expect(
    transfer.getByText('14: multiply 4 by 3 first, then add 2.'),
  ).toBeVisible();
  await expect(lessonButton(page, second)).toBeDisabled();
  expect(await page.evaluate(() => localStorage.getItem('run:progress'))).toBe(
    before,
  );
  await noOverflow(page);
});
