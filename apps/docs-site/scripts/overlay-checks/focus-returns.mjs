/** Closing an overlay with Escape puts focus back on the button that opened it. */
/* global document -- used by the function that runs in the page */
export const name = 'focus-returns';

/** How long after Escape focus may take to arrive. */
const DELAY = 100;

/** Closes `overlay` with Escape and returns a sentence unless `button` then has focus. */
async function closeAndCheck(page, { focused, opened }, overlay, button, label) {
  await opened(overlay);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(DELAY);
  if (await button.evaluate((element) => element === document.activeElement)) return [];
  return [`after Escape, focus is on ${await focused(page)}, not on "${label}"`];
}

export async function run(page, helpers) {
  const { open, fail } = helpers;
  // Handles, not locators: a role locator finds no button that an open overlay hides.
  const find = (label) => page.getByRole('button', { name: label, exact: true }).elementHandle();
  const overlay = (title) => page.getByRole('dialog', { name: title, exact: true });
  await open('/components/dialog');

  const drawerButton = await find('Open drawer');
  await drawerButton.click();
  const problems = await closeAndCheck(
    page,
    helpers,
    overlay('Filters'),
    drawerButton,
    'Open drawer',
  );

  const menuButton = await find('Row actions');
  await menuButton.click();
  await page.getByRole('menuitem', { name: 'Rename…', exact: true }).click();
  problems.push(
    ...(await closeAndCheck(page, helpers, overlay('Rename'), menuButton, 'Row actions')),
  );
  if (problems.length > 0) fail(problems.join('; '));
}
