/**
 * In a right-to-left page an opened menu is right-to-left as well, and it opens against the
 * right edge of its button, the side reading starts on.
 */
export const name = 'menu-follows';

/** Edges are compared with this much slack, in px, for sub-pixel layout. */
const SLACK = 1;

export async function run(page, { open, turn, opened, settle, fail }) {
  await open('/components/dropdown-menu');
  await turn(page);
  // A handle, not a locator: a role locator finds no button that an open menu hides.
  const button = await page.getByRole('button', { name: 'Actions ▾', exact: true }).elementHandle();
  await button.click();
  const menu = page.getByRole('menu');
  await opened(menu);

  const right = (element) => element.getBoundingClientRect().right;
  const edges = await settle(
    async () => ({ menu: await menu.evaluate(right), button: await button.evaluate(right) }),
    (result) => Math.abs(result.menu - result.button) <= SLACK,
  );
  const problems = [];
  const dir = await menu.getAttribute('dir');
  if (dir !== 'rtl') problems.push(`the opened menu has dir="${dir}", not "rtl"`);
  if (Math.abs(edges.menu - edges.button) > SLACK) {
    problems.push(
      `the menu's right edge is at x ${Math.round(edges.menu)}, and its button's at x ${Math.round(edges.button)}`,
    );
  }
  if (problems.length > 0) fail(problems.join('; '));
}
