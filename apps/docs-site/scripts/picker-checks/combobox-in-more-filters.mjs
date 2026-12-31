/** Inside the MoreFilters popover, on a short window, a Combobox's whole list can be used. */
export const name = 'combobox-in-more-filters';

/** The option the input names as active, as a locator. */
async function activeOption(page, input, { settle, fail }, when) {
  const id = await settle(
    () => input.getAttribute('aria-activedescendant'),
    (value) => value !== null,
  );
  return id === null ? fail(`no active option ${when}`) : page.locator(`[id="${id}"]`);
}

export async function run(page, helpers) {
  const { open, centre, openListbox, expectInWindow, expectInside, expectUncovered, expectValue } =
    helpers;
  await open('/patterns/filter-bar', { width: 800, height: 480 });
  const bar = page.getByRole('search', { name: 'Repository filters', exact: true });
  const button = bar.getByRole('button', { name: /^More filters/ });
  await centre(button);
  await button.click();
  const popover = page.getByRole('dialog', { name: 'More filters', exact: true });
  const repository = popover.getByRole('combobox', { name: 'Repository', exact: true });
  await repository.click();

  const listbox = await openListbox(repository);
  await expectInWindow(listbox, 'the listbox in the window');
  await expectUncovered(listbox, 'the listbox');

  const selected = await activeOption(page, repository, helpers, 'on opening');
  await expectValue(
    async () => (await selected.innerText()).trim(),
    'repo-12',
    'the active option on opening',
  );
  await expectInside(selected, listbox, 'the selected option in the listbox');

  await page.keyboard.press('Home');
  const first = await activeOption(page, repository, helpers, 'after Home');
  await expectInside(first, listbox, 'the active option in the listbox after Home');
}
