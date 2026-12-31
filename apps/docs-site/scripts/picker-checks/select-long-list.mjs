/** On a phone-sized window, a Select's long list stays in the window and can be scrolled. */
export const name = 'select-long-list';

export async function run(page, { open, centre, expectInWindow }) {
  await open('/components/select', { width: 390, height: 844 });
  const trigger = page.getByRole('combobox', { name: 'Option', exact: true });
  await centre(trigger);
  await trigger.click();
  const listbox = page.getByRole('listbox');
  await listbox.waitFor();
  await expectInWindow(listbox, 'the listbox in the window');
  await page.keyboard.press('End');
  const last = listbox.getByRole('option', { name: 'Option 100', exact: true });
  await expectInWindow(last, 'Option 100 in the window after End');
}
