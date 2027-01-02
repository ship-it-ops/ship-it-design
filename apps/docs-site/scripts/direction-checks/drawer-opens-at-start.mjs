/**
 * In a right-to-left page the shell's navigation drawer, which opens at the start side, lies
 * against the right edge of the window.
 */
/* global innerWidth -- used by the function that runs in the page */
export const name = 'drawer-opens-at-start';

/** Edges are compared with this much slack, in px, for sub-pixel layout. */
const SLACK = 1;
const PHONE = { width: 390, height: 844 };

export async function run(page, { open, turn, opened, settle, fail }) {
  await open('/demo/app-shell', PHONE);
  await turn(page);
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Navigation', exact: true });
  await opened(drawer);

  const measured = await settle(
    () =>
      drawer.evaluate((element) => {
        const { left, right } = element.getBoundingClientRect();
        return { left, right, window: innerWidth };
      }),
    ({ right, window }) => Math.abs(window - right) <= SLACK,
  );
  if (Math.abs(measured.window - measured.right) > SLACK) {
    fail(
      `the drawer is at x ${Math.round(measured.left)} to ${Math.round(measured.right)} in a window ${measured.window}px wide`,
    );
  }
}
