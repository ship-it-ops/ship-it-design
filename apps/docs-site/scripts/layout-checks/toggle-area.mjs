/**
 * A press just above or below a switch, checkbox or radio toggles it, and not the one stacked 8px
 * below it: with a mouse at comfortable density and with a finger at touch density.
 */
/* global document -- used by the function that runs in the page */
export const name = 'toggle-area';

/** The first and the second control of each stacked pair in the example. */
const PAIRS = [
  { role: 'switch', first: 'Deploy alerts', second: 'Weekly summary' },
  { role: 'checkbox', first: 'Run the tests first', second: 'Notify the owner' },
  { role: 'radio', first: 'Everyone on the team', second: 'Only admins' },
];

/** How far from the middle of the control each press is, in px, and how it is made. */
const MODES = [
  { density: 'comfortable', reach: 11, press: click },
  { density: 'touch', reach: 21, press: tap },
];

async function click(page, _session, { x, y }) {
  await page.mouse.click(x, y);
}

/** One touch the size of a point, so that Chrome does not move it to a control nearby. */
async function tap(_page, session, { x, y }) {
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y, radiusX: 0, radiusY: 0 }],
  });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

/** Scrolls the control to the middle of the window and returns its own middle. */
async function middleOf(control) {
  return control.evaluate((element) => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  });
}

export async function run(page, { open, fail, settle }) {
  const session = await page.context().newCDPSession(page);
  const problems = [];

  for (const { density, reach, press } of MODES) {
    await open('/components/switch', { width: 390, height: 844 });
    if (density === 'touch') {
      await page.evaluate(() => {
        document.documentElement.dataset.density = 'touch';
      });
      await session.send('Emulation.setTouchEmulationEnabled', {
        enabled: true,
        maxTouchPoints: 1,
      });
    }

    for (const { role, first, second } of PAIRS) {
      const controls = [first, second].map((label) =>
        page.getByRole(role, { name: label, exact: true }),
      );
      const read = () => Promise.all(controls.map((control) => control.isChecked()));

      for (const [where, offset] of [
        ['above', -reach],
        ['below', reach],
      ]) {
        // Choosing the second radio clears the first, so that a press can choose the first again.
        if (role === 'radio') await controls[1].press('Space');
        const before = await read();
        // Of two radios, choosing the first clears the second; the others are independent.
        const expected = role === 'radio' ? [true, false] : [!before[0], before[1]];
        const { x, y } = await middleOf(controls[0]);
        await press(page, session, { x, y: y + offset });
        const matches = (after) => after.every((checked, index) => checked === expected[index]);
        const after = await settle(read, matches);
        if (matches(after)) continue;
        const toggled = [first, second].filter((_, index) => after[index] !== before[index]);
        const what =
          toggled.length > 0 ? `toggled "${toggled.join('" and "')}"` : 'toggled nothing';
        problems.push(`${density}: a press ${reach}px ${where} the ${role} "${first}" ${what}`);
      }
    }
  }

  if (problems.length > 0) fail(problems.join('; '));
}
