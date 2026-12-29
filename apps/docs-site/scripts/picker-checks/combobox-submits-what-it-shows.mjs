/**
 * A form submits what its Combobox shows, whether the user leaves the box for the Save button or
 * submits with a shortcut while typing. Typed text that names an option picks it; other text goes.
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

  if (problems.length > 0) fail(problems.join('; '));
}
