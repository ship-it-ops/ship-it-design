/** A form drawer opens with focus on its first field, not on its close button. */
/* global document -- used by the function that runs in the page */
export const name = 'form-drawer-first-field';

export async function run(page, { open, opened, focused, settle, fail }) {
  await open('/patterns/form-drawer');
  await page.getByRole('button', { name: 'Edit service', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Edit service', exact: true });
  await opened(drawer);
  const field = drawer.getByRole('textbox', { name: 'Name', exact: true });
  const hasFocus = await settle(
    () => field.evaluate((element) => element === document.activeElement),
    (value) => value,
  );
  if (!hasFocus) fail(`on opening, focus is on ${await focused(page)}, not on the "Name" field`);
}
