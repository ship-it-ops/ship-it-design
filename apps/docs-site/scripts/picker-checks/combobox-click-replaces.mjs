/**
 * One click shows every option, typing replaces the shown label, and Escape brings it back. A click
 * on a label that is already selected, in full or in part, selects all of it, so typing still replaces
 * it. A range the user drags over a label that was not selected stays, and so does the caret in a
 * typed search.
 */
export const name = 'combobox-click-replaces';

const ALL = ['Alpha plan', 'Beta plan', 'Gamma plan', 'Delta plan', 'Unit plan'].join(', ');

export async function run(page, { open, centre, expectValue, fail, openListbox, rectOf }) {
  await open('/patterns/combobox');
  const input = page.getByRole('combobox', { name: 'Plan', exact: true });
  await centre(input);
  await input.click();
  const listbox = await openListbox(input);
  const options = async () => (await listbox.getByRole('option').allInnerTexts()).join(', ');
  await expectValue(options, ALL, 'the list after one click');
  await page.keyboard.type('uni');
  await expectValue(() => input.inputValue(), 'uni', 'the text after typing "uni"');
  await expectValue(options, 'Unit plan', 'the list after typing "uni"');
  await page.keyboard.press('Escape');
  await expectValue(() => input.inputValue(), 'Beta plan', 'the text after Escape');

  // Each of these starts from the closed list and the shown label, and ends with Escape.
  const expectTypingReplaces = async (how) => {
    await page.keyboard.type('uni');
    await expectValue(() => input.inputValue(), 'uni', `the text after ${how}, then typing "uni"`);
    await page.keyboard.press('Escape');
    await expectValue(() => input.inputValue(), 'Beta plan', `the text after ${how} and Escape`);
  };
  // Longer than a double-click, so that each press is a click of its own.
  const pause = () => page.waitForTimeout(700);

  await pause();
  await input.click();
  await pause();
  await input.click();
  await expectTypingReplaces('two clicks');

  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await pause();
  await input.click();
  await expectTypingReplaces('Tab and a click');

  await pause();
  await input.click();
  await page.keyboard.press('Escape');
  await pause();
  await input.click();
  await expectTypingReplaces('a click, Escape and a click');

  const range = () => input.evaluate((el) => [el.selectionStart, el.selectionEnd]);
  // Time for anything the component does after the click.
  const rangeAfterClick = async () => {
    await page.waitForTimeout(200);
    return range();
  };
  const { left, top, height } = await rectOf(input);
  const y = top + height / 2;

  await page.keyboard.press('Shift+Tab');
  await pause();
  await page.mouse.move(left + 20, y);
  await page.mouse.down();
  await page.mouse.move(left + 45, y, { steps: 5 });
  await page.mouse.up();
  const [start, end] = await rangeAfterClick();
  if (start === end || end - start === 'Beta plan'.length) {
    fail(`the range after dragging over part of the label is ${start} to ${end}`);
  }
  await pause();
  await page.mouse.click(left + 32, y);
  await page.waitForTimeout(200);
  await expectTypingReplaces('dragging over part of the label and a click inside that part');

  await input.fill('unit plan');
  await pause();
  await page.mouse.click(left + 30, y);
  const [caret, caretEnd] = await rangeAfterClick();
  if (caret !== caretEnd || caret === 0 || caret === 'unit plan'.length) {
    fail(`the range after a click inside a typed search is ${caret} to ${caretEnd}`);
  }
}
