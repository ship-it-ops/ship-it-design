/** One click shows every option, typing replaces the shown label, and Escape brings it back. */
export const name = 'combobox-click-replaces';

const ALL = ['Alpha plan', 'Beta plan', 'Gamma plan', 'Delta plan', 'Unit plan'].join(', ');

export async function run(page, { open, centre, expectValue, openListbox }) {
  await open('/patterns/combobox');
  const input = page.getByRole('combobox', { name: 'Plan', exact: true });
  await centre(input);
  await input.click();
  const listbox = await openListbox(input);
  const options = async () => (await listbox.getByRole('option').allInnerTexts()).join(', ');
  await expectValue(options, ALL, 'the list after one click');
  await page.keyboard.type('uni');
  await expectValue(() => input.inputValue(), 'uni', 'the text after typing "uni"');
  await expectValue(options, 'Unit plan', 'the list after typing "uni"');
  await page.keyboard.press('Escape');
  await expectValue(() => input.inputValue(), 'Beta plan', 'the text after Escape');
}
