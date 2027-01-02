/**
 * In a right-to-left page the tabs run from the right: the first tab is the rightmost, and the
 * Left arrow key moves focus from it to the second.
 */
/* global document -- used by the function that runs in the page */
export const name = 'tabs-follow';

export async function run(page, { open, turn, settle, focused, fail }) {
  await open('/patterns/tabs');
  await turn(page);
  const tabs = page.getByRole('tablist', { name: 'Tabs', exact: true }).getByRole('tab');
  const drawn = await tabs.evaluateAll((elements) =>
    elements.map((element) => ({
      label: element.textContent.trim(),
      left: element.getBoundingClientRect().left,
    })),
  );
  const [first, second] = drawn;
  const problems = [];

  const rightmost = drawn.reduce((a, b) => (b.left > a.left ? b : a));
  if (rightmost !== first) {
    problems.push(
      `the first tab, "${first.label}", is at x ${Math.round(first.left)}, and "${rightmost.label}" is right of it at x ${Math.round(rightmost.left)}`,
    );
  }

  // The second tab is named: a key that went the other way would wrap round to the last one.
  await tabs.first().focus();
  await page.keyboard.press('ArrowLeft');
  const onSecond = await settle(
    () => tabs.nth(1).evaluate((element) => element === document.activeElement),
    Boolean,
  );
  if (!onSecond) {
    problems.push(
      `ArrowLeft from "${first.label}" put focus on ${await focused(page)}, not on "${second.label}"`,
    );
  }
  if (problems.length > 0) fail(problems.join('; '));
}
