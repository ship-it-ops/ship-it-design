/**
 * In a row 300px wide, a button with `wrap` and a long label stays in the row on several lines, and
 * one with a short label is as high as a button without `wrap`.
 */
/* global document, getComputedStyle -- used by the function that runs in the page */
export const name = 'button-wrap';

/** The width of the row the example puts the long buttons in, in px. */
const ROW = 300;
/** Rectangles are compared with this much slack, in px, for sub-pixel layout. */
const SLACK = 1;

/**
 * The short buttons with `wrap`, each with the button of the Sizes example that has the same size
 * and no `wrap`.
 */
const SHORT = [
  { label: 'Restart', plain: 'Medium' },
  { label: 'Logs', plain: 'Small' },
];

/** The rectangle of a button, and how many lines the text of its label takes. */
function measure(button) {
  return button.evaluate((element) => {
    const { left, right, top, bottom, height } = element.getBoundingClientRect();
    const label = [...element.childNodes].find((node) => node.nodeType === 3);
    const text = document.createRange();
    text.selectNodeContents(label);
    const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
    return {
      label: element.textContent.trim(),
      rect: { left, right, top, bottom, height },
      lineHeight,
      textHeight: text.getBoundingClientRect().height,
    };
  });
}

const px = (value) => `${Math.round(value * 10) / 10}px`;

export async function run(page, { open, fail }) {
  await open('/components/button');
  const problems = [];

  const row = page.getByTestId('button-wrap-long');
  const box = await row.evaluate((element) => {
    const { left, right, top, bottom, width } = element.getBoundingClientRect();
    return { left, right, top, bottom, width };
  });
  if (Math.abs(box.width - ROW) > SLACK) problems.push(`the row is ${px(box.width)} wide`);

  const long = await Promise.all((await row.getByRole('button').all()).map(measure));
  if (long.length !== 4) problems.push(`the row holds ${long.length} buttons, not 4`);
  for (const { label, rect, lineHeight, textHeight } of long) {
    const inside =
      rect.left >= box.left - SLACK &&
      rect.right <= box.right + SLACK &&
      rect.top >= box.top - SLACK &&
      rect.bottom <= box.bottom + SLACK;
    if (!inside) {
      problems.push(
        `"${label}" is at x ${px(rect.left)} to ${px(rect.right)}, outside its row at x ${px(box.left)} to ${px(box.right)}`,
      );
    }
    if (textHeight < 1.5 * lineHeight || rect.height < textHeight) {
      problems.push(
        `"${label}" is ${px(rect.height)} high around a text of ${px(textHeight)}, with a line height of ${px(lineHeight)}`,
      );
    }
  }

  const shortRow = page.getByTestId('button-wrap-short');
  for (const { label, plain } of SHORT) {
    const short = await measure(shortRow.getByRole('button', { name: label, exact: true }));
    const same = await measure(page.getByRole('button', { name: plain, exact: true }));
    if (Math.abs(short.rect.height - same.rect.height) > 0.1) {
      problems.push(
        `"${label}" is ${px(short.rect.height)} high, and "${plain}", without \`wrap\`, ${px(same.rect.height)}`,
      );
    }
  }

  if (problems.length > 0) fail(problems.join('; '));
}
