/** Inside a Drawer, a Combobox's list is above the drawer, scrolls, and takes the mouse. */
export const name = 'combobox-in-drawer';

export async function run(page, helpers) {
  const { open, openListbox, expectUncovered, expectValue, settle, rectOf, fail } = helpers;
  await open('/patterns/combobox');
  await page.getByRole('button', { name: 'Open drawer with a combobox', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Assign', exact: true });
  const input = drawer.getByRole('combobox', { name: 'Assignee', exact: true });
  await input.click();

  const listbox = await openListbox(input);
  await expectUncovered(listbox, 'the listbox');

  const rect = await rectOf(listbox);
  await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
  await page.mouse.wheel(0, 200);
  const scrollTop = await settle(
    () => listbox.evaluate((element) => element.scrollTop),
    (value) => value > 0,
  );
  if (!(scrollTop > 0)) fail(`the listbox's scrollTop is ${scrollTop} after the mouse wheel`);

  await listbox.getByRole('option', { name: 'Person 12', exact: true }).click();
  await expectValue(() => input.inputValue(), 'Person 12', 'the text after a click on Person 12');
  if (!(await drawer.isVisible())) fail('the drawer closed on a click on Person 12');
}
