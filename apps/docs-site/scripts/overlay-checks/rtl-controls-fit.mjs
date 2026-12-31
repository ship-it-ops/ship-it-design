/**
 * In a right-to-left page, form controls at the end of a row do not make an overlay scroll
 * sideways. In a form, Radix renders a hidden native input beside each of these controls, and
 * whatever sticks out on the left can be scrolled to when the page runs right to left. The input
 * must also lie within its control: a Checkbox or a Radio is small enough for the overlay's
 * padding to take up what sticks out, but its touch size is not.
 */
/* global document, getComputedStyle -- used by the functions that run in the page */
export const name = 'rtl-controls-fit';

const CONTROLS = [
  'a SegmentedControl in a Field',
  'a SegmentedControl',
  'a Switch',
  'a Checkbox',
  'a Radio',
];
const OVERLAYS = [
  ['WizardDialog', '/patterns/wizard-dialog', 'Set up deploys', 'dialog'],
  ['FormDrawer', '/patterns/form-drawer', 'Edit service', 'dialog'],
  ['Dialog', '/components/dialog', 'Open tall dialog', 'dialog'],
  ['AlertDialog', '/components/dialog', 'Open long alert', 'alertdialog'],
];

/** Opens an overlay in a right-to-left page and returns its panel. */
async function openRtl(page, { open, opened }, [, path, opener, role]) {
  await open(path);
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
  });
  await page.getByRole('button', { name: opener, exact: true }).click();
  const panel = page.getByRole(role);
  await opened(panel);
  return panel;
}

export async function run(page, helpers) {
  const wizard = await openRtl(page, helpers, OVERLAYS[0]);
  const rows = await wizard.evaluate((element) =>
    Array.from(element.querySelectorAll('form > *'), (row) => ({
      html: row.outerHTML,
      hasInput: row.querySelector('input[aria-hidden="true"]') !== null,
    })),
  );
  if (rows.length !== CONTROLS.length || !rows.every(({ hasInput }) => hasInput)) {
    helpers.fail(`the wizard's form does not hold ${CONTROLS.length} controls with a hidden input`);
  }

  const problems = [];
  for (const overlay of OVERLAYS) {
    const panel = await openRtl(page, helpers, overlay);
    // The other examples hold no such controls, so the check puts in the wizard's, one by one.
    const measured = await panel.evaluate(
      (element, contents) => {
        const scroller = Array.from(element.querySelectorAll('*')).find((node) =>
          ['auto', 'scroll'].includes(getComputedStyle(node).overflowY),
        );
        return contents.map((html) => {
          scroller.innerHTML = html;
          const outside = Array.from(scroller.querySelectorAll('input'), (input) => {
            const inner = input.getBoundingClientRect();
            const outer = input.parentElement.getBoundingClientRect();
            return Math.max(outer.left - inner.left, inner.right - outer.right);
          });
          return {
            scrolls: scroller.scrollWidth - scroller.clientWidth,
            sticksOut: Math.round(Math.max(...outside)),
          };
        });
      },
      rows.map(({ html }) => html),
    );
    measured.forEach(({ scrolls, sticksOut }, index) => {
      if (scrolls <= 0 && sticksOut <= 0) return;
      problems.push(
        `${CONTROLS[index]} in a ${overlay[0]} scrolls ${scrolls}px sideways, its input ${sticksOut}px outside it`,
      );
    });
  }
  if (problems.length > 0) helpers.fail(problems.join('; '));
}
