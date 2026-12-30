/**
 * At touch density a table's header row is as high as a finger needs, its checkboxes' tap areas
 * hold a finger and stay apart, a sticky header covers no focused row link, and a right-aligned
 * header still ends where its numbers end.
 */
/* global document, getComputedStyle -- used by the functions that run in the page */
export const name = 'table-touch';

const HEADER = { min: 44, max: 45 };
/** The least side of a checkbox's tap area, in px. */
const TAP = 44;
/** The columns whose header and numbers end at the same place. */
const RIGHT_ALIGNED = ['Deploys/d', 'Errors'];
/** How far apart the two ends may be, in px. */
const SLACK = 1;
/** For sums of fractions of a pixel. */
const ROUNDING = 0.05;

/** Where a tap reaches a checkbox: its label's `::after`, or the box itself without one. */
function tapArea(checkbox) {
  const label = checkbox.closest('label');
  const { left, top, width, height } = (label ?? checkbox).getBoundingClientRect();
  const after = label && getComputedStyle(label, '::after');
  const across = after ? parseFloat(after.width) : width;
  const down = after ? parseFloat(after.height) : height;
  return {
    what: checkbox.getAttribute('aria-label'),
    left: left + (width - across) / 2,
    right: left + (width + across) / 2,
    top: top + (height - down) / 2,
    bottom: top + (height + down) / 2,
  };
}

/** Where the text in `element` ends, in px from the window's left edge. */
function textRight(element) {
  const text = document.createRange();
  text.selectNodeContents(element);
  return text.getBoundingClientRect().right;
}

export async function run(page, { open, fail }) {
  await open('/patterns/data-table', { width: 390, height: 844 });
  const problems = [];
  const table = page.getByRole('table', { name: 'Services at touch density', exact: true });
  const rows = table.locator('tbody tr');
  const pane = page.locator('.docs-preview').filter({ has: table });

  const { scrollWidth, clientWidth } = await pane.evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  if (scrollWidth > clientWidth) {
    problems.push(`the pane scrolls sideways: ${scrollWidth}px of content in ${clientWidth}px`);
  }

  const { height } = await table.locator('thead tr').boundingBox();
  if (height < HEADER.min - ROUNDING || height > HEADER.max + ROUNDING) {
    problems.push(`the header row is ${height.toFixed(1)}px high`);
  }

  const areas = [];
  for (const checkbox of await table.getByRole('checkbox').all()) {
    areas.push(await checkbox.evaluate(tapArea));
  }
  const small = areas.filter(
    ({ left, right, top, bottom }) =>
      right - left < TAP - ROUNDING || bottom - top < TAP - ROUNDING,
  );
  if (small.length > 0) {
    const [{ left, right, top, bottom }] = small;
    problems.push(
      `${small.length} of ${areas.length} checkboxes take a tap in less than ${TAP}px, the first in ${(right - left).toFixed(1)} by ${(bottom - top).toFixed(1)}px`,
    );
  }
  for (const [index, a] of areas.entries()) {
    for (const b of areas.slice(index + 1)) {
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (across > ROUNDING && down > ROUNDING) {
        problems.push(`the areas of "${a.what}" and "${b.what}" overlap by ${down.toFixed(1)}px`);
      }
    }
  }

  for (const column of RIGHT_ALIGNED) {
    const header = table.getByRole('button', { name: column, exact: true });
    const index = await header.evaluate((element) => element.closest('th').cellIndex);
    const headerEnd = await header.evaluate(textRight);
    const numbersEnd = await rows.first().locator('td').nth(index).evaluate(textRight);
    if (Math.abs(headerEnd - numbersEnd) > SLACK) {
      problems.push(
        `"${column}" ends at ${headerEnd.toFixed(1)}px, its numbers at ${numbersEnd.toFixed(1)}px`,
      );
    }
  }

  // Walk up from the last row, so that each link comes into view from under the header.
  await rows.last().getByRole('link').focus();
  const scrollTop = () => table.evaluate((element) => element.parentElement.scrollTop);
  const startedAt = await scrollTop();
  const count = await rows.count();
  for (let index = count - 2; index >= 0; index -= 1) {
    // Past the checkbox of the row below, to this row's link.
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    const link = rows.nth(index).getByRole('link');
    const { reached, top, headerBottom } = await link.evaluate((element) => ({
      reached: element === document.activeElement,
      top: element.getBoundingClientRect().top,
      headerBottom: element.closest('table').tHead.getBoundingClientRect().bottom,
    }));
    if (!reached) {
      problems.push(`Shift+Tab does not reach the link of row ${index + 1}`);
      break;
    }
    if (top < headerBottom) {
      problems.push(
        `the focused link of row ${index + 1} starts ${(headerBottom - top).toFixed(1)}px above the end of the header`,
      );
    }
  }
  if ((await scrollTop()) >= startedAt) problems.push('the table did not scroll to its links');

  if (problems.length > 0) fail(problems.join('; '));
}
