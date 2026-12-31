/**
 * A diagram with `fit` shrinks to its box, down to 0.625 of its natural width, below which the box
 * scrolls, and is never enlarged; the same diagram without `fit` keeps its natural width.
 */
/* global document, getComputedStyle -- used by the functions that run in the page */
export const name = 'mermaid-fit';

/** Widths are compared with this much slack, in px, for sub-pixel layout. */
const SLACK = 1;
/** The least share of its natural width a diagram shrinks to: `render.ts` sets it. */
const LEAST = 0.625;
/** The room inside the box, as shares of the natural width: more, a little less, and far less. */
const ROOMS = [1.2, 0.8, 0.4];
/** The limit on the wait for both drawings: the frame loads Mermaid whole. */
const DRAW_LIMIT = 60_000;

const BOXES = ['mermaid-with-fit', 'mermaid-without-fit'];

/** Whether the diagram of every box in `testIds` is drawn. */
function drawn(testIds) {
  return testIds.every((id) =>
    document.querySelector(`[data-testid="${id}"] figure[data-state="ready"]`),
  );
}

/** The natural width of the drawing in the box, from its `width` attribute. */
function naturalWidth(box) {
  const host = box.querySelector('[role="img"]').firstElementChild;
  return Number(host.shadowRoot.querySelector('svg').getAttribute('width'));
}

/** Sets the box's width so that the room inside the diagram's area is `room` px, then measures. */
function measureAt(box, room) {
  const area = box.querySelector('[role="img"]');
  const inside = () => {
    const { paddingLeft, paddingRight } = getComputedStyle(area);
    return area.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
  };
  box.style.maxWidth = 'none';
  box.style.width = `${room + box.getBoundingClientRect().width - inside()}px`;
  const svg = area.firstElementChild.shadowRoot.querySelector('svg');
  return {
    room: inside(),
    width: svg.getBoundingClientRect().width,
    scrolls: area.scrollWidth > area.clientWidth,
  };
}

const px = (value) => `${Math.round(value * 10) / 10}px`;
const near = (a, b) => Math.abs(a - b) <= SLACK;

export async function run(page, { open, fail }) {
  await open('/patterns/mermaid-diagram');
  await page.waitForFunction(drawn, BOXES, { timeout: DRAW_LIMIT });

  const problems = [];
  for (const testId of BOXES) {
    const fit = testId === 'mermaid-with-fit';
    const box = page.getByTestId(testId);
    const natural = await box.evaluate(naturalWidth);
    if (!(natural > 0)) {
      problems.push(`${testId}: the drawing has no natural width`);
      continue;
    }
    for (const share of ROOMS) {
      const wanted = natural * share;
      const { room, width, scrolls } = await box.evaluate(measureAt, wanted);
      const where = `${testId}, ${px(natural)} wide by nature, in ${px(room)}`;
      if (!near(room, wanted)) {
        problems.push(`${where}: the room is not the ${px(wanted)} asked for`);
        continue;
      }
      const expected = fit ? Math.min(natural, Math.max(room, natural * LEAST)) : natural;
      if (!near(width, expected)) {
        problems.push(`${where}: the drawing is ${px(width)} wide, not ${px(expected)}`);
      }
      const shouldScroll = expected > room + SLACK;
      if (scrolls !== shouldScroll) {
        problems.push(`${where}: the box ${scrolls ? 'scrolls' : 'does not scroll'} sideways`);
      }
    }
  }
  if (problems.length > 0) fail(problems.join('; '));
}
