/**
 * In a right-to-left page the Left arrow key moves along a Menubar in reading order: from the
 * first menu to the second.
 */
/* global document -- used by the function that runs in the page */
export const name = 'menubar-keys';

export async function run(page, { open, turn, settle, focused, fail }) {
  await open('/patterns/menubar');
  await turn(page);
  const triggers = page.getByRole('menubar').getByRole('menuitem');
  const [first, second] = await triggers.evaluateAll((elements) =>
    elements.map((element) => element.textContent.trim()),
  );

  // The second trigger is named, not "one further left": a key that went the other way would
  // wrap round to the last trigger, which is further left as well.
  await triggers.first().focus();
  await page.keyboard.press('ArrowLeft');
  const onSecond = await settle(
    () => triggers.nth(1).evaluate((element) => element === document.activeElement),
    Boolean,
  );
  if (!onSecond) {
    fail(`ArrowLeft from "${first}" put focus on ${await focused(page)}, not on "${second}"`);
  }
}
