/**
 * Direction check: confirms, in Chrome, what jsdom cannot see of a right-to-left page: that the
 * tabs, the options of a segmented control and the day cells of a calendar run from the right and
 * the Left arrow key moves on to the next one, that a slider fills from the right, that a menu
 * opens against the right edge of its button, that the thumb of a switch rests at the right, that
 * a carousel shows the slide it names, that a strip of tabs brings the selected one into view,
 * that the shell's drawer opens at the right and a toast sits at the left, that the boxes of a
 * one-time code still read left to right, and that a region follows its own provider and a
 * left-to-right island inside it keeps its direction. Each check is a module in
 * `direction-checks/`.
 *
 * It needs a docs build (`pnpm exec turbo run build --filter=docs-site`, which writes
 * `apps/docs-site/out`) and Google Chrome installed locally. It is run by hand, from the
 * repository root:
 *
 *   node apps/docs-site/scripts/direction-check.mjs [--ltr] [--only <check>[,<check>]]
 *
 * It prints one line per check, in a fixed order: `ok <check>`; `FAIL <check> <what it
 * measured>`; or `FAIL <check> (could not run: <reason>)` when the check broke before it could
 * measure. It serves the export on 127.0.0.1 only and the browser loads nothing from any other
 * origin. Exit status: 0 when every check it ran passes, 1 when one fails or the docs are not
 * built, 2 on a usage error.
 *
 * `--ltr` leaves every page as it loads, left-to-right. It is there to show that each check can
 * fail, not to test a left-to-right page: with it every check prints `FAIL` but
 * `region-follows-its-provider` and `island-keeps-its-direction`. The examples those two read
 * bring their own direction, so they pass on any page, and each carries its own control instead:
 * a second measurement, with a `dir` attribute taken away in the page, that must give the opposite
 * result.
 *
 * A check module exports its `name` and an async `run(page, helpers)`, which returns when the
 * check passes and calls `helpers.fail(<what it measured>)` when it does not. Anything else it
 * throws, such as a Playwright timeout, is reported as "could not run". The helpers are those of
 * `page-checks.mjs` and one more, `turn`, below.
 */
/* global document, getComputedStyle -- used by the functions that run in the page */
import * as calendarKeys from './direction-checks/calendar-keys.mjs';
import * as carouselMoves from './direction-checks/carousel-moves.mjs';
import * as drawerOpensAtStart from './direction-checks/drawer-opens-at-start.mjs';
import * as islandKeepsItsDirection from './direction-checks/island-keeps-its-direction.mjs';
import * as menuFollows from './direction-checks/menu-follows.mjs';
import * as menubarKeys from './direction-checks/menubar-keys.mjs';
import * as otpReadsLeftToRight from './direction-checks/otp-reads-left-to-right.mjs';
import * as regionFollowsItsProvider from './direction-checks/region-follows-its-provider.mjs';
import * as segmentsFollow from './direction-checks/segments-follow.mjs';
import * as sliderFillsFromTheRight from './direction-checks/slider-fills-from-the-right.mjs';
import * as stripReveals from './direction-checks/strip-reveals.mjs';
import * as switchStaysInItsTrack from './direction-checks/switch-stays-in-its-track.mjs';
import * as tabsFollow from './direction-checks/tabs-follow.mjs';
import * as toastSitsAtTheEnd from './direction-checks/toast-sits-at-the-end.mjs';
import { runPageChecks } from './page-checks.mjs';

/** Every check, in the order its line is printed. */
const CHECKS = [
  tabsFollow,
  segmentsFollow,
  sliderFillsFromTheRight,
  menuFollows,
  menubarKeys,
  switchStaysInItsTrack,
  calendarKeys,
  stripReveals,
  carouselMoves,
  drawerOpensAtStart,
  toastSitsAtTheEnd,
  regionFollowsItsProvider,
  otpReadsLeftToRight,
  islandKeepsItsDirection,
];

const LTR_OPTION = '--ltr';
const argv = process.argv.slice(2);
const ltr = argv.includes(LTR_OPTION);

/**
 * Turns the loaded page right-to-left, unless `--ltr` was given: sets `dir="rtl"` on `<html>` and
 * waits until every example pane is drawn that way. A pane sits inside the docs site's own Tabs,
 * which writes the direction it reads from `<html>` on its root, so a pane is right-to-left only
 * once React has rendered again.
 */
async function turn(page, { settle, fail }) {
  if (ltr) return;
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
  });
  const notTurned = await settle(
    () =>
      page.evaluate(
        () =>
          Array.from(document.querySelectorAll('.docs-preview')).filter(
            (pane) => getComputedStyle(pane).direction !== 'rtl',
          ).length,
      ),
    (count) => count === 0,
  );
  if (notTurned > 0) {
    fail(`with dir="rtl" on <html>, ${notTurned} example panes are still drawn left-to-right`);
  }
}

/** Each check with `turn(page)` among its helpers. */
const checks = CHECKS.map(({ name, run }) => ({
  name,
  run: (page, helpers) => run(page, { ...helpers, turn: (target) => turn(target, helpers) }),
}));

runPageChecks(
  'direction-check',
  checks,
  argv.filter((argument) => argument !== LTR_OPTION),
);
