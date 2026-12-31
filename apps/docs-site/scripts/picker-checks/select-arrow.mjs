/** A Select's arrow is an icon large enough to see, not a text character. */
export const name = 'select-arrow';

export async function run(page, { open, fail }) {
  await open('/components/select');
  const trigger = page.locator('.docs-preview').getByRole('combobox').first();
  const { widths, text } = await trigger.evaluate((element) => ({
    widths: Array.from(element.querySelectorAll('svg'), (svg) =>
      Math.round(svg.getBoundingClientRect().width),
    ),
    text: element.textContent,
  }));
  const problems = [];
  if (widths.length === 0) problems.push('no svg in the trigger');
  else if (!widths.some((width) => width >= 12)) {
    problems.push(`the widest svg in the trigger is ${Math.max(...widths)}px, under 12px`);
  }
  if (text.includes('▾')) problems.push(`the trigger's text is ${JSON.stringify(text)}`);
  if (problems.length > 0) fail(problems.join('; '));
}
