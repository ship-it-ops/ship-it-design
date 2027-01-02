/**
 * In a right-to-left page the thumb of a Switch rests at the right of its track and moves to the
 * left when the switch is turned on, and it stays inside the track both times.
 */
export const name = 'switch-stays-in-its-track';

/** The track of a switch, which is the switch itself, and the thumb in it. */
function measure(control) {
  return control.evaluate((track) => {
    const box = (element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    return {
      on: track.getAttribute('aria-checked') === 'true',
      track: box(track),
      thumb: box(track.firstElementChild),
    };
  });
}

const centre = ({ left, right }) => (left + right) / 2;
/** The half of the track that the thumb's centre is in. */
const halfOf = ({ track, thumb }) => (centre(thumb) > centre(track) ? 'right' : 'left');
const inside = ({ track, thumb }) =>
  thumb.left >= track.left &&
  thumb.right <= track.right &&
  thumb.top >= track.top &&
  thumb.bottom <= track.bottom;
const span = ({ left, right, top, bottom }) =>
  `x ${left.toFixed(1)} to ${right.toFixed(1)}, y ${top.toFixed(1)} to ${bottom.toFixed(1)}`;

export async function run(page, { open, turn, settle, fail }) {
  await open('/components/switch');
  await turn(page);
  // The first example on the page: a switch that starts off.
  const control = page.locator('.docs-preview').first().getByRole('switch');
  const problems = [];

  /** Requires the switch to be `on` or not, with its thumb in the `half` of the track given. */
  const requireThumb = async (on, half) => {
    const measured = await settle(
      () => measure(control),
      (result) => result.on === on && halfOf(result) === half && inside(result),
    );
    const state = measured.on ? 'on' : 'off';
    if (measured.on !== on) {
      problems.push(`the switch is ${state}, not ${on ? 'on' : 'off'}`);
    } else if (halfOf(measured) !== half) {
      problems.push(`${state}, the thumb is in the ${halfOf(measured)} half of its track`);
    }
    if (!inside(measured)) {
      problems.push(
        `${state}, the thumb is at ${span(measured.thumb)}, outside its track at ${span(measured.track)}`,
      );
    }
  };

  await requireThumb(false, 'right');
  await control.click();
  await requireThumb(true, 'left');
  if (problems.length > 0) fail(problems.join('; '));
}
