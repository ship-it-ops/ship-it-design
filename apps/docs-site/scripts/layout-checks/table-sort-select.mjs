/**
 * On a phone a table with a hidden sortable column shows a sort select above it, which reorders the
 * rows; on a wide window, where every header shows, the select is hidden.
 */
export const name = 'table-sort-select';

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 844 };
const NEWEST_FIRST = ['auth-edge', 'payment-webhook-v2', 'ledger-core', 'notify-dispatch'];
/** The space between the select's row and the table, in px. */
const GAP = 12;

export async function run(page, { open, opened, settle, fail }) {
  await open('/patterns/data-table', PHONE);
  const table = page.getByRole('table', { name: 'Releases', exact: true });
  const pane = page.locator('.docs-preview').filter({ has: table });
  const select = pane.getByRole('combobox', { name: 'Sort by', exact: true });

  if (!(await select.isVisible())) fail(`at ${PHONE.width}px no sort select shows`);
  const problems = [];

  const [selectBox, tableBox] = [await select.boundingBox(), await table.boundingBox()];
  const gap = tableBox.y - (selectBox.y + selectBox.height);
  if (Math.abs(gap - GAP) > 1) {
    problems.push(`the select is ${Math.round(gap)}px above the table, not ${GAP}px`);
  }
  const { scrollWidth, clientWidth } = await pane.evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  if (scrollWidth > clientWidth) {
    problems.push(`the pane scrolls sideways: ${scrollWidth}px of content in ${clientWidth}px`);
  }

  await select.click();
  await opened(page.getByRole('listbox'));
  await page.getByRole('option', { name: 'Newest first', exact: true }).click();
  const expected = NEWEST_FIRST.join(', ');
  const order = await settle(
    async () => (await table.locator('tbody td:first-child').allInnerTexts()).join(', '),
    (names) => names === expected,
  );
  if (order !== expected) {
    problems.push(`"Newest first" orders the rows ${order}, not ${expected}`);
  }

  await page.setViewportSize(DESKTOP);
  const visible = await settle(
    () => select.isVisible(),
    (shown) => !shown,
  );
  if (visible) problems.push(`at ${DESKTOP.width}px the sort select still shows`);

  if (problems.length > 0) fail(problems.join('; '));
}
