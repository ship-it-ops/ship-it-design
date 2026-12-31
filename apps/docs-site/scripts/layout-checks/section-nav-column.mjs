/** A vertical section nav in a fixed grid column fills it: the list ends where the column ends. */
export const name = 'section-nav-column';

const COLUMN = 192;
const TOLERANCE = 1;

export async function run(page, { open, fail }) {
  await open('/patterns/section-nav', { width: 1280, height: 900 });
  const grid = page.getByTestId('section-nav-column');
  const gridLeft = await grid.evaluate((element) => element.getBoundingClientRect().left);
  const listRight = await grid
    .getByRole('list')
    .evaluate((element) => element.getBoundingClientRect().right);
  const width = listRight - gridLeft;
  if (Math.abs(width - COLUMN) > TOLERANCE) {
    fail(`the list ends ${Math.round(width)}px into its ${COLUMN}px column`);
  }
}
