/**
 * In a board column with `reorderable: false`, a card dragged over the next one with a mouse moves
 * no other card aside while it is held there, and dropping it leaves the order as it was.
 */
export const name = 'board-fixed-order';

/** Positions are compared with this much slack, in px, for sub-pixel layout. */
const SLACK = 1;
/** How long the card is held, and how long after the drop the order is read: time to shuffle. */
const HOLD = 400;

const CARDS = '[data-board-list="done"] [data-board-card]';

/** The cards of Done in page order, each with its place in the board, and whether a drag is on. */
async function measure(board) {
  return board.evaluate((section, cards) => {
    const origin = section.getBoundingClientRect();
    return {
      dragging: section.getAttribute('data-dragging') === 'true',
      cards: Array.from(section.querySelectorAll(cards), (card) => {
        const rect = card.getBoundingClientRect();
        return {
          id: card.getAttribute('data-board-card'),
          top: rect.top - origin.top,
          left: rect.left - origin.left,
        };
      }),
    };
  }, CARDS);
}

const order = ({ cards }) => cards.map(({ id }) => id).join(', ');
const place = ({ left, top }) => `x ${Math.round(left)}, y ${Math.round(top)}`;

export async function run(page, { open, fail }) {
  await open('/patterns/board');
  const board = page.getByRole('region', { name: 'Board with move rules', exact: true });
  const cards = board.locator(CARDS);
  const button = cards.first().getByRole('button', { name: /^Move / });
  // Sideways too: the board can be wider than its preview, with Done out of view.
  await button.evaluate((element) =>
    element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }),
  );
  const before = await measure(board);
  if (before.cards.length < 3) {
    fail(`Done holds ${before.cards.length} cards, too few to check`);
  }

  const handle = await button.boundingBox();
  const [first, second] = before.cards;
  const x = handle.x + handle.width / 2;
  const y = handle.y + handle.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + (second.top - first.top), { steps: 10 });
  await page.waitForTimeout(HOLD);

  const problems = [];
  const held = await measure(board);
  const dragged = held.cards.find(({ id }) => id === first.id);
  if (!held.dragging || !dragged || Math.abs(dragged.top - second.top) > SLACK) {
    problems.push(
      `"${first.id}" is not held over "${second.id}", so nothing was checked: ${
        dragged ? `it is at ${place(dragged)}` : 'it left Done'
      }`,
    );
  }
  for (const card of before.cards.slice(1)) {
    const now = held.cards.find(({ id }) => id === card.id);
    if (!now) {
      problems.push(`while "${first.id}" is held over "${second.id}", "${card.id}" left Done`);
    } else if (Math.abs(now.top - card.top) > SLACK || Math.abs(now.left - card.left) > SLACK) {
      problems.push(
        `while "${first.id}" is held over "${second.id}", "${card.id}" moved from ${place(card)} to ${place(now)}`,
      );
    }
  }

  await page.mouse.up();
  await page.waitForTimeout(HOLD);
  const after = await measure(board);
  if (order(after) !== order(before)) {
    problems.push(`after the drop the order is ${order(after)}, not ${order(before)}`);
  }

  if (problems.length > 0) fail(problems.join('; '));
}
