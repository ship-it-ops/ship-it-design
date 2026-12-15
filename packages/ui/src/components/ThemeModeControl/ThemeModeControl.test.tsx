import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { createThemeController, getThemeController } from '../../theme/controller';
import { DEFAULT_THEME_OPTIONS, SCRIPT_OPTIONS_GLOBAL, THEME_ATTRIBUTE } from '../../theme/rules';

import { ThemeModeControl } from './ThemeModeControl';

const KEY = DEFAULT_THEME_OPTIONS.storageKey;
const html = document.documentElement;
const setupMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  getThemeController()?.destroy();
  localStorage.clear();
  document.cookie = `${KEY}=; path=/; max-age=0`;
  html.removeAttribute(THEME_ATTRIBUTE);
  delete (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL];
  window.matchMedia = setupMatchMedia;
  vi.restoreAllMocks();
});

/** Starts the document's controller over a stored mode. */
function startWithStored(mode: 'light' | 'dark' | 'system') {
  localStorage.setItem(KEY, mode);
  const controller = createThemeController();
  controller.start();
  return controller;
}

function radio(name: string): HTMLElement {
  return screen.getByRole('radio', { name });
}

/** The messages of every call a console spy saw, each call's arguments joined. */
function messages(spy: { mock: { calls: unknown[][] } }): string[] {
  return spy.mock.calls.map((args) => args.map(String).join(' '));
}

describe('ThemeModeControl', () => {
  it('is a radio group named "Theme" with Light, Dark and System in that order', () => {
    render(<ThemeModeControl />);
    expect(screen.getByRole('radiogroup')).toHaveAccessibleName('Theme');
    expect(radio('Light')).toBeInTheDocument();
    expect(radio('Dark')).toBeInTheDocument();
    expect(radio('System')).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((item) => item.textContent)).toEqual([
      'Light',
      'Dark',
      'System',
    ]);
  });

  it('checks nothing with no controller, and a click on Light checks nothing and warns', async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<ThemeModeControl />);
    for (const name of ['Light', 'Dark', 'System']) {
      expect(radio(name)).toHaveAttribute('aria-checked', 'false');
    }

    await user.click(radio('Light'));

    // The value '' keeps the group controlled: with `undefined` the click would check Light.
    for (const name of ['Light', 'Dark', 'System']) {
      expect(radio(name)).toHaveAttribute('aria-checked', 'false');
    }
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('createThemeController(options).start()');
    expect(html).not.toHaveAttribute(THEME_ATTRIBUTE);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('does not call onModeChange when no controller stored the choice', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const onModeChange = vi.fn();
    render(<ThemeModeControl onModeChange={onModeChange} />);

    await user.click(radio('Light'));
    await user.click(radio('System'));

    expect(getThemeController()).toBeUndefined();
    expect(onModeChange).not.toHaveBeenCalled();
  });

  it('renders none checked on the server, although a started controller holds system', () => {
    startWithStored('system');
    expect(getThemeController()?.getMode()).toBe('system');

    const markup = renderToString(<ThemeModeControl />);

    expect(markup.match(/role="radio"/g)).toHaveLength(3);
    expect(markup.match(/aria-checked="false"/g)).toHaveLength(3);
    expect(markup).not.toContain('aria-checked="true"');
  });

  it("checks the started controller's stored mode once mounted", () => {
    startWithStored('system');
    render(<ThemeModeControl />);
    expect(radio('System')).toHaveAttribute('aria-checked', 'true');
    expect(radio('Light')).toHaveAttribute('aria-checked', 'false');
    expect(radio('Dark')).toHaveAttribute('aria-checked', 'false');
  });

  it('checks the mode of a controller created and started after mount, with no controlled/uncontrolled warning', () => {
    localStorage.setItem(KEY, 'system');
    // Radix reports a switch between controlled and uncontrolled through console.warn, and
    // React reports its own through console.error: watch both.
    const error = vi.spyOn(console, 'error');
    const warn = vi.spyOn(console, 'warn');
    render(<ThemeModeControl />);
    expect(radio('System')).toHaveAttribute('aria-checked', 'false');

    act(() => {
      createThemeController().start();
    });

    expect(radio('System')).toHaveAttribute('aria-checked', 'true');
    const switches = [...messages(error), ...messages(warn)].filter((message) =>
      /controlled/i.test(message),
    );
    expect(switches).toEqual([]);
  });

  it('stores and applies Light when chosen, checks it, then calls onModeChange', async () => {
    const user = userEvent.setup();
    startWithStored('dark');
    let seenWhenCalled: { stored: string | null; theme: string | null } | undefined;
    const onModeChange = vi.fn(() => {
      seenWhenCalled = {
        stored: localStorage.getItem(KEY),
        theme: html.getAttribute(THEME_ATTRIBUTE),
      };
    });
    render(<ThemeModeControl onModeChange={onModeChange} />);
    expect(html).toHaveAttribute(THEME_ATTRIBUTE, 'dark');
    expect(radio('Dark')).toHaveAttribute('aria-checked', 'true');

    await user.click(radio('Light'));

    expect(html).toHaveAttribute(THEME_ATTRIBUTE, 'light');
    expect(localStorage.getItem(KEY)).toBe('light');
    expect(radio('Light')).toHaveAttribute('aria-checked', 'true');
    expect(radio('Dark')).toHaveAttribute('aria-checked', 'false');
    expect(onModeChange).toHaveBeenCalledTimes(1);
    expect(onModeChange).toHaveBeenCalledWith('light');
    expect(seenWhenCalled).toEqual({ stored: 'light', theme: 'light' });
  });

  it('replaces only the option names given in labels', () => {
    render(<ThemeModeControl labels={{ light: 'Day' }} />);
    expect(screen.getAllByRole('radio')[0]).toHaveAccessibleName('Day');
    expect(radio('Dark')).toBeInTheDocument();
    expect(radio('System')).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Light' })).not.toBeInTheDocument();
  });

  it('takes the name given by aria-label', () => {
    render(<ThemeModeControl aria-label="Colour scheme" />);
    const group = screen.getByRole('radiogroup');
    expect(group).toHaveAccessibleName('Colour scheme');
    expect(group).toHaveAttribute('aria-label', 'Colour scheme');
  });

  it('takes the name given by aria-labelledby, and adds no aria-label of its own', () => {
    render(
      <>
        <span id="appearance-label">Appearance</span>
        <ThemeModeControl aria-labelledby="appearance-label" />
      </>,
    );
    const group = screen.getByRole('radiogroup');
    expect(group).toHaveAccessibleName('Appearance');
    expect(group).not.toHaveAttribute('aria-label');
  });

  it('passes other props through to the group', () => {
    render(<ThemeModeControl id="theme-mode" className="mt-4" disabled />);
    const group = screen.getByRole('radiogroup');
    expect(group).toHaveAttribute('id', 'theme-mode');
    expect(group).toHaveClass('mt-4');
    expect(radio('Light')).toBeDisabled();
  });

  it('has no a11y violations', async () => {
    startWithStored('dark');
    const { container } = render(<ThemeModeControl />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("forwards its ref to the group's div", () => {
    const ref = createRef<HTMLDivElement>();
    render(<ThemeModeControl ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current).toBe(screen.getByRole('radiogroup'));
  });
});
