/** A Combobox shows the label of the value its page gives it, and follows it when it changes. */
export const name = 'combobox-shows-value';

export async function run(page, { open, expectValue }) {
  await open('/patterns/combobox');
  const input = page.getByRole('combobox', { name: 'Plan', exact: true });
  const read = () => input.inputValue();
  await expectValue(read, 'Beta plan', 'the text on load');
  await page.getByRole('button', { name: 'Choose Gamma', exact: true }).click();
  await expectValue(read, 'Gamma plan', 'the text after "Choose Gamma"');
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expectValue(read, '', 'the text after "Clear"');
}
