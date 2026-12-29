/** A dialog taller than the window stays inside it, and its content scrolls to the end. */
/* global getComputedStyle -- used by the function that runs in the page */
export const name = 'dialog-tall';

export async function run(page, { open, opened, outsideWindow, fail }) {
  await open('/components/dialog', { width: 800, height: 600 });
  await page.getByRole('button', { name: 'Open tall dialog', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Release notes', exact: true });
  await opened(panel);

  const problems = await outsideWindow(page, {
    'the panel': panel,
    'the title': panel.getByRole('heading', { name: 'Release notes', exact: true }),
    '"Save"': panel.getByRole('button', { name: 'Save', exact: true }),
    'the close button': panel.getByRole('button', { name: 'Close', exact: true }),
  });

  const scrolled = await panel.evaluate((element) => {
    const area = Array.from(element.querySelectorAll('*')).find(
      (node) =>
        ['auto', 'scroll'].includes(getComputedStyle(node).overflowY) &&
        node.scrollHeight > node.clientHeight,
    );
    if (area) area.scrollTop = area.scrollHeight;
    return area !== undefined;
  });
  if (scrolled) {
    const last = panel.getByText(/^Paragraph 40\b/);
    problems.push(...(await outsideWindow(page, { 'Paragraph 40, after scrolling,': last })));
  } else {
    problems.push('nothing inside the panel scrolls');
  }
  if (problems.length > 0) fail(problems.join('; '));
}
