/**
 * A form submits what its Combobox shows, whether the user leaves the box for the Save button or
 * submits with a shortcut while typing. Typed text that names an option picks it; other text goes.
 * So it does with two Comboboxes in one form, and when the app submits from `onValueChange`. On a
 * touch screen a swipe outside the box keeps the typed text, and a tap outside settles it.
 * Every case is run before the check reports, so one line names all that failed.
 */
export const name = 'combobox-submits-what-it-shows';

export async function run(page, { open, centre, settle, fail }) {
  const problems = [];
  const form = page.getByRole('form', { name: 'Owner', exact: true });
  const input = form.getByRole('combobox', { name: 'Team', exact: true });
  const save = () => form.getByRole('button', { name: 'Save', exact: true }).click();
  const shortcut = () => page.keyboard.press('Control+s');

  const start = async () => {
    await open('/patterns/combobox');
    await centre(input);
    await input.click();
  };
  const expectState = async (what, read, expected) => {
    const actual = await settle(read, (state) => state === expected);
    if (actual !== expected) problems.push(`${what}: ${actual}, not ${expected}`);
  };
  const boxAndSubmitted = async () =>
    `box ${JSON.stringify(await input.inputValue())}, ${await form.getByText(/^Submitted: /).innerText()}`;

  await start();
  await page.keyboard.type('ga');
  await save();
  await expectState('part of a label, then Save', boxAndSubmitted, 'box "", Submitted: ""');

  await start();
  await page.keyboard.type('gamma team');
  await save();
  const gamma = 'box "Gamma team", Submitted: "gamma"';
  await expectState('a full label, then Save', boxAndSubmitted, gamma);

  await start();
  await page.keyboard.type('gamma team');
  await shortcut();
  await expectState('a full label, then the shortcut', boxAndSubmitted, gamma);

  await start();
  await page.keyboard.type('ga');
  await shortcut();
  await expectState('part of a label, then the shortcut', boxAndSubmitted, 'box "", Submitted: ""');

  await start();
  await page.getByRole('option', { name: 'Beta team', exact: true }).click();
  await input.click();
  await page.keyboard.type('ga');
  await save();
  const beta = 'box "Beta team", Submitted: "beta"';
  await expectState('a selection, part of another label, then Save', boxAndSubmitted, beta);

  // Without the example's own submit handler the browser submits the form itself, to this page.
  await start();
  await page.keyboard.type('gamma team');
  await form.evaluate((element) =>
    element.addEventListener('submit', (event) => event.stopPropagation()),
  );
  await shortcut();
  const query = async () => new URL(page.url()).search;
  await expectState('a submission by the browser itself', query, '?team=gamma');

  const order = page.getByRole('form', { name: 'Order', exact: true });
  const orderPlan = order.getByRole('combobox', { name: 'Order plan', exact: true });
  const orderRegion = order.getByRole('combobox', { name: 'Order region', exact: true });
  await open('/patterns/combobox');
  await centre(orderPlan);
  await order.getByRole('button', { name: 'Save', exact: true }).click();
  await expectState(
    'two Comboboxes that both show unpicked text, then Save',
    async () =>
      `boxes "${await orderPlan.inputValue()}" and "${await orderRegion.inputValue()}", ` +
      (await order.getByText(/^Submitted: /).innerText()),
    'boxes "Pro" and "Europe", Submitted: plan "pro", region "eu"',
  );

  const ticket = page.getByRole('form', { name: 'Ticket', exact: true });
  const priority = ticket.getByRole('combobox', { name: 'Priority', exact: true });
  const saveOnPick = async (what, act, expected) => {
    await open('/patterns/combobox');
    await centre(priority);
    // The click also selects the shown label, so typing replaces it.
    await priority.click();
    await act();
    const read = async () =>
      `box "${await priority.inputValue()}", ${await ticket.getByText(/^Saved: /).innerText()}`;
    await expectState(`saved on change, ${what}`, read, expected);
  };
  const high = 'box "High", Saved: ["high"]';
  const option = page.getByRole('option', { name: 'High', exact: true });
  await saveOnPick('a click', () => option.click(), high);
  const typeAnd = (key) => async () => {
    await page.keyboard.type('high');
    await page.keyboard.press(key);
  };
  await saveOnPick('a full label and Enter', typeAnd('Enter'), high);
  await saveOnPick('a full label and Tab', typeAnd('Tab'), high);
  const empty = () => page.keyboard.press('Backspace');
  await saveOnPick('emptying the box', empty, 'box "", Saved: [""]');

  const touch = await page.context().newCDPSession(page);
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  // A finger that goes down beside the box, moves up by `distance` pixels and lifts.
  const drag = async (distance) => {
    const box = await input.boundingBox();
    const x = Math.round(box.x + box.width + 60);
    const y = Math.round(box.y + box.height / 2);
    const send = (type, touchPoints) =>
      touch.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', [{ x, y }]);
    for (let moved = 20; moved <= distance; moved += 20) {
      await send('touchMove', [{ x, y: y - moved }]);
    }
    await send('touchEnd', []);
  };
  const boxAndFocus = async () => {
    const focused = await input.evaluate((element) => element.matches(':focus'));
    return `box ${JSON.stringify(await input.inputValue())}, ${focused ? 'focused' : 'left'}`;
  };
  const scrollTop = () => page.getByRole('main').evaluate((element) => element.scrollTop);

  await start();
  await page.keyboard.type('gamma team');
  const before = await scrollTop();
  await drag(200);
  const scrolled = await settle(scrollTop, (top) => top !== before);
  if (scrolled === before) problems.push('the swipe did not scroll the page');
  await expectState('a swipe outside while typing', boxAndFocus, 'box "gamma team", focused');
  await drag(0);
  await expectState('a tap outside after it', boxAndFocus, 'box "Gamma team", left');

  if (problems.length > 0) fail(problems.join('; '));
}
