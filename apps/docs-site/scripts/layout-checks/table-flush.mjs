/**
 * The text of a flush table starts where the heading above it starts, on a phone, where the first
 * column is hidden, and on a wide window, where it shows.
 */
/* global document -- used by the functions that run in the page */
export const name = 'table-flush';

/** For each width, the first header that shows. */
const FIRST_HEADERS = { 390: 'Title', 1280: 'Id' };
/** How far apart the two starts may be, in px. */
const SLACK = 1;

/** Where the text in `element` starts, in px from the window's left edge. */
function textLeft(element) {
  const text = document.createRange();
  text.selectNodeContents(element);
  return text.getBoundingClientRect().left;
}

export async function run(page, { open, fail }) {
  const problems = [];
  for (const [width, firstHeader] of Object.entries(FIRST_HEADERS)) {
    await open('/patterns/data-table', { width: Number(width), height: 844 });
    const table = page.getByRole('table', { name: 'Incidents', exact: true });
    const heading = page.getByRole('heading', { name: 'Recent incidents', exact: true });
    const header = table.getByRole('columnheader').first();
    const shown = (await header.innerText()).trim().toLowerCase();
    if (shown !== firstHeader.toLowerCase()) {
      problems.push(`at ${width}px the first header is "${shown}", not "${firstHeader}"`);
    }

    const start = await heading.evaluate(textLeft);
    const cells = {
      header: header.getByRole('button'),
      'first row': table.locator('tbody tr').first().getByRole('cell').first(),
    };
    for (const [what, cell] of Object.entries(cells)) {
      const left = await cell.evaluate(textLeft);
      if (Math.abs(left - start) > SLACK) {
        problems.push(
          `at ${width}px the text of the ${what} starts at ${left.toFixed(1)}px, the heading at ${start.toFixed(1)}px`,
        );
      }
    }
  }
  if (problems.length > 0) fail(problems.join('; '));
}
