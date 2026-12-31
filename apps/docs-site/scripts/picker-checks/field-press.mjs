/** At touch density a text field's box is 44px tall, and a press anywhere in it focuses it. */
/* global document -- used by the functions that run in the page */
export const name = 'field-press';

const MIN_HEIGHT = 44;
/** How far inside the box's edge each press lands: in its padding, not on the input. */
const INSET = 3;
const EDGES = {
  top: (box) => [box.left + box.width / 2, box.top + INSET],
  bottom: (box) => [box.left + box.width / 2, box.bottom - INSET],
  start: (box) => [box.left + INSET, box.top + box.height / 2],
};

const blur = (page) => page.evaluate(() => document.activeElement?.blur());
const hasFocus = (input) => input.evaluate((element) => element === document.activeElement);

/** The edges of the input's box where a press does not do what it should. */
async function missedEdges(page, input, box, disabled) {
  const missed = [];
  for (const [edge, point] of Object.entries(EDGES)) {
    if (disabled) {
      // The docs' tab panel around a preview takes focus from any press inside it that nothing
      // else handles, so it holds focus beforehand: what is left to change it is the field.
      await input.evaluate((element) =>
        element.closest('[role=tabpanel]').focus({ preventScroll: true }),
      );
    } else {
      await blur(page);
    }
    const before = await page.evaluateHandle(() => document.activeElement);
    await page.mouse.click(...point(box));
    const right = disabled
      ? await before.evaluate((element) => element === document.activeElement)
      : await hasFocus(input);
    if (!right) missed.push(edge);
  }
  await blur(page);
  return missed;
}

async function checkField(page, input, { centre, rectOf }) {
  await centre(input);
  const { label, disabled } = await input.evaluate((element) => ({
    label: element.value || element.placeholder || element.type,
    disabled: element.disabled,
  }));
  const box = await rectOf(input.locator('xpath=..'));
  const problems = [];
  if (!disabled && box.height < MIN_HEIGHT) problems.push(`is ${box.height}px tall`);
  const missed = await missedEdges(page, input, box, disabled);
  if (missed.length > 0) {
    problems.push(
      `${disabled ? 'moves focus' : 'takes no focus'} on a press at its ${missed.join(', ')}`,
    );
  }
  return problems.map((problem) => `"${label}" ${problem}`);
}

async function openAtTouchDensity(page, open, path) {
  await open(path);
  await page.evaluate(() => {
    document.documentElement.dataset.density = 'touch';
  });
}

export async function run(page, helpers) {
  const { open, fail, settle } = helpers;
  const previews = page.locator('.docs-preview');
  const problems = [];

  await openAtTouchDensity(page, open, '/components/input');
  // An input with no `type` attribute is a text input.
  const texts = previews.locator('input[type=text], input:not([type])');
  const disabledCount = await previews.locator('input:disabled').count();
  if (disabledCount === 0) throw new Error('the Input page shows no disabled input');
  for (const input of await texts.all()) problems.push(...(await checkField(page, input, helpers)));

  await openAtTouchDensity(page, open, '/components/search-input');
  const search = previews.locator('input:enabled').first();
  problems.push(...(await checkField(page, search, helpers)));

  await openAtTouchDensity(page, open, '/components/password-input');
  const password = previews.locator('input:enabled').first();
  problems.push(...(await checkField(page, password, helpers)));
  await blur(page);
  const toggle = previews.getByRole('button', { name: 'Show password', exact: true });
  await toggle.click();
  const pressed = await settle(
    () => toggle.getAttribute('aria-pressed'),
    (value) => value === 'true',
  );
  if (pressed !== 'true') problems.push(`the reveal toggle's aria-pressed is ${pressed}`);
  if (await hasFocus(password)) problems.push('the reveal toggle moved focus to the input');

  if (problems.length > 0) fail(problems.join('; '));
}
