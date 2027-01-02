/**
 * A left-to-right island inside a right-to-left region, in a right-to-left page, keeps its
 * direction: its switch rests with the thumb at the left and the arrow of its back link is not
 * mirrored, while the switch and the arrow outside the island are.
 *
 * The control: without the `dir` attribute of the island, its switch and its arrow are mirrored
 * too.
 */
/* global getComputedStyle -- used by the functions that run in the page */
export const name = 'island-keeps-its-direction';

/** What the names in the example end with, outside the island and inside it. */
const OUTSIDE = 'right-to-left';
const ISLAND = 'left-to-right island';

/** Whether a computed `scale` turns its element around: `none` and `1` do not. */
const mirrors = (scale) => Number.parseFloat(scale) < 0;

export async function run(page, { open, turn, fail }) {
  await open('/get-started/right-to-left');
  await turn(page);
  // The second example on the page, `direction/island`: the first one holds the same names.
  const example = page.locator('.docs-preview').nth(1);
  const control = (where) =>
    example.getByRole('switch', { name: `Notifications, ${where}`, exact: true });
  const icon = (where) =>
    example.getByRole('link', { name: `Back to projects, ${where}`, exact: true }).locator('svg');

  /** The half of its track that the thumb of a switch rests in, and the `scale` of an arrow. */
  const read = async (where) => ({
    thumb: await control(where).evaluate((track) => {
      const centre = (element) => {
        const { left, right } = element.getBoundingClientRect();
        return (left + right) / 2;
      };
      return centre(track.firstElementChild) > centre(track) ? 'right' : 'left';
    }),
    scale: await icon(where).evaluate((element) => getComputedStyle(element).scale),
  });

  const problems = [];
  /** Requires both the switch and the arrow to be mirrored, or neither. */
  const requireMirrored = ({ thumb, scale }, mirrored, what) => {
    const half = mirrored ? 'right' : 'left';
    if (thumb !== half) {
      problems.push(`${what}, the switch rests with its thumb in the ${thumb} half of its track`);
    }
    if (mirrors(scale) !== mirrored) {
      problems.push(`${what}, the back link's icon has a computed scale of "${scale}"`);
    }
  };

  requireMirrored(await read(OUTSIDE), true, 'outside the island');
  requireMirrored(await read(ISLAND), false, 'in the island');

  // The control. The nearest element with `dir` around the island's switch is its wrapper.
  await control(ISLAND).evaluate((element) => element.closest('[dir]').removeAttribute('dir'));
  requireMirrored(await read(ISLAND), true, "without the island's dir attribute");
  if (problems.length > 0) fail(problems.join('; '));
}
