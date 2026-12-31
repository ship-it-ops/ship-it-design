/**
 * On a phone, a record with `wrap` keeps its title readable, its buttons inside it, and a long
 * badge inside its row.
 */
export const name = 'record-wrap';

/** The least width of a title, in px. */
const MIN_TITLE = 100;
/** Rectangles are compared with this much slack, in px, for sub-pixel layout. */
const SLACK = 1;

const RECORDS = [
  { testId: 'record-wrap-row', title: 'payment-webhook-v2', buttons: ['Restart', 'View logs'] },
  { testId: 'record-wrap-card', title: 'ledger-core', buttons: ['Restart', 'View logs'] },
  { testId: 'record-wrap-badge', title: 'notify-dispatch', buttons: [] },
];
const LONG_LABEL = 'Waiting for approval from the payments, platform and identity teams';

function rectOf(locator) {
  return locator.evaluate((element) => {
    const { left, top, right, bottom, width } = element.getBoundingClientRect();
    return { left, top, right, bottom, width };
  });
}

const px = (value) => `${Math.round(value)}px`;

function show({ left, right, top, bottom }) {
  return `x ${px(left)} to ${px(right)}, y ${px(top)} to ${px(bottom)}`;
}

/** A sentence when `rect` is not inside its record. */
function outsideRecord(what, rect, record) {
  const inside =
    rect.left >= record.left - SLACK &&
    rect.right <= record.right + SLACK &&
    rect.top >= record.top - SLACK &&
    rect.bottom <= record.bottom + SLACK;
  return inside ? [] : [`${what} is at ${show(rect)}, outside its record at ${show(record)}`];
}

export async function run(page, { open, fail }) {
  await open('/patterns/record-row', { width: 390, height: 844 });
  const problems = [];

  for (const { testId, title, buttons } of RECORDS) {
    const record = page.getByTestId(testId);
    const recordRect = await rectOf(record);
    const titleRect = await rectOf(record.getByText(title, { exact: true }));
    if (titleRect.width < MIN_TITLE) {
      problems.push(`the title "${title}" is ${px(titleRect.width)} wide, not ${px(MIN_TITLE)}`);
    }
    for (const label of buttons) {
      const button = await rectOf(record.getByRole('button', { name: label, exact: true }));
      problems.push(...outsideRecord(`"${label}" beside "${title}"`, button, recordRect));
    }
  }

  // The label has an element of its own inside the badge only when the badge truncates, so both
  // the element that holds the text and the one around it have to lie inside the row.
  const row = page.getByTestId('record-wrap-badge');
  const rowRect = await rectOf(row);
  const label = row.getByText(LONG_LABEL, { exact: true });
  problems.push(...outsideRecord('the long label', await rectOf(label), rowRect));
  problems.push(
    ...outsideRecord('the long badge', await rectOf(label.locator('xpath=..')), rowRect),
  );

  if (problems.length > 0) fail(problems.join('; '));
}
