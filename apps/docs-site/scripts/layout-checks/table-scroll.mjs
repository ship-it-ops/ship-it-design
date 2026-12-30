/**
 * On a phone a wide table scrolls in its own box and not the pane it sits in, and the keyboard can
 * scroll it: from the box, which Tab reaches, or from a sort button when the table has them.
 */
/* global document -- used by the functions that run in the page */
export const name = 'table-scroll';

/** More than the number of Tab stops between the tables. */
const TAB_PRESSES = 4;

export async function run(page, { open, fail, focused, settle }) {
  await open('/patterns/data-table', { width: 390, height: 844 });
  const problems = [];

  const plain = page.getByRole('table', { name: 'Service details', exact: true });
  const sortable = page.getByRole('table', { name: 'Service versions', exact: true });
  const pane = page.locator('.docs-preview').filter({ has: plain });
  const paneWidths = await pane.evaluate(({ scrollWidth, clientWidth }) => ({
    scrollWidth,
    clientWidth,
  }));
  if (paneWidths.scrollWidth > paneWidths.clientWidth) {
    problems.push(
      `the pane scrolls sideways: ${paneWidths.scrollWidth}px of content in ${paneWidths.clientWidth}px`,
    );
  }

  /** Whether the element around `table` has focus. */
  const boxHasFocus = (table) =>
    table.evaluate((element) => element.parentElement === document.activeElement);
  /** Presses ArrowRight, and adds a problem when the box around `table` does not move. */
  const pressArrowRight = async (table, what) => {
    const scrollLeft = () => table.evaluate((element) => element.parentElement.scrollLeft);
    const before = await scrollLeft();
    await page.keyboard.press('ArrowRight');
    const after = await settle(scrollLeft, (left) => left > before);
    if (after <= before) problems.push(`ArrowRight does not scroll ${what}`);
  };

  // Start from the last Tab stop before the first box: the example's selected tab.
  const example = page
    .locator('div')
    .filter({ has: page.getByRole('tablist') })
    .filter({ has: plain });
  await example.last().getByRole('tab', { name: 'Preview', exact: true }).focus();
  let reached = false;
  for (let press = 0; press < TAB_PRESSES && !reached; press += 1) {
    await page.keyboard.press('Tab');
    reached = await boxHasFocus(plain);
  }
  if (reached) {
    const box = page.getByRole('group', { name: 'Service details', exact: true });
    if ((await box.count()) !== 1) problems.push('the first box has no name');
    await pressArrowRight(plain, 'the first box');
  } else {
    problems.push(`Tab does not reach the first box, but ${await focused(page)}`);
    await plain.evaluate((element) => {
      element.parentElement.tabIndex = -1;
      element.parentElement.focus();
    });
  }

  // The next Tab stop is the second table's first sort button, not the box around it.
  await page.keyboard.press('Tab');
  const sortButton = sortable.getByRole('button', { name: 'Name', exact: true });
  if (!(await sortButton.evaluate((element) => element === document.activeElement))) {
    problems.push(
      `Tab goes from the first box to ${await focused(page)}, not to the second table's first sort button`,
    );
    await sortButton.focus();
  }
  await pressArrowRight(sortable, 'the second box from its first sort button');

  if (problems.length > 0) fail(problems.join('; '));
}
