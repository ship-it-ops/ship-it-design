/** While a dialog is open, a toast's button takes a click, and the click leaves the dialog open. */
export const name = 'toast-under-dialog';

/** How long a click may take to close the dialog, before the check looks whether it did. */
const DELAY = 100;

export async function run(page, { open, opened, settle, fail }) {
  await open('/components/toast');
  await page.getByRole('button', { name: 'Raise toast', exact: true }).click();
  // A handle, not a locator: a role locator finds no button that an open dialog hides.
  const undo = await page.getByRole('button', { name: 'Undo', exact: true }).elementHandle();
  await page.getByRole('button', { name: 'Open dialog', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Settings', exact: true });
  await opened(dialog);

  const centre = await undo.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
  });
  await page.mouse.click(...centre);
  await page.waitForTimeout(DELAY);

  const problems = [];
  const count = page.getByText(/^Undo count: \d+$/);
  const text = await settle(
    () => count.innerText(),
    (value) => value === 'Undo count: 1',
  );
  if (text !== 'Undo count: 1') {
    problems.push(`after a click on "Undo" the page reads "${text}", not "Undo count: 1"`);
  }
  if (!(await dialog.isVisible())) problems.push('the click on "Undo" closed the dialog');
  if (problems.length > 0) fail(problems.join('; '));
}
