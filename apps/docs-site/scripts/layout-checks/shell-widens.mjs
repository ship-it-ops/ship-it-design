/**
 * When the window widens past the breakpoint, the shell's open drawer closes and focus moves into
 * the navigation that is now on the page.
 */
/* global document -- used by the function that runs in the page */
export const name = 'shell-widens';

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 844 };

export async function run(page, { open, opened, settle, focused, fail }) {
  await open('/demo/app-shell', PHONE);
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Navigation', exact: true });
  await opened(drawer);

  await page.setViewportSize(DESKTOP);
  const dialogs = await settle(
    () => drawer.count(),
    (count) => count === 0,
  );
  if (dialogs > 0) fail(`at ${DESKTOP.width}px the drawer is still open`);

  const rail = page.getByRole('navigation', { name: 'Primary', exact: true });
  const focusInRail = await settle(
    () => rail.evaluate((element) => element.contains(document.activeElement)),
    Boolean,
  );
  if (!focusInRail) {
    fail(`the drawer closed, and focus is on ${await focused(page)}, not in the navigation`);
  }
}
