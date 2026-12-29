/**
 * Focus on a visually hidden control far down an overlay scrolls the overlay to it. Such a control
 * is absolutely positioned, so it scrolls with the content only when the scroller is positioned.
 */
/* global document, getComputedStyle -- used by the function that runs in the page */
export const name = 'hidden-control-scrolls';

const OVERLAYS = [
  ['/components/dialog', 'Open tall dialog', 'dialog', 'Release notes'],
  ['/components/dialog', 'Open long alert', 'alertdialog', 'Delete workspace?'],
  ['/components/dialog', 'Open drawer', 'dialog', 'Filters'],
  ['/patterns/wizard-dialog', 'Open tall wizard', 'dialog', 'Move a service'],
];

export async function run(page, { open, opened, outsideWindow, fail }) {
  const problems = [];
  for (const [path, opener, role, title] of OVERLAYS) {
    await open(path, { width: 800, height: 600 });
    await page.getByRole('button', { name: opener, exact: true }).click();
    const panel = page.getByRole(role, { name: title, exact: true });
    await opened(panel);
    // The examples hold no such control, so the check adds one, below a tall spacer.
    const added = await panel.evaluate((element) => {
      const scroller = Array.from(element.querySelectorAll('*')).find((node) =>
        ['auto', 'scroll'].includes(getComputedStyle(node).overflowY),
      );
      if (!scroller) return false;
      const row = document.createElement('div');
      row.dataset.testid = 'row';
      row.style.paddingTop = '3000px';
      row.innerHTML = '<input type="checkbox" class="sr-only" aria-label="Hidden">Last row';
      scroller.append(row);
      row.querySelector('input').focus();
      return true;
    });
    if (!added) {
      problems.push(`nothing inside "${title}" can scroll`);
      continue;
    }
    problems.push(
      ...(await outsideWindow(page, {
        [`the focused control in "${title}"`]: panel.getByRole('checkbox', { name: 'Hidden' }),
      })),
    );
  }
  if (problems.length > 0) fail(problems.join('; '));
}
