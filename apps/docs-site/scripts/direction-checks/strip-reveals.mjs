/**
 * In a right-to-left page a strip of tabs that scrolls sideways starts at its right end, and it
 * still brings the selected tab into view: the strip scrolls towards the left, which is a negative
 * `scrollLeft`.
 */
export const name = 'strip-reveals';

/** Rectangles are compared with this much slack, in px, for sub-pixel layout. */
const SLACK = 1;
const PHONE = { width: 390, height: 844 };

const inView = ({ strip, tab }) =>
  tab.left >= strip.left - SLACK && tab.right <= strip.right + SLACK;
const span = ({ left, right }) => `x ${Math.round(left)} to ${Math.round(right)}`;

export async function run(page, { open, turn, settle, fail }) {
  await open('/patterns/tabs', PHONE);
  await turn(page);
  // The example whose tab list scrolls: its selected tab, "Audit log", is the seventh of eight.
  const list = page.getByRole('tablist', { name: 'Project', exact: true });
  const measured = await settle(
    () =>
      list.evaluate((element) => {
        const strip = element.parentElement;
        const tab = element.querySelector('[role="tab"][aria-selected="true"]');
        const box = strip.getBoundingClientRect();
        const rect = tab.getBoundingClientRect();
        return {
          selected: tab.textContent.trim(),
          strip: { left: box.left, right: box.right },
          tab: { left: rect.left, right: rect.right },
          scrollLeft: strip.scrollLeft,
        };
      }),
    (result) => inView(result) && result.scrollLeft < 0,
  );

  const problems = [];
  if (!inView(measured)) {
    problems.push(
      `"${measured.selected}" is at ${span(measured.tab)}, outside the strip at ${span(measured.strip)}`,
    );
  }
  if (!(measured.scrollLeft < 0)) {
    problems.push(`the strip's scrollLeft is ${Math.round(measured.scrollLeft)}, not below 0`);
  }
  if (problems.length > 0) fail(problems.join('; '));
}
