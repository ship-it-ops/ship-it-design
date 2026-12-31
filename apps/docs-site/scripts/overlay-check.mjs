/**
 * Overlay check: confirms, in Chrome, what jsdom cannot see of the Dialog, the AlertDialog, the
 * WizardDialog, the Drawer and the Toast: that a tall one fits the window and scrolls, that a
 * dialog that fits keeps its height, that a footer's buttons stay in view, that each step of a
 * wizard opens at its top unless it focuses or scrolls to something, that a margin in a step is
 * kept, that focus on a hidden control scrolls to it, that long text can be scrolled by keyboard,
 * that form controls in a right-to-left page do not make an overlay scroll sideways, that focus
 * starts on the right control and goes back to the button that opened the overlay, and that a toast
 * can be used while a dialog is open. Each check is a module in `overlay-checks/`.
 *
 * It needs a docs build (`pnpm exec turbo run build --filter=docs-site`, which writes
 * `apps/docs-site/out`) and Google Chrome installed locally. It is run by hand, from the
 * repository root:
 *
 *   node apps/docs-site/scripts/overlay-check.mjs [--only <check>[,<check>]]
 *
 * It prints one line per check, in a fixed order: `ok <check>`; `FAIL <check> <what it
 * measured>`; or `FAIL <check> (could not run: <reason>)` when the check broke before it could
 * measure. It serves the export on 127.0.0.1 only and the browser loads nothing from any other
 * origin. Exit status: 0 when every check it ran passes, 1 when one fails or the docs are not
 * built, 2 on a usage error.
 *
 * A check module exports its `name` and an async `run(page, helpers)`, which returns when the
 * check passes and calls `helpers.fail(<what it measured>)` when it does not. Anything else it
 * throws, such as a Playwright timeout, is reported as "could not run".
 */
import * as alertLong from './overlay-checks/alert-long.mjs';
import * as dialogHeightUnchanged from './overlay-checks/dialog-height-unchanged.mjs';
import * as dialogTall from './overlay-checks/dialog-tall.mjs';
import * as drawerFooterWraps from './overlay-checks/drawer-footer-wraps.mjs';
import * as focusReturns from './overlay-checks/focus-returns.mjs';
import * as formDrawerFirstField from './overlay-checks/form-drawer-first-field.mjs';
import * as formDrawerRadioFirst from './overlay-checks/form-drawer-radio-first.mjs';
import * as hiddenControlScrolls from './overlay-checks/hidden-control-scrolls.mjs';
import * as rtlControlsFit from './overlay-checks/rtl-controls-fit.mjs';
import * as textScrollsByKeyboard from './overlay-checks/text-scrolls-by-keyboard.mjs';
import * as toastUnderDialog from './overlay-checks/toast-under-dialog.mjs';
import * as wizardStepMargin from './overlay-checks/wizard-step-margin.mjs';
import * as wizardStepPosition from './overlay-checks/wizard-step-position.mjs';
import * as wizardTall from './overlay-checks/wizard-tall.mjs';
import { runPageChecks } from './page-checks.mjs';

/** Every check, in the order its line is printed. */
const CHECKS = [
  dialogHeightUnchanged,
  dialogTall,
  alertLong,
  wizardTall,
  wizardStepPosition,
  wizardStepMargin,
  hiddenControlScrolls,
  textScrollsByKeyboard,
  rtlControlsFit,
  drawerFooterWraps,
  focusReturns,
  formDrawerFirstField,
  formDrawerRadioFirst,
  toastUnderDialog,
];

runPageChecks('overlay-check', CHECKS);
