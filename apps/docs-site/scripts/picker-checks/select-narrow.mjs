/** In a narrow Select, a long label is cut on one line instead of wrapping out of the trigger. */
/* global getComputedStyle -- used by the function that runs in the page */
export const name = 'select-narrow';

const LABEL = 'Infrastructure and platform operations';

export async function run(page, { open, fail, isInside, show }) {
  await open('/components/select');
  const trigger = page.getByRole('combobox', { name: 'Owner', exact: true });
  const measured = await trigger.evaluate((element, label) => {
    const holds = (node) => node.textContent.includes(label);
    if (!holds(element)) return null;
    let text = element;
    for (let child = text; child; child = Array.from(text.children).find(holds)) text = child;
    const toRect = (node) => {
      const { left, top, right, bottom, height } = node.getBoundingClientRect();
      return { left, top, right, bottom, height };
    };
    const style = getComputedStyle(text);
    let cut = false;
    for (let node = text; node && node !== element; node = node.parentElement) {
      if (node.scrollWidth > node.clientWidth && node.clientWidth > 0) cut = true;
    }
    return {
      trigger: toRect(element),
      text: toRect(text),
      // `normal` has no computed length; 1.2 is the usual ratio.
      lineHeight: parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2,
      cut,
    };
  }, LABEL);
  if (measured === null) fail(`the trigger does not hold ${JSON.stringify(LABEL)}`);

  const problems = [];
  if (!isInside(measured.text, measured.trigger)) {
    problems.push(`the label, ${show(measured.text)}, is not inside ${show(measured.trigger)}`);
  }
  if (measured.text.height > 1.5 * measured.lineHeight) {
    const [height, line] = [measured.text.height, measured.lineHeight].map(Math.round);
    problems.push(`the label is ${height}px tall with a line height of ${line}px`);
  }
  if (!measured.cut) problems.push('the label is not cut: nothing holding it overflows sideways');
  if (problems.length > 0) fail(problems.join('; '));
}
