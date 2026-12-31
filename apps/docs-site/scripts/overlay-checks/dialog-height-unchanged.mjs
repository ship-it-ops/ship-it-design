/** A dialog that fits the window keeps the height it had before tall dialogs were made to scroll. */
export const name = 'dialog-height-unchanged';

/** The heights, in px, measured on the components before that change. */
const HEIGHTS = {
  'Open dialog': 182.28125,
  'Delete entity': 182.28125,
  'Open with close button': 146.28125,
  Rename: 136,
  'Open tall dialog': 2960,
};
const TOLERANCE = 1;

const press = (page, button) => page.getByRole('button', { name: button, exact: true }).click();

/** Reads the height of the open dialog, notes it when it is wrong, and closes the dialog. */
async function checkHeight(page, { opened, settle }, opener, title, role = 'dialog') {
  const panel = page.getByRole(role, { name: title, exact: true });
  await opened(panel);
  const expected = HEIGHTS[opener];
  const isRight = (height) => Math.abs(height - expected) <= TOLERANCE;
  const height = await settle(
    () => panel.evaluate((element) => element.getBoundingClientRect().height),
    isRight,
  );
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  return isRight(height) ? [] : [`"${opener}" is ${height}px tall, not ${expected}px`];
}

export async function run(page, helpers) {
  const { open, fail } = helpers;
  const problems = [];
  await open('/components/dialog');

  await press(page, 'Open dialog');
  problems.push(...(await checkHeight(page, helpers, 'Open dialog', 'Disconnect github?')));

  await press(page, 'Delete entity');
  problems.push(
    ...(await checkHeight(
      page,
      helpers,
      'Delete entity',
      'Delete payment-webhook-v2?',
      'alertdialog',
    )),
  );

  await press(page, 'Open with close button');
  problems.push(...(await checkHeight(page, helpers, 'Open with close button', 'Deploy details')));

  await press(page, 'Row actions');
  await page.getByRole('menuitem', { name: 'Rename…', exact: true }).click();
  problems.push(...(await checkHeight(page, helpers, 'Rename', 'Rename')));

  // Tall enough for all forty paragraphs, so this dialog fits too.
  await page.setViewportSize({ width: 1280, height: 4000 });
  await press(page, 'Open tall dialog');
  problems.push(...(await checkHeight(page, helpers, 'Open tall dialog', 'Release notes')));

  if (problems.length > 0) fail(problems.join('; '));
}
