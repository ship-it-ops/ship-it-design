/**
 * Tap check: confirms, in Chrome, that a finger reaches each control at touch density. It taps the
 * middle of the control and the points 21px from it in each direction, which a 44px target holds,
 * and requires each tap to land on the control or its label. The controls are those of the example
 * `touch/controls`, on the touch page, and two of the AppShell demo.
 *
 * It needs a docs build (`pnpm exec turbo run build --filter=docs-site`, which writes
 * `apps/docs-site/out`) and Google Chrome installed locally. It is run by hand, from the
 * repository root:
 *
 *   node apps/docs-site/scripts/tap-check.mjs [--sizes] [--only <check>[,<check>]]
 *
 * It prints one line per check: `ok <check>`; `FAIL <check> <the points missed>`; or
 * `FAIL <check> (could not run: <reason>)` when the check broke before it could measure. With
 * `--sizes` it taps nothing and prints `ok <check> <width>x<height> <width>x<height>`, the size in
 * px the control is drawn at, at comfortable and then at touch density. Exit status: 0 when every
 * check it ran passes, 1 when one fails or the docs are not built, 2 on a usage error.
 */
/* global document, window -- used by the functions that run in the page */
import { runPageChecks } from './page-checks.mjs';

const TOUCH_PAGE = '/foundations/touch';
const SHELL_PAGE = '/demo/app-shell';
const PHONE = { width: 390, height: 844 };
const WIDE = { width: 1100, height: 844 };
/** How far from the middle of a control the outer taps are, in px. */
const REACH = 21;
/** How long the click of a tap may take to arrive, in ms. */
const TAP_LIMIT = 2_000;
const POINTS = [
  { where: 'middle', x: 0, y: 0 },
  { where: 'above', x: 0, y: -REACH },
  { where: 'right', x: REACH, y: 0 },
  { where: 'below', x: 0, y: REACH },
  { where: 'left', x: -REACH, y: 0 },
];

/** Finds the first element with this role, and this name when one is given. */
const byRole = (role, name) => (scope) =>
  scope.getByRole(role, name === undefined ? {} : { name, exact: true }).first();

const button = byRole('button');

/**
 * The controls. `find` finds the control in the `data-tap` element of its name, or in the whole
 * page when the control is on another page or `opener` has to be pressed first: that finds the
 * trigger in the `data-tap` element, and the check waits for the control to appear. The trigger is
 * pressed with `key`, `Enter` unless given. `event` is the event that chooses the control, when it
 * is not `click`; the control is then opened again for each point.
 */
const CONTROLS = {
  button: { find: button },
  input: { find: byRole('textbox') },
  select: { find: byRole('combobox') },

  switch: { find: byRole('switch') },
  'switch-sm': { find: byRole('switch') },
  checkbox: { find: byRole('checkbox') },
  radio: { find: byRole('radio') },

  combobox: { find: byRole('combobox') },
  'date-picker': { find: button },
  'date-range-picker': { find: button },

  'combobox-option': {
    opener: byRole('combobox'),
    key: 'ArrowDown',
    find: byRole('option', 'Frankfurt'),
    event: 'mousedown',
  },
  tab: { find: byRole('tab') },
  'tab-pill': { find: byRole('tab') },
  'section-nav': { find: byRole('link') },
  'nav-item': { find: byRole('link') },
  'nav-section': { find: button },
  'nav-bar': { viewport: WIDE, find: byRole('link') },
  'nav-bar-item': {
    viewport: WIDE,
    opener: byRole('button', 'Workspace'),
    // The dropdown is not portalled, and other samples hold a link of this name.
    find: (page) => byRole('link', 'Projects')(sample(page, 'nav-bar-item')),
  },
  'nav-bar-group': { find: button },
  segment: { find: byRole('radio') },
  'segment-sm': { find: byRole('radio') },
  'menu-item': { opener: button, find: byRole('menuitem', 'Rename') },
  'menubar-trigger': { find: byRole('menuitem') },
  'select-option': { opener: byRole('combobox'), find: byRole('option', 'Frankfurt') },
  'back-link': { find: byRole('link') },

  'dialog-close': { opener: button, find: byRole('button', 'Close') },
  'drawer-close': { opener: button, find: byRole('button', 'Close') },
  'listing-close': { opener: button, find: byRole('button', 'Close listing details') },
  'alert-dismiss': { find: button },
  'banner-dismiss': { find: button },
  'toast-dismiss': {
    opener: button,
    find: (page) =>
      page.getByRole('listitem').filter({ hasText: 'Changes saved' }).getByRole('button'),
  },
  'password-reveal': { find: button },
  'file-remove': { find: button },
  'shell-menu': { path: SHELL_PAGE, find: byRole('button', 'Open navigation') },
  'shell-collapse': {
    path: SHELL_PAGE,
    viewport: WIDE,
    find: byRole('button', 'Collapse sidebar'),
  },
  'nav-bar-menu': { find: byRole('button', 'Open navigation') },
  'sort-button': { find: button },
  'select-all': { find: byRole('checkbox', 'Select all rows') },
  'select-row': { find: byRole('checkbox', 'Select row s1') },
};

