/**
 * In a right-to-left page a Carousel shows the slide it names: a looping one starts on its first
 * slide when it mounts, Previous wraps round to the last slide and Next back to the first and on,
 * and the Previous button is on the right. One that does not loop moves on with Next too.
 *
 * The looping sequence then runs once more in a page left as it loads, whatever the options of the
 * script, with the Previous button on the left: the first pass is the one that needs a
 * right-to-left page.
 */
export const name = 'carousel-moves';

/** Where each example is among those of the page: two of them have the same name. */
const DEFAULT_EXAMPLE = 0;
const LOOPING_EXAMPLE = 2;
/** A slide is drawn in place when its edge is this close, in px, to the viewport's. */
const SLACK = 1;

/**
 * The slide drawn over the centre of the carousel's viewport: its `aria-label`, or `null` for a
 * copy that is `aria-hidden`; how far its left edge is from the viewport's; and the left edge of
 * each arrow button.
 */
function read(carousel) {
  return carousel.evaluate((region) => {
    const viewport = region.querySelector('[aria-roledescription="slide"]').parentElement;
    const box = viewport.getBoundingClientRect();
    const centre = box.left + box.width / 2;
    const slide = Array.from(viewport.children).find((child) => {
      const { left, right } = child.getBoundingClientRect();
      return left <= centre && centre < right;
    });
    const leftOf = (label) =>
      region.querySelector(`button[aria-label="${label}"]`).getBoundingClientRect().left;
    return {
      shown:
        slide?.getAttribute('aria-hidden') === 'true' ? null : slide?.getAttribute('aria-label'),
      offset: slide ? slide.getBoundingClientRect().left - box.left : Infinity,
      previous: leftOf('Previous slide'),
      next: leftOf('Next slide'),
    };
  });
}

const describe = (shown) => (shown ? `"${shown}"` : 'a hidden copy of a slide');

/**
 * Waits for the carousel to come to rest on the slide `label`, and returns a sentence when the
 * slide at the centre of its viewport is another one.
 */
async function requireSlide(carousel, { settle }, when, label) {
  const { shown } = await settle(
    () => read(carousel),
    (result) => result.shown === label && Math.abs(result.offset) <= SLACK,
  );
  return shown === label
    ? []
    : [`${when}, the slide at the centre is ${describe(shown)}, not "${label}"`];
}

const press = (carousel, label) =>
  carousel.getByRole('button', { name: label, exact: true }).click();

/**
 * Mounts the looping example again, so that it starts under the page's direction, and takes it
 * through the sequence. `previousSide` is the side its Previous button must be on.
 */
async function loopingSequence(page, helpers, previousSide) {
  const { settle, fail } = helpers;
  const panes = page.locator('.docs-preview');
  const all = await panes.count();
  // Each example has a Preview tab and a Code tab above it, and only the chosen one is mounted.
  const tab = (label) => page.getByRole('tab', { name: label, exact: true }).nth(LOOPING_EXAMPLE);
  await tab('Code').click();
  const without = await settle(
    () => panes.count(),
    (count) => count === all - 1,
  );
  if (without !== all - 1) fail('a click on the Code tab of the looping example left it mounted');
  await tab('Preview').click();
  await panes.nth(all - 1).waitFor();

  const carousel = panes.nth(LOOPING_EXAMPLE).getByRole('region');
  const problems = await requireSlide(carousel, helpers, 'once mounted', '1 of 4');
  const steps = [
    ['Previous slide', '4 of 4'],
    ['Next slide', '1 of 4'],
    ['Next slide', '2 of 4'],
    ['Next slide', '3 of 4'],
  ];
  let from = '1 of 4';
  for (const [button, label] of steps) {
    await press(carousel, button);
    const when = `after ${button.split(' ')[0]} from "${from}"`;
    problems.push(...(await requireSlide(carousel, helpers, when, label)));
    from = label;
  }

  const { previous, next } = await read(carousel);
  const side = previous > next ? 'right' : 'left';
  if (side !== previousSide) {
    problems.push(
      `the Previous button is at x ${Math.round(previous)}, ${side} of the Next button at x ${Math.round(next)}`,
    );
  }
  return problems;
}

export async function run(page, helpers) {
  const { open, turn, fail } = helpers;
  await open('/patterns/carousel');
  await turn(page);
  const problems = await loopingSequence(page, helpers, 'right');
  // The first example does not loop, and it is left as it was mounted.
  const plain = page.locator('.docs-preview').nth(DEFAULT_EXAMPLE).getByRole('region');
  await press(plain, 'Next slide');
  problems.push(
    ...(await requireSlide(
      plain,
      helpers,
      'in the example that does not loop, after Next',
      '2 of 4',
    )),
  );

  await open('/patterns/carousel');
  const again = await loopingSequence(page, helpers, 'left');
  problems.push(...again.map((problem) => `in the page as it loads: ${problem}`));
  if (problems.length > 0) fail(problems.join('; '));
}
