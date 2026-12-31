/**
 * A wizard step that focuses a field, or scrolls to something, as it mounts opens with that in
 * view: the reset that opens a step at its top does not undo it.
 */
export const name = 'wizard-step-position';

export async function run(page, { open, opened, outsideWindow, focused, fail }) {
  await open('/patterns/wizard-dialog', { width: 800, height: 600 });
  await page.getByRole('button', { name: 'Remove a service', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Remove a service', exact: true });
  await opened(panel);
  const next = panel.getByRole('button', { name: 'Next', exact: true });

  await next.click();
  const field = panel.getByRole('textbox', { name: 'Service name', exact: true });
  await field.waitFor();
  const problems = await outsideWindow(page, { 'the field with autoFocus': field });
  if (!(await field.evaluate((element) => element.matches(':focus')))) {
    problems.push(`focus is on ${await focused(page)}, not on the field with autoFocus`);
  }
  // Inside the window is not enough: the scroller must not hide it under the footer.
  problems.push(...(await hidden(field, 'the field with autoFocus')));

  await next.click();
  const error = panel.getByText('The backup could not be removed.');
  await error.waitFor();
  problems.push(
    ...(await outsideWindow(page, { 'the error the step scrolls to': error })),
    ...(await hidden(error, 'the error the step scrolls to')),
  );
  if (problems.length > 0) fail(problems.join('; '));
}

/** A sentence when `locator` is cut off by an element that scrolls or clips. */
async function hidden(locator, what) {
  const ratio = await locator.evaluate(
    (element) =>
      new Promise((resolve) => {
        new IntersectionObserver(([entry], observer) => {
          observer.disconnect();
          resolve(entry.intersectionRatio);
        }).observe(element);
      }),
  );
  return ratio > 0.99 ? [] : [`${what} is ${Math.round(ratio * 100)}% in view`];
}
