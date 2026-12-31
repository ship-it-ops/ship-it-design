/**
 * At touch density the area around a small button makes nothing scroll: not the document, not the
 * dialog or drawer it closes, and not a box with 16px of padding around an alert or a file chip.
 * Nor does it take the taps of what is beside it: the dialog's title and the drawer's action.
 */
/* global document, window -- used by the functions that run in the page */
export const name = 'tap-area-fits';

const PHONE = { width: 390, height: 844 };
/** What the area must measure on each side at touch density, in px. */
const AREA = 44;
/** A box that scrolls, as narrow as what it holds, so that nothing but its padding is spare. */
const BOX_CSS = `[data-tap="alert-dismiss"], [data-tap="file-remove"] {
  box-sizing: border-box; width: fit-content; max-width: 100%; padding: 16px; overflow: auto;
}`;
const NO_AREAS_CSS = `[class*="tap-area"]::after { display: none !important; }`;

/** How far each element scrolls: the size of what it holds, in px. */
async function scrollSizes(boxes) {
  const sizes = {};
  for (const [what, box] of Object.entries(boxes)) {
    sizes[what] = await box.evaluate(({ scrollWidth, scrollHeight }) => ({
      width: scrollWidth,
      height: scrollHeight,
    }));
  }
  return sizes;
}

/** A sentence for each box that scrolls further with the areas than without them. */
async function widened(page, boxes) {
  const withAreas = await scrollSizes(boxes);
  const style = await page.addStyleTag({ content: NO_AREAS_CSS });
  const without = await scrollSizes(boxes);
  await style.evaluate((element) => element.remove());
  return Object.keys(boxes).flatMap((what) => {
    const [a, b] = [withAreas[what], without[what]];
    if (a.width <= b.width && a.height <= b.height) return [];
    return `${what} scrolls ${a.width}x${a.height}, and ${b.width}x${b.height} without the areas`;
  });
}

/** A sentence when the button has no area to measure, which would let every other part pass. */
async function withoutArea(what, button) {
  const { width, height } = await button.evaluate((element) => {
    const style = window.getComputedStyle(element, '::after');
    return { width: style.width, height: style.height };
  });
  if (parseFloat(width) >= AREA && parseFloat(height) >= AREA) return [];
  return [`the area of ${what} is ${width} by ${height}, not ${AREA}px or more`];
}

/** One touch the size of a point in the middle of `target`; returns whether its click reached it. */
async function tapReaches(page, session, target) {
  const { x, y } = await target.evaluate((element) => {
    window.tapReached = undefined;
    // Decided as the click arrives, because the tap may take the target off the page.
    window.addEventListener(
      'click',
      (event) => {
        window.tapReached = event.composedPath().includes(element);
      },
      { capture: true, once: true },
    );
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  });
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y, radiusX: 0, radiusY: 0 }],
  });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.tapReached !== undefined);
  return page.evaluate(() => window.tapReached);
}

export async function run(page, { open, opened, fail }) {
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const problems = [];
  const root = page.locator('html');
  const sample = (tap) => page.locator(`[data-tap="${tap}"]`);

  const show = async () => {
    await open('/foundations/touch', PHONE);
    await page.evaluate(() => {
      document.documentElement.dataset.density = 'touch';
    });
    await page.addStyleTag({ content: BOX_CSS });
  };
  const showOverlay = async (tap) => {
    await show();
    await sample(tap).getByRole('button').press('Enter');
    const overlay = page.getByRole('dialog');
    await opened(overlay);
    return overlay;
  };

  await show();
  const alert = sample('alert-dismiss');
  const chip = sample('file-remove');
  problems.push(
    ...(await withoutArea("the alert's button", alert.getByRole('button'))),
    ...(await withoutArea("the file chip's button", chip.getByRole('button'))),
    ...(await widened(page, {
      'the document': root,
      'the box of the alert': alert,
      'the box of the file chip': chip,
    })),
  );

  const dialog = await showOverlay('dialog-close');
  problems.push(
    ...(await withoutArea("the dialog's Close", dialog.getByRole('button', { name: 'Close' }))),
    ...(await widened(page, { 'the document under the dialog': root, 'the dialog': dialog })),
  );
  await tapReaches(page, session, dialog.getByRole('heading', { name: 'Rename' }));
  // Long enough for the dialog to go, if the tap closed it.
  await page.waitForTimeout(300);
  if (!(await dialog.isVisible())) problems.push("a tap on the dialog's title closed it");

  const drawer = await showOverlay('drawer-close');
  problems.push(
    ...(await withoutArea("the drawer's Close", drawer.getByRole('button', { name: 'Close' }))),
    ...(await widened(page, { 'the document under the drawer': root, 'the drawer': drawer })),
  );
  if (!(await tapReaches(page, session, drawer.getByRole('button', { name: 'Reset' })))) {
    problems.push("a tap on the middle of the drawer's action did not reach it");
  }

  if (problems.length > 0) fail(problems.join('; '));
}
