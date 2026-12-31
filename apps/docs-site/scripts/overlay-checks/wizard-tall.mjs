/**
 * A wizard taller than the window keeps its title and footer in view, whether its step or its
 * description is long, and each step opens at its top.
 */
/* global getComputedStyle -- used by the functions that run in the page */
export const name = 'wizard-tall';

/** The title and the footer's buttons, which stay in view whatever the wizard holds. */
const frame = (panel, title, primary) => ({
  'the panel': panel,
  'the title': panel.getByRole('heading', { name: title, exact: true }),
  '"Back"': panel.getByRole('button', { name: 'Back', exact: true }),
  [`"${primary}"`]: panel.getByRole('button', { name: primary, exact: true }),
});

/** Scrolls what scrolls inside `panel` to its end, and returns whether anything does. */
const scrollToEnd = (panel) =>
  panel.evaluate((element) => {
    const area = Array.from(element.querySelectorAll('*')).find(
      (node) =>
        ['auto', 'scroll'].includes(getComputedStyle(node).overflowY) &&
        node.scrollHeight > node.clientHeight,
    );
    if (area) area.scrollTop = area.scrollHeight;
    return area !== undefined;
  });

async function checkSteps(page, { opened, outsideWindow }) {
  await page.getByRole('button', { name: 'Open tall wizard', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Move a service', exact: true });
  await opened(panel);
  const problems = await outsideWindow(page, frame(panel, 'Move a service', 'Next'));
  if (!(await scrollToEnd(panel))) return [...problems, 'nothing inside the tall wizard scrolls'];
  problems.push(
    ...(await outsideWindow(page, {
      'Note 30, after scrolling,': panel.getByText(/^Note 30\b/),
    })),
  );

  await panel.getByRole('button', { name: 'Next', exact: true }).click();
  const first = panel.getByText(/^Check 1\b/);
  await first.waitFor();
  problems.push(
    ...(await outsideWindow(page, {
      'the progress list, on the second step,': panel.getByRole('list', { name: 'Progress' }),
      'Check 1, on the second step,': first,
      ...frame(panel, 'Move a service', 'Done'),
    })),
  );
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  return problems;
}

async function checkDescription(page, { opened, outsideWindow }) {
  await page
    .getByRole('button', { name: 'Open wizard with a long description', exact: true })
    .click();
  const panel = page.getByRole('dialog', { name: 'Choose a region', exact: true });
  await opened(panel);
  const problems = await outsideWindow(page, frame(panel, 'Choose a region', 'Next'));
  if (!(await scrollToEnd(panel))) {
    return [...problems, 'nothing inside the wizard with a long description scrolls'];
  }
  problems.push(
    ...(await outsideWindow(page, {
      'the step below a long description, after scrolling,': panel.getByText(
        'The service moves to eu-west-1.',
      ),
    })),
  );
  return problems;
}

export async function run(page, helpers) {
  await helpers.open('/patterns/wizard-dialog', { width: 800, height: 600 });
  const problems = await checkSteps(page, helpers);
  problems.push(...(await checkDescription(page, helpers)));
  if (problems.length > 0) helpers.fail(problems.join('; '));
}
