/**
 * In a right-to-left page the boxes of a one-time code still run left to right, as its digits do,
 * and the group stands at the right, the side reading starts on.
 *
 * The control: without the `dir` attribute of the row, the boxes run from the right.
 */
export const name = 'otp-reads-left-to-right';

export async function run(page, { open, turn, fail }) {
  await open('/components/otp');
  await turn(page);
  const firstBox = page.getByRole('textbox', { name: 'Code 1 of 6', exact: true });
  const measured = await firstBox.evaluate((first) => {
    const row = first.parentElement;
    const lefts = () =>
      Array.from(row.querySelectorAll('input'), (box) => box.getBoundingClientRect().left);
    const asDrawn = lefts();
    // In the docs pane the row is only as wide as its boxes: widened, it shows which side of it
    // they stand at.
    row.style.width = '100%';
    const { left, right } = row.getBoundingClientRect();
    const widened = { first: first.getBoundingClientRect().left, row: { left, right } };
    // The control.
    row.removeAttribute('dir');
    return { asDrawn, widened, withoutDir: lefts() };
  });

  const problems = [];
  const round = (values) => values.map(Math.round).join(', ');
  const [first, ...others] = measured.asDrawn;
  if (!others.every((left) => left > first)) {
    problems.push(
      `the first box is not the leftmost: the boxes are at x ${round(measured.asDrawn)}`,
    );
  }
  const { row } = measured.widened;
  if (!(measured.widened.first > (row.left + row.right) / 2)) {
    problems.push(
      `in a row widened to x ${Math.round(row.left)} to ${Math.round(row.right)}, the first box is at x ${Math.round(measured.widened.first)}, not right of the row's middle`,
    );
  }
  const [firstWithout, ...othersWithout] = measured.withoutDir;
  if (!othersWithout.every((left) => left < firstWithout)) {
    problems.push(
      `without the row's dir attribute the first box is not the rightmost: the boxes are at x ${round(measured.withoutDir)}`,
    );
  }
  if (problems.length > 0) fail(problems.join('; '));
}
