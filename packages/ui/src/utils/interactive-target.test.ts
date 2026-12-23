import { afterEach, describe, expect, it } from 'vitest';

import { clickStartedOnInteractive } from './interactive-target';

/**
 * Builds `<div><span>plain</span><button>own</button>{markup}</div>` in the
 * document, inside `wrapper` when one is given, and returns its parts.
 */
function setup(markup = '', wrapper?: Element) {
  const container = document.createElement('div');
  container.innerHTML = `<span data-plain>plain</span><button data-own type="button"></button>${markup}`;
  if (wrapper) {
    wrapper.appendChild(container);
    document.body.appendChild(wrapper);
  } else {
    document.body.appendChild(container);
  }
  const plain = container.querySelector('[data-plain]')!;
  const own = container.querySelector('[data-own]')!;
  return { container, plain, own };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('clickStartedOnInteractive', () => {
  it('gives false for a plain descendant', () => {
    const { container, plain, own } = setup();
    expect(clickStartedOnInteractive({ target: plain }, container, own)).toBe(false);
  });

  it('gives false for a click on the container itself', () => {
    const { container, own } = setup();
    expect(clickStartedOnInteractive({ target: container }, container, own)).toBe(false);
  });

  it.each([
    ['a link', '<a data-target href="#x">target</a>'],
    ['an anchor without href', '<a data-target>target</a>'],
    ['a button', '<button data-target type="button">target</button>'],
    ['an input', '<input data-target aria-label="target" />'],
    ['a select', '<select data-target aria-label="target"><option>one</option></select>'],
    ['a textarea', '<textarea data-target aria-label="target"></textarea>'],
    ['a label', '<label data-target>target</label>'],
    ['a summary', '<details><summary data-target>target</summary></details>'],
    ['role="button"', '<div data-target role="button">target</div>'],
    ['role="link"', '<div data-target role="link">target</div>'],
    ['role="menuitem"', '<div data-target role="menuitem">target</div>'],
    ['role="option"', '<div data-target role="option">target</div>'],
    ['role="checkbox"', '<div data-target role="checkbox">target</div>'],
    ['role="radio"', '<div data-target role="radio">target</div>'],
    ['role="switch"', '<div data-target role="switch">target</div>'],
    ['role="tab"', '<div data-target role="tab">target</div>'],
    ['role="slider"', '<div data-target role="slider">target</div>'],
    ['role="spinbutton"', '<div data-target role="spinbutton">target</div>'],
    ['role="combobox"', '<div data-target role="combobox">target</div>'],
    ['role="treeitem"', '<div data-target role="treeitem">target</div>'],
    ['role="menuitemcheckbox"', '<div data-target role="menuitemcheckbox">target</div>'],
    ['role="menuitemradio"', '<div data-target role="menuitemradio">target</div>'],
    ['contenteditable', '<div data-target contenteditable="true">target</div>'],
    ['data-interactive', '<span data-target data-interactive>target</span>'],
  ])('gives true for %s', (_, markup) => {
    const { container, own } = setup(`<div>${markup}</div>`);
    const target = container.querySelector('[data-target]')!;
    expect(clickStartedOnInteractive({ target }, container, own)).toBe(true);
  });

  it('gives true for an element inside an interactive descendant', () => {
    const { container, own } = setup('<button type="button"><span data-inner>Edit</span></button>');
    const target = container.querySelector('[data-inner]')!;
    expect(clickStartedOnInteractive({ target }, container, own)).toBe(true);
  });

  it('gives true for an element inside a [data-interactive] element in the container', () => {
    const { container, own } = setup('<span data-interactive><span data-inner></span></span>');
    const target = container.querySelector('[data-inner]')!;
    expect(clickStartedOnInteractive({ target }, container, own)).toBe(true);
  });

  it('gives false for an element marked data-interactive="false", and for one inside it', () => {
    const { container, own } = setup(
      '<span data-marked data-interactive="false"><span data-inner></span></span>',
    );
    const marked = container.querySelector('[data-marked]')!;
    const inner = container.querySelector('[data-inner]')!;
    expect(clickStartedOnInteractive({ target: marked }, container, own)).toBe(false);
    expect(clickStartedOnInteractive({ target: inner }, container, own)).toBe(false);
  });

  it('gives false for `own` itself', () => {
    const { container, own } = setup();
    expect(clickStartedOnInteractive({ target: own }, container, own)).toBe(false);
  });

  it('gives true without `own` for the same button', () => {
    const { container, own } = setup();
    expect(clickStartedOnInteractive({ target: own }, container)).toBe(true);
  });

  it('gives true for a target outside the container', () => {
    const { container, own } = setup();
    const outside = document.createElement('div');
    document.body.appendChild(outside);
    expect(clickStartedOnInteractive({ target: outside }, container, own)).toBe(true);
  });

  it('gives false for a target that is not an element', () => {
    const { container, plain, own } = setup();
    expect(clickStartedOnInteractive({ target: plain.firstChild }, container, own)).toBe(false);
    expect(clickStartedOnInteractive({ target: null }, container, own)).toBe(false);
  });

  describe.each([
    ['a <label>', () => document.createElement('label')],
    [
      'an element with role="button"',
      () => {
        const el = document.createElement('div');
        el.setAttribute('role', 'button');
        return el;
      },
    ],
    [
      'an element with data-interactive',
      () => {
        const el = document.createElement('div');
        el.setAttribute('data-interactive', '');
        return el;
      },
    ],
  ])('with the container inside %s', (_, makeWrapper) => {
    it('gives false for a plain descendant', () => {
      const { container, plain, own } = setup('', makeWrapper());
      expect(clickStartedOnInteractive({ target: plain }, container, own)).toBe(false);
    });

    it('gives false for `own`', () => {
      const { container, own } = setup('', makeWrapper());
      expect(clickStartedOnInteractive({ target: own }, container, own)).toBe(false);
    });

    it('still gives true for an interactive descendant', () => {
      const { container, own } = setup('<a href="#x" data-link>link</a>', makeWrapper());
      const target = container.querySelector('[data-link]')!;
      expect(clickStartedOnInteractive({ target }, container, own)).toBe(true);
    });
  });
});
