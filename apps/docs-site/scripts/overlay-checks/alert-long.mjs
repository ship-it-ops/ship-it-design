/** An alert with a long description stays inside the window, with its action in view. */
export const name = 'alert-long';

export async function run(page, { open, opened, outsideWindow, fail }) {
  await open('/components/dialog', { width: 800, height: 600 });
  await page.getByRole('button', { name: 'Open long alert', exact: true }).click();
  const panel = page.getByRole('alertdialog', { name: 'Delete workspace?', exact: true });
  await opened(panel);
  const problems = await outsideWindow(page, {
    'the panel': panel,
    '"Delete"': panel.getByRole('button', { name: 'Delete', exact: true }),
  });
  if (problems.length > 0) fail(problems.join('; '));
}
