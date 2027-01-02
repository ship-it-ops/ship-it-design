/**
 * A region with `dir="rtl"` and a DirectionProvider of its own is right-to-left in a page that is
 * not: its tabs run from the right and the arrow of its back link is mirrored. The page is left as
 * it loads, whatever the options of the script, because the example brings its own direction.
 *
 * The control: without the `dir` attribute of the region, that arrow is no longer mirrored.
 */
/* global getComputedStyle -- used by the functions that run in the page */
export const name = 'region-follows-its-provider';

/** The computed `scale` of a glyph that is mirrored. */
const MIRRORED = '-1 1';
/** Whether a computed `scale` turns its element around: `none` and `1` do not. */
const mirrors = (scale) => Number.parseFloat(scale) < 0;

export async function run(page, { open, fail }) {
  await open('/get-started/right-to-left');
  // The first example on the page, `direction/region`: the next one holds the same names.
  const region = page.locator('.docs-preview').first();
  const tabs = region
    .getByRole('tablist', { name: 'Sections, right-to-left', exact: true })
    .getByRole('tab');
  const icon = region
    .getByRole('link', { name: 'Back to projects, right-to-left', exact: true })
    .locator('svg');
  const problems = [];

  const drawn = await tabs.evaluateAll((elements) =>
    elements.map((element) => ({
      label: element.textContent.trim(),
      left: element.getBoundingClientRect().left,
    })),
  );
  const rightmost = drawn.reduce((a, b) => (b.left > a.left ? b : a));
  if (rightmost !== drawn[0]) {
    problems.push(
      `the first tab, "${drawn[0].label}", is at x ${Math.round(drawn[0].left)}, and "${rightmost.label}" is right of it at x ${Math.round(rightmost.left)}`,
    );
  }

  const scale = await icon.evaluate((element) => getComputedStyle(element).scale);
  if (scale !== MIRRORED) {
    problems.push(`the back link's icon has a computed scale of "${scale}", not "${MIRRORED}"`);
  }

  // The control. The nearest element with `dir` around the link is the region's wrapper.
  const without = await icon.evaluate((element) => {
    element.closest('[dir]').removeAttribute('dir');
    return getComputedStyle(element).scale;
  });
  if (mirrors(without)) {
    problems.push(
      `without the region's dir attribute, the back link's icon still has a computed scale of "${without}"`,
    );
  }
  if (problems.length > 0) fail(problems.join('; '));
}