/** The part of the example that shows the control of this name. */
function sample(page, name) {
  return page.locator(`[data-tap="${name}"]`);
}

/** Scrolls an element to the middle of the window and lets what is anchored to it follow. */
async function centre(page, locator) {
  await locator.evaluate((element) =>
    element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }),
  );
  await page.waitForTimeout(100);
}

/** Presses the control's opener, if it has one, and waits for the control to appear. */
async function openControl(page, name, control, helpers) {
  const { opener, key = 'Enter' } = CONTROLS[name];
  if (!opener) return;
  const trigger = opener(sample(page, name));
  await centre(page, trigger);
  await trigger.press(key);
  await helpers.opened(control);
}

/** Loads the control's page at `density`, shows the control and returns it. */
async function showControl(page, name, density, helpers) {
  const { path = TOUCH_PAGE, viewport = PHONE, opener, find } = CONTROLS[name];
  await helpers.open(path, viewport);
  // On the document, because content in a portal takes the density of the document.
  await page.evaluate((value) => {
    document.documentElement.dataset.density = value;
  }, density);
  const control = find(opener || path !== TOUCH_PAGE ? page : sample(page, name));
  await openControl(page, name, control, helpers);
  await control.waitFor();
  return control;
}

/**
 * Undoes what the last tap did before its event was stopped. Some controls answer the press itself:
 * a menu bar opens its menu, and a dropdown closes when a press takes the focus out of it. A control
 * chosen by a `mousedown` is always opened again.
 */
async function restore(page, name, control, helpers) {
  const { opener, event } = CONTROLS[name];
  await page.waitForTimeout(100);
  if (opener) {
    if (event === undefined && (await control.isVisible())) return;
    await page.keyboard.press('Escape');
    await openControl(page, name, control, helpers);
  } else if ((await control.getAttribute('aria-expanded')) === 'true') {
    await page.keyboard.press('Escape');
  }
}

/**
 * Keeps the path of the `type` event of each tap for `missed`, and stops it, and the click a tap
 * ends in, before the page hears them, so that a tap chooses and dismisses nothing. Between taps it
 * lets every event through.
 */
async function recordTaps(page, type) {
  await page.evaluate((recorded) => {
    for (const name of new Set([recorded, 'click'])) {
      window.addEventListener(
        name,
        (event) => {
          if (!window.tapping) return;
          if (name === recorded) window.tapPath = event.composedPath();
          if (name === 'click') window.tapping = false;
          event.preventDefault();
          event.stopImmediatePropagation();
        },
        { capture: true },
      );
    }
  }, type);
}

/** Sends one touch, the size of a point, and waits for the click it ends in. */
async function tap(page, session, { x, y }) {
  await page.evaluate(() => {
    window.tapPath = undefined;
    window.tapping = true;
  });
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y, radiusX: 0, radiusY: 0 }],
  });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => !window.tapping, undefined, { timeout: TAP_LIMIT });
}

/** What the last tap landed on, or `null` when it was the control or its label. */
async function missed(control) {
  return control.evaluate((element) => {
    const path = window.tapPath;
    if ([element, ...(element.labels ?? [])].some((target) => path.includes(target))) return null;
    const role = path[0].getAttribute?.('role');
    return `<${path[0].localName}${role ? ` role=${role}` : ''}>`;
  });
}

async function checkTaps(page, name, helpers) {
  const control = await showControl(page, name, 'touch', helpers);
  const { event = 'click' } = CONTROLS[name];
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await recordTaps(page, event);

  const misses = [];
  for (const [index, point] of POINTS.entries()) {
    if (index > 0) await restore(page, name, control, helpers);
    await centre(page, control);
    const { left, top, width, height } = await rectOf(control);
    const at = { x: left + width / 2 + point.x, y: top + height / 2 + point.y };
    const { width: right, height: bottom } = page.viewportSize();
    if (at.x < 0 || at.y < 0 || at.x >= right || at.y >= bottom) {
      misses.push(`${point.where} (outside the window)`);
      continue;
    }
    await tap(page, session, at);
    const landed = await missed(control);
    if (landed !== null) misses.push(`${point.where} (landed on ${landed})`);
  }
  if (misses.length > 0) helpers.fail(`missed ${misses.join(', ')}`);
}

async function rectOf(control) {
  return control.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { left, top, width, height };
  });
}

/** The size the control is drawn at, at each density, each on a fresh page. */
async function printSizes(page, name, helpers) {
  const sizes = [];
  for (const density of ['comfortable', 'touch']) {
    const { width, height } = await rectOf(await showControl(page, name, density, helpers));
    sizes.push([width, height].map((side) => Math.round(side * 10) / 10).join('x'));
  }
  return sizes.join(' ');
}

const argv = process.argv.slice(2);
const run = argv.includes('--sizes') ? printSizes : checkTaps;
await runPageChecks(
  'tap-check',
  Object.keys(CONTROLS).map((name) => ({
    name,
    run: (page, helpers) => run(page, name, helpers),
  })),
  argv.filter((argument) => argument !== '--sizes'),
);
