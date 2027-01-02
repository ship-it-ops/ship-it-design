/**
 * In a right-to-left page the days of a calendar run from the right, so the Left arrow key moves
 * focus to the day after: the cell on the left in the same week, or the first cell of the next
 * week.
 */
/* global document -- used by the function that runs in the page */
export const name = 'calendar-keys';

/**
 * Runs in the page. The day that has focus: the date in its label, where it is drawn, and its
 * week and its place in that week, both counted from 0. `null` when focus is not on a day.
 */
function readFocusedDay() {
  const button = document.activeElement;
  const cell = button?.closest('[role="gridcell"]');
  if (!cell) return null;
  const week = cell.parentElement;
  return {
    label: button.getAttribute('aria-label'),
    left: button.getBoundingClientRect().left,
    // The row of weekday names comes first in the grid, so the weeks are counted from it.
    week: Array.from(week.parentElement.children).indexOf(week) - 1,
    place: Array.from(week.children).indexOf(cell),
  };
}

export async function run(page, { open, turn, opened, settle, fail }) {
  await open('/patterns/date-picker');
  await turn(page);
  await page.getByRole('button', { name: 'Pick a date', exact: true }).click();
  const calendar = page.getByRole('dialog', { name: 'Pick a date', exact: true });
  await opened(calendar);

  // The arrow keys start from the one day that is in the tab order.
  await calendar.locator('[role="gridcell"] button[tabindex="0"]').focus();
  const before = await page.evaluate(readFocusedDay);
  const date = new Date(before.label);
  const dayAfter = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);

  await page.keyboard.press('ArrowLeft');
  const after = await settle(
    () => page.evaluate(readFocusedDay),
    (day) => day !== null && day.label !== before.label,
  );
  if (after?.label !== dayAfter.toDateString()) {
    fail(
      `ArrowLeft from ${before.label} moved focus to ${after?.label ?? 'no day'}, not to ${dayAfter.toDateString()}`,
    );
  }
  const leftInTheWeek = after.week === before.week && after.left < before.left;
  const firstOfNextWeek = after.week === before.week + 1 && after.place === 0;
  if (!leftInTheWeek && !firstOfNextWeek) {
    fail(
      `${after.label} is at x ${Math.round(after.left)}, place ${after.place + 1} of week ${after.week + 1}: neither left of ${before.label}, at x ${Math.round(before.left)} in week ${before.week + 1}, nor first in the week after`,
    );
  }
}
