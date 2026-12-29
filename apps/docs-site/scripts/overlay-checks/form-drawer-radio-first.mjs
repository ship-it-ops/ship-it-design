/** A form drawer whose first field is a radio group opens with focus on the checked radio. */
/* global document -- used by the function that runs in the page */
export const name = 'form-drawer-radio-first';

export async function run(page, { open, opened, focused, settle, fail }) {
  await open('/components/dialog');
  await page.getByRole('button', { name: 'Change plan', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Change plan', exact: true });
  await opened(drawer);
  const radio = drawer.getByRole('radio', { name: 'Yearly', exact: true });
  const hasFocus = await settle(
    () => radio.evaluate((element) => element === document.activeElement),
    (value) => value,
  );
  if (!hasFocus) fail(`on opening, focus is on ${await focused(page)}, not on the "Yearly" radio`);
}
