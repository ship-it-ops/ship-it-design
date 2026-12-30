/**
 * A horizontal Tabs with `overflow="scroll"` scrolls in its own strip, not in the pane around it,
 * and keeps the selected tab in view without pulling the strip back while the pointer moves.
 */
export const name = 'tabs-scroll';

/** Rectangles are compared with this much slack, in px, for sub-pixel layout. */
const SLACK = 1;
const PHONE = { width: 390, height: 844 };
const ROTATED = { width: 844, height: 390 };

const locate = (page) => page.getByRole('tablist', { name: 'Project', exact: true });

/** The strip around the list, the selected tab in it and the preview pane around the example. */
async function measure(page) {
  return locate(page).evaluate((list) => {
    const strip = list.parentElement;
    const pane = list.closest('.docs-preview');
    const tab = list.querySelector('[role="tab"][aria-selected="true"]');
    const box = strip.getBoundingClientRect();
    const rect = tab.getBoundingClientRect();
    return {
      selected: tab.textContent.trim(),
      strip: { left: box.left, right: box.right },
      tab: { left: rect.left, right: rect.right },
      scrollLeft: strip.scrollLeft,
      width: { scroll: strip.scrollWidth, client: strip.clientWidth },
      height: { scroll: strip.scrollHeight, client: strip.clientHeight },
      pane: { scroll: pane.scrollWidth, client: pane.clientWidth },
    };
  });
}

const inView = ({ strip, tab }) =>
  tab.left >= strip.left - SLACK && tab.right <= strip.right + SLACK;
const span = ({ left, right }) => `x ${Math.round(left)} to ${Math.round(right)}`;

export async function run(page, { open, fail, settle }) {
  const problems = [];

  /** Requires the tab `label` to be the selected one and to lie inside the strip. */
  const requireInView = async (when, label) => {
    const measured = await settle(
      () => measure(page),
      (result) => result.selected === label && inView(result),
    );
    if (measured.selected !== label) {
      problems.push(`${when}, "${measured.selected}" is selected, not "${label}"`);
    } else if (!inView(measured)) {
      problems.push(
        `${when}, "${label}" is at ${span(measured.tab)}, outside the strip at ${span(measured.strip)}`,
      );
    }
  };

  await open('/patterns/tabs', PHONE);
  const start = await measure(page);
  if (start.pane.scroll > start.pane.client) {
    problems.push(
      `the preview pane scrolls sideways: ${start.pane.scroll}px of content in ${start.pane.client}px`,
    );
  }
  if (start.width.scroll <= start.width.client) {
    problems.push(`the strip has nothing to scroll: its tabs fit in ${start.width.client}px`);
  }
  if (start.height.scroll > start.height.client) {
    problems.push(
      `the strip scrolls up and down: ${start.height.scroll}px of content in ${start.height.client}px`,
    );
  }
  await requireInView('on load', 'Audit log');

  // In a Tabs shorter than its content, the panel overflows and the strip keeps its height.
  const squashed = await locate(page).evaluate((list) => {
    const strip = list.parentElement;
    const root = strip.parentElement;
    root.style.height = '40px';
    const heights = { strip: strip.clientHeight, list: list.offsetHeight };
    root.style.height = '';
    return heights;
  });
  // Beside something else in a row, the strip still gives way and scrolls.
  const inRow = await locate(page).evaluate((list) => {
    const strip = list.parentElement;
    const root = strip.parentElement;
    root.style.flexDirection = 'row';
    const widths = { scroll: strip.scrollWidth, client: strip.clientWidth };
    root.style.flexDirection = '';
    return widths;
  });
  if (inRow.scroll <= inRow.client) {
    problems.push(`in a row the strip is as wide as all its tabs, ${inRow.client}px`);
  }
  if (squashed.strip < squashed.list) {
    problems.push(
      `in a Tabs 40px high the strip is ${squashed.strip}px high around a list of ${squashed.list}px`,
    );
  }

  const tabs = locate(page).getByRole('tab');
  await tabs.filter({ hasText: 'Audit log' }).focus();
  await page.keyboard.press('End');
  await requireInView('after End', 'Advanced');
  await page.keyboard.press('Home');
  await requireInView('after Home', 'Overview');

  // Back to a tab that is out of view at the start of the strip, then the pointer over the first.
  await page.keyboard.press('End');
  await requireInView('after End again', 'Advanced');
  await locate(page).evaluate((list) => {
    list.parentElement.scrollLeft = 0;
  });
  const first = await tabs.first().boundingBox();
  const y = first.y + first.height / 2;
  await page.mouse.move(first.x + 5, y);
  await page.mouse.move(first.x + first.width - 5, y, { steps: 5 });
  // What a tooltip trigger wrapped around the tab writes while the pointer is over it.
  await tabs.first().evaluate((tab) => tab.setAttribute('data-state', 'delayed-open'));
  await page.waitForTimeout(300);
  const { scrollLeft } = await measure(page);
  if (scrollLeft !== 0) {
    problems.push(`with the pointer over a tab, the strip went from 0 back to ${scrollLeft}px`);
  }

  await open('/patterns/tabs', ROTATED);
  await requireInView('in the wide window', 'Audit log');
  await page.setViewportSize(PHONE);
  await requireInView('after the window went from 844 to 390 wide', 'Audit log');

  if (problems.length > 0) fail(problems.join('; '));
}
