/**
 * A click on the text of a clickable card, a record row or a table row focuses the button or link
 * it activates and draws no ring there, and Tab followed by Shift+Tab does draw one. Only a browser
 * tells the two apart: a script's plain `focus()` after such a click draws the ring.
 */
/* global document, window -- used by the functions that run in the page */
export const name = 'click-focuses';

/** Records each element that takes focus from now on, and whether it shows a ring as it does. */
function recordFocus() {
  window.focusRecord = [];
  document.addEventListener(
    'focusin',
    ({ target }) =>
      window.focusRecord.push({ element: target, ring: target.matches(':focus-visible') }),
    true,
  );
}

/** Whether the control has taken focus since `recordFocus`, and with a ring the first time. */
function firstFocus(control) {
  const first = window.focusRecord.find(({ element }) => element === control);
  return { reached: first !== undefined, ring: first?.ring ?? false };
}

/**
 * Takes the tab panel a docs example sits in out of the way: it is focusable, so a press on the
 * example would focus it, and a plain `focus()` after that draws no ring. On most pages a press on
 * text leaves nothing focused.
 */
function unfocusPanel(element) {
  element.closest('[role="tabpanel"]')?.removeAttribute('tabindex');
}

/** Whether the control has focus now, and with a ring. */
function focusNow(control) {
  return { reached: control === document.activeElement, ring: control.matches(':focus-visible') };
}

export async function run(page, { open, opened, settle, focused, fail }) {
  const problems = [];

  /** Loads a page and clicks some text in it, with nothing focused before. */
  async function clickText(path, text, what) {
    await open(path);
    await text.scrollIntoViewIfNeeded();
    await text.evaluate(unfocusPanel);
    const before = await focused(page);
    if (before !== '<body>') fail(`${what}: ${before} has focus before the click`);
    await page.evaluate(recordFocus);
    await text.click();
  }

  async function expectNoRing(control, what) {
    const { reached, ring } = await settle(
      () => control.evaluate(firstFocus),
      (focus) => focus.reached,
    );
    if (!reached) {
      problems.push(`${what}: a click on its text does not focus its control`);
    } else if (ring) {
      problems.push(`${what}: a click on its text draws a ring around its control`);
    }
  }

  async function expectHasFocus(control, what, when) {
    const { reached } = await settle(
      () => control.evaluate(focusNow),
      (focus) => focus.reached,
    );
    if (!reached) problems.push(`${what}: ${when}, focus is on ${await focused(page)}`);
    return reached;
  }

  async function expectRingAfterTab(control, what) {
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    const when = 'after Tab and Shift+Tab';
    if (!(await expectHasFocus(control, what, when))) return;
    const { ring } = await control.evaluate(focusNow);
    if (!ring) problems.push(`${what}: ${when}, its control has no ring`);
  }

  const cardPreview = page
    .locator('.docs-preview')
    .filter({ has: page.getByRole('button', { name: 'Click me', exact: true }) });
  const rowPreview = page
    .locator('.docs-preview')
    .filter({ has: page.getByRole('link', { name: 'auth-edge', exact: true }) });
  for (const { what, path, text, control } of [
    {
      what: 'card',
      path: '/components/card',
      text: cardPreview.getByText('Cards become interactive'),
      control: cardPreview.getByRole('button', { name: 'Click me', exact: true }),
    },
    {
      what: 'record row',
      path: '/patterns/record-row',
      text: rowPreview.getByText('Identity', { exact: true }),
      control: rowPreview.getByRole('link', { name: 'auth-edge', exact: true }),
    },
  ]) {
    await clickText(path, text, what);
    await expectNoRing(control, what);
    await expectHasFocus(control, what, 'after the click');
    await expectRingAfterTab(control, what);
  }

  // The drawer the row opens takes focus at once, so what the click focused is in the record.
  const what = 'table row';
  const button = page.getByRole('button', { name: 'ledger-core', exact: true });
  const row = page.getByRole('row').filter({ has: button });
  await clickText('/patterns/data-table', row.getByText('Payments', { exact: true }), what);
  const drawer = page.getByRole('dialog', { name: 'ledger-core', exact: true });
  await opened(drawer);
  // The drawer hides the page behind it from roles, so the button is found by its markup.
  const hidden = page.locator('button[data-row-link]', { hasText: 'ledger-core' });
  await expectNoRing(hidden, what);
  await page.keyboard.press('Escape');
  await settle(
    () => drawer.count(),
    (count) => count === 0,
  );
  await expectHasFocus(hidden, what, 'after the drawer closes');
  await expectRingAfterTab(hidden, what);

  if (problems.length > 0) fail(problems.join('; '));
}
