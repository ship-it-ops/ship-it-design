/** In a narrow card the title keeps to its line and its card, and the actions stay in the card. */
/* global document, getComputedStyle -- used by the functions that run in the page */
export const name = 'card-title';

/** Rectangles are compared with this much slack, in px, for sub-pixel layout. */
const SLACK = 1;

/**
 * Measures the card in the box `testId`: the text of its title, the buttons named in `buttons`, and
 * its header, the smallest element that holds the title and the first button.
 */
async function measure(page, testId, title, buttons) {
  const box = page.getByTestId(testId);
  const titleElement = await box.getByText(title, { exact: true }).elementHandle();
  const buttonElements = await Promise.all(
    buttons.map((label) => box.getByRole('button', { name: label, exact: true }).elementHandle()),
  );
  return box.evaluate(
    (element, [titleNode, buttonNodes]) => {
      const toRect = (measured) => {
        const { left, top, right, bottom, height } = measured.getBoundingClientRect();
        return { left, top, right, bottom, height };
      };
      const text = document.createRange();
      text.selectNodeContents(titleNode);
      let header = titleNode;
      while (buttonNodes.length > 0 && !header.contains(buttonNodes[0])) {
        header = header.parentElement;
      }
      return {
        card: toRect(element.firstElementChild),
        text: toRect(text),
        lineHeight: parseFloat(getComputedStyle(titleNode).lineHeight),
        header: toRect(header),
        buttons: buttonNodes.map(toRect),
      };
    },
    [titleElement, buttonElements],
  );
}

const px = (value) => `${Math.round(value)}px`;

/** A sentence when the title's text takes more than one line. */
function wrapped(title, { text, lineHeight }) {
  if (text.height < 1.5 * lineHeight) return [];
  return [`"${title}" is ${px(text.height)} tall with a line height of ${px(lineHeight)}`];
}

/** A sentence when `rect` is not inside the card. */
function outsideCard(what, rect, { card }) {
  const inside =
    rect.left >= card.left - SLACK &&
    rect.right <= card.right + SLACK &&
    rect.top >= card.top - SLACK &&
    rect.bottom <= card.bottom + SLACK;
  if (inside) return [];
  const show = ({ left, right, top, bottom }) =>
    `x ${px(left)} to ${px(right)}, y ${px(top)} to ${px(bottom)}`;
  return [`${what} is at ${show(rect)}, outside its card at ${show(card)}`];
}

export async function run(page, { open, fail }) {
  await open('/components/card', { width: 390, height: 844 });
  const problems = [];

  const short = await measure(page, 'card-with-action', 'Deploy pipeline', ['Configure']);
  problems.push(...wrapped('Deploy pipeline', short));

  const longWord = 'Continuousdeploymentconfigurationsynchronizationorchestrator';
  const long = await measure(page, 'card-200', longWord, []);
  problems.push(...outsideCard('the 60-letter title', long.text, long));

  const small = await measure(page, 'card-160', 'Deploys', ['Deploy settings']);
  // On one line, the header is as tall as the taller of the title's line and the button.
  const line = Math.max(small.lineHeight, small.buttons[0].height);
  problems.push(...wrapped('Deploys', small));
  if (small.header.height > line + SLACK) {
    problems.push(
      `the header of the 160px card is ${px(small.header.height)} tall, not ${px(line)}`,
    );
  }

  const actions = ['Mark as done', 'Send back', 'Assign owner'];
  const crowded = await measure(page, 'card-280', 'Release checklist', actions);
  problems.push(...wrapped('Release checklist', crowded));
  for (const [index, label] of actions.entries()) {
    problems.push(...outsideCard(`"${label}"`, crowded.buttons[index], crowded));
  }

  if (problems.length > 0) fail(problems.join('; '));
}
