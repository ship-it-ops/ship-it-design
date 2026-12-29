/** A margin at the top of a wizard's step adds to the space below the progress list. */
export const name = 'wizard-step-margin';

/**
 * The space, in px, from the progress list to the step's text: the 22px a wizard puts below the
 * list (spacing step 5), and the 24px margin at the top of the step. Worked out from those two and
 * confirmed in Chrome at 1280 by 900, as the distance between the two rectangles, on the wizard as
 * it was when this check was added. The two margins collapse to 24px when nothing keeps them apart,
 * as they did before the wizard's content scrolled.
 */
const SPACE = 46;
const TOLERANCE = 1;

export async function run(page, { open, opened, fail }) {
  await open('/patterns/wizard-dialog');
  await page.getByRole('button', { name: 'Remove a service', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Remove a service', exact: true });
  await opened(panel);
  const list = await panel.getByRole('list', { name: 'Progress' }).boundingBox();
  const text = await panel.getByText('Removing a service cannot be undone.').boundingBox();
  const space = text.y - (list.y + list.height);
  if (Math.abs(space - SPACE) > TOLERANCE) {
    fail(`the step's text is ${space}px below the progress list, not ${SPACE}px`);
  }
}
