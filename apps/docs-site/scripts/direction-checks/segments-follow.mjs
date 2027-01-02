/**
 * In a right-to-left page the options of a SegmentedControl run from the right: the first option
 * is the rightmost, and the Left arrow key selects the second.
 */
export const name = 'segments-follow';

/**
 * How long the arrow key is held, in ms. Radix moves focus a moment after the key goes down, and
 * selects the option focus lands on only while the key is still down: a key let go at once, as
 * Playwright lets it go by default, can move focus and select nothing.
 */
const HOLD = 100;

export async function run(page, { open, turn, settle, fail }) {
  await open('/components/segmented-control');
  await turn(page);
  const options = page
    .getByRole('radiogroup', { name: 'Time range', exact: true })
    .getByRole('radio');
  const read = () =>
    options.evaluateAll((elements) =>
      elements.map((element) => ({
        label: element.textContent.trim(),
        left: element.getBoundingClientRect().left,
        selected: element.getAttribute('aria-checked') === 'true',
      })),
    );
  const drawn = await read();
  const [first, second] = drawn;
  const problems = [];

  const rightmost = drawn.reduce((a, b) => (b.left > a.left ? b : a));
  if (rightmost !== first) {
    problems.push(
      `the first option, "${first.label}", is at x ${Math.round(first.left)}, and "${rightmost.label}" is right of it at x ${Math.round(rightmost.left)}`,
    );
  }

  // The second option is named: a key that went the other way would wrap round to the last one.
  await options.first().focus();
  await page.keyboard.press('ArrowLeft', { delay: HOLD });
  const after = await settle(read, (result) => result[1].selected);
  if (!after[1].selected) {
    const selected = after.filter((option) => option.selected).map((option) => option.label);
    problems.push(
      `ArrowLeft from "${first.label}" selected "${selected.join('", "')}", not "${second.label}"`,
    );
  }
  if (problems.length > 0) fail(problems.join('; '));
}
