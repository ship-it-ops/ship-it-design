/**
 * The text of an overlay that is taller than the window can be scrolled by keyboard: Tab reaches
 * the scrolling part, and the keys take it to its end. The scrolling part is a Tab stop only then:
 * not when the text fits the window, and not when it holds a control.
 */
/* global document, getComputedStyle -- used by the functions that run in the page */
export const name = 'text-scrolls-by-keyboard';

const SMALL = { width: 800, height: 600 };
/** Every example fits in this one. */
const TALL = { width: 800, height: 6000 };
/** More than the number of controls in any of the overlays, so Tab goes all the way round. */
const TAB_PRESSES = 8;
/** The pause after the size or the content changes: the overlay follows it in a later frame. */
const FOLLOW_PAUSE = 250;

/** Each overlay, and what has focus when it opens: with text to scroll, and when the text fits. */
const OVERLAYS = [
  {
    path: '/components/dialog',
    opener: 'Open tall dialog',
    role: 'dialog',
    title: 'Release notes',
    opensOn: 'the text',
    opensOnWhenItFits: 'Cancel',
  },
  {
    path: '/components/dialog',
    opener: 'Open long alert',
    role: 'alertdialog',
    title: 'Delete workspace?',
    opensOn: 'Cancel',
    opensOnWhenItFits: 'Cancel',
  },
  {
    path: '/patterns/wizard-dialog',
    opener: 'Open tall wizard',
    role: 'dialog',
    title: 'Move a service',
    opensOn: 'the text',
    opensOnWhenItFits: 'Next',
  },
  {
    path: '/components/dialog',
    opener: 'Open long drawer',
    role: 'dialog',
    title: 'Service guide',
    opensOn: 'Close',
    opensOnWhenItFits: 'Close',
  },
];

export async function run(page, helpers) {
  const problems = [];
  for (const overlay of OVERLAYS) {
    const found = [
      ...(await whenItOverflows(page, helpers, overlay)),
      ...(await whenItFits(page, helpers, overlay)),
    ];
    problems.push(...found.map((problem) => `"${overlay.title}": ${problem}`));
  }
  if (problems.length > 0) helpers.fail(problems.join('; '));
}

/** Opens the overlay in a window of the given size, and marks its scrolling part. */
async function openOverlay(page, { open, opened }, { path, opener, role, title }, viewport) {
  await open(path, viewport);
  await page.getByRole('button', { name: opener, exact: true }).click();
  const panel = page.getByRole(role, { name: title, exact: true });
  await opened(panel);
  await panel.evaluate((element) => {
    const scroller = Array.from(element.querySelectorAll('*')).find((node) =>
      ['auto', 'scroll'].includes(getComputedStyle(node).overflowY),
    );
    scroller.dataset.testid = 'text';
  });
  return panel.getByTestId('text');
}

async function whenItOverflows(page, helpers, overlay) {
  const { settle } = helpers;
  const text = await openOverlay(page, helpers, overlay, SMALL);
  const problems = [];
  const start = await focusedPart(page);
  if (start !== overlay.opensOn) problems.push(`it opens on ${start}, not on ${overlay.opensOn}`);
  const scrollTop = () => text.evaluate((element) => element.scrollTop);
  if ((await scrollTop()) !== 0) problems.push('it does not open at its top');

  if (!(await tabTo(page, 'the text'))) return [...problems, 'Tab does not reach its text'];
  const role = await text.getAttribute('role');
  const named = page.getByRole('group', { name: overlay.title, exact: true });
  if ((await named.count()) !== 1) problems.push(`its text, of role ${role}, has no name`);

  for (const key of ['ArrowDown', 'PageDown', 'Space']) {
    const before = await scrollTop();
    await page.keyboard.press(key);
    const after = await settle(scrollTop, (top) => top > before);
    if (after <= before) problems.push(`${key} does not scroll its text`);
    // Let a scroll that is still under way come to rest before the next key.
    await page.waitForTimeout(250);
  }
  await page.keyboard.press('End');
  const left = await settle(
    () => text.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop),
    (rest) => rest < 2,
  );
  if (left >= 2) problems.push(`End leaves ${Math.round(left)}px of its text below`);

  // The window grows until the text fits: focus stays where it is until the user moves it.
  await page.setViewportSize(TALL);
  await page.waitForTimeout(FOLLOW_PAUSE);
  const kept = await focusedPart(page);
  if (kept !== 'the text') problems.push(`focus goes to ${kept} once the text fits`);
  await page.keyboard.press('Tab');
  problems.push(...(await tabStop(page, text, 'once the text fits')));
  await page.setViewportSize(SMALL);
  await page.waitForTimeout(FOLLOW_PAUSE);
  if (!(await tabTo(page, 'the text'))) problems.push('Tab does not reach text that grew too tall');

  await page.keyboard.press('Tab');
  await text.evaluate((element) => {
    const button = document.createElement('button');
    button.textContent = 'Added';
    element.append(button);
  });
  problems.push(...(await tabStop(page, text, 'when it holds a control')));
  if (!(await tabTo(page, 'Added'))) problems.push('Tab does not reach the control in it');
  await page.keyboard.press('Tab');
  // Hidden with CSS alone, as a class would.
  await page.getByRole('button', { name: 'Added' }).evaluate((button) => {
    button.style.display = 'none';
  });
  await page.waitForTimeout(FOLLOW_PAUSE);
  if (!(await tabTo(page, 'the text'))) problems.push('a hidden control keeps Tab from its text');
  return problems;
}

async function whenItFits(page, helpers, overlay) {
  const text = await openOverlay(page, helpers, overlay, TALL);
  const problems = [];
  const start = await focusedPart(page);
  if (start !== overlay.opensOnWhenItFits) {
    problems.push(`when it fits it opens on ${start}, not on ${overlay.opensOnWhenItFits}`);
  }
  return [...problems, ...(await tabStop(page, text, 'when it fits'))];
}

/** Sentences for the ways in which the scrolling part is a Tab stop, which it should not be. */
async function tabStop(page, text, when) {
  await page.waitForTimeout(FOLLOW_PAUSE);
  const problems = [];
  for (const attribute of ['tabindex', 'role', 'aria-label', 'aria-labelledby']) {
    if ((await text.getAttribute(attribute)) !== null) {
      problems.push(`its text has ${attribute} ${when}`);
    }
  }
  if (await tabTo(page, 'the text')) problems.push(`Tab stops on its text ${when}`);
  return problems;
}

/** Presses Tab until `part` has focus, all the way round the overlay if need be. */
async function tabTo(page, part) {
  for (let press = 0; press <= TAB_PRESSES; press += 1) {
    if ((await focusedPart(page)) === part) return true;
    await page.keyboard.press('Tab');
  }
  return false;
}

/** `the text` when the scrolling part has focus, else the name of what has. */
async function focusedPart(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (element === document.body) return 'the page';
    if (element.dataset.testid === 'text') return 'the text';
    return element.getAttribute('aria-label') ?? element.textContent.trim().slice(0, 40);
  });
}
