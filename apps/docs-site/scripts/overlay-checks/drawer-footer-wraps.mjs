/** On a phone, every button of a drawer's crowded footer is inside the window. */
export const name = 'drawer-footer-wraps';

const BUTTONS = [
  'Mark as done',
  'Send back to author',
  'Approve',
  'Save changes',
  'Assign reviewer',
  'Archive',
];

export async function run(page, { open, opened, outsideWindow, fail }) {
  await open('/components/dialog', { width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open review drawer', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Review', exact: true });
  await opened(drawer);
  const parts = BUTTONS.map((label) => [
    `"${label}"`,
    drawer.getByRole('button', { name: label, exact: true }),
  ]);
  const problems = await outsideWindow(page, Object.fromEntries(parts));
  if (problems.length > 0) fail(problems.join('; '));
}
