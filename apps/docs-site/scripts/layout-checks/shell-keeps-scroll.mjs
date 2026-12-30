/**
 * Closing the shell's drawer on a phone leaves the page where it was scrolled to. The button that
 * gets focus back is in a sticky bar, and a browser may scroll the page to where that bar would be
 * without `position: sticky`.
 */
/* global document, window -- used by the functions that run in the page */
export const name = 'shell-keeps-scroll';

const PHONE = { width: 390, height: 844 };

export async function run(page, { open, opened, settle, focused, fail }) {
  await open('/demo/app-shell', PHONE);
  // The demo may be shorter than the window, and only a long page can scroll.
  await page.evaluate(() => {
    document.querySelector('main').style.minHeight = '4000px';
    window.scrollTo({ top: 1500, behavior: 'instant' });
  });

  const menuButton = page.getByRole('button', { name: 'Open navigation', exact: true });
  await menuButton.click();
  const drawer = page.getByRole('dialog', { name: 'Navigation', exact: true });
  await opened(drawer);
  // Measured here because Playwright may scroll the page to click a button in a sticky bar.
  const before = await page.evaluate(() => window.scrollY);
  if (before < 500) {
    fail(`the page is at ${before}px, so near its top that nothing was checked`);
    return;
  }
  await page.keyboard.press('Escape');
  await settle(
    () => drawer.count(),
    (count) => count === 0,
  );

  const hasFocus = await settle(
    () => menuButton.evaluate((element) => element === document.activeElement),
    Boolean,
  );
  if (!hasFocus) fail(`the drawer closed, and focus is on ${await focused(page)}`);
  // The page scrolls smoothly, so a jump starts after focus has moved: wait until it is still.
  const after = await page.evaluate(async () => {
    let last;
    do {
      last = window.scrollY;
      await new Promise((resolve) => setTimeout(resolve, 200));
    } while (window.scrollY !== last);
    return last;
  });
  if (after !== before) fail(`closing the drawer scrolled the page from ${before}px to ${after}px`);
}
