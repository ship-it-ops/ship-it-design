/** A Combobox shows an arrow, so it reads as a field with a list. */
export const name = 'combobox-arrow';

export async function run(page, { open, fail }) {
  await open('/patterns/combobox');
  const input = page.getByRole('combobox', { name: 'Plan', exact: true });
  const widths = await input.evaluate((element) =>
    Array.from(element.parentElement.querySelectorAll('svg'), (svg) =>
      Math.round(svg.getBoundingClientRect().width),
    ),
  );
  if (!widths.some((width) => width >= 12)) {
    fail(
      widths.length === 0
        ? 'no svg beside the input'
        : `the widest svg beside the input is ${Math.max(...widths)}px, under 12px`,
    );
  }
}
