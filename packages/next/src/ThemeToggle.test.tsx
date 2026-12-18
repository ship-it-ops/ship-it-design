import {
  THEME_COOKIE_ATTRIBUTES,
  createThemeController,
  getThemeController,
} from '@ship-it-ui/ui/theme';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { THEME_COOKIE_NAME } from './theme-cookie';
import { ThemeToggle } from './ThemeToggle';

const OTHER_NAME = 'acme.theme:v1';

/** Records every string assigned to `document.cookie`, and still stores it. */
function recordCookieWrites(): string[] {
  const writes: string[] = [];
  const descriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;
  vi.spyOn(document, 'cookie', 'set').mockImplementation((value: string) => {
    writes.push(value);
    descriptor.set!.call(document, value);
  });
  return writes;
}

describe('ThemeToggle', () => {
  // Reset the theme attribute + cookie before each test. We deliberately do
  // not also reset in afterEach: testing-library's auto-cleanup unmounts the
  // component (and disconnects the MutationObserver in useTheme) only AFTER
  // the test file's afterEach runs, so mutating `data-theme` here would fire
  // the still-attached observer and trip an act() warning for the resulting
  // setState. beforeEach runs before render, when no observer exists yet.
  beforeEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.cookie = `${THEME_COOKIE_NAME}=; path=/; max-age=0`;
  });

  // A click makes the page's controller when there is none, and it outlives the test.
  // cleanup() runs first, so no toggle is still mounted when the controller goes.
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    getThemeController()?.destroy();
  });

  it('renders an accessible switch', () => {
    render(<ThemeToggle label="Theme" />);
    expect(screen.getByRole('switch', { name: 'Theme' })).toBeInTheDocument();
  });

  it('falls back to a default aria-label when no label is given', () => {
    render(<ThemeToggle />);
    expect(screen.getByRole('switch', { name: 'Toggle theme' })).toBeInTheDocument();
  });

  it('flips the theme attribute and persists the cookie on click', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ThemeToggle label="Theme" onThemeChange={onChange} />);
    await user.click(screen.getByRole('switch', { name: 'Theme' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.cookie).toContain(`${THEME_COOKIE_NAME}=light`);
    expect(onChange).toHaveBeenCalledWith('light');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<ThemeToggle label="Theme" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('on a page with no theme controller', () => {
    it('makes no controller until it is clicked', () => {
      render(<ThemeToggle label="Theme" />);
      expect(getThemeController()).toBeUndefined();
    });

    it('makes a controller for the theme cookie on a click, and sets the mode through it', async () => {
      const user = userEvent.setup();
      render(<ThemeToggle label="Theme" />);

      await user.click(screen.getByRole('switch', { name: 'Theme' }));

      const controller = getThemeController();
      expect(controller?.options).toEqual({
        storage: 'cookie',
        storageKey: THEME_COOKIE_NAME,
        defaultMode: 'dark',
      });
      expect(controller?.getMode()).toBe('light');
    });

    it('stores the choice with one cookie write, in the text earlier releases wrote', async () => {
      const writes = recordCookieWrites();
      const user = userEvent.setup();
      render(<ThemeToggle label="Theme" />);

      await user.click(screen.getByRole('switch', { name: 'Theme' }));

      expect(writes).toEqual([`${THEME_COOKIE_NAME}=light; ${THEME_COOKIE_ATTRIBUTES}`]);
      expect(writes).toEqual(['ship-it-theme=light; path=/; max-age=31536000; samesite=lax']);
    });

    it('writes dark on <html> when toggled back, as the pre-paint script does', async () => {
      const user = userEvent.setup();
      render(<ThemeToggle label="Theme" />);
      const toggle = screen.getByRole('switch', { name: 'Theme' });

      await user.click(toggle);
      await user.click(toggle);

      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
      expect(document.cookie).toContain(`${THEME_COOKIE_NAME}=dark`);
      expect(toggle).not.toBeChecked();
    });

    it('calls onThemeChange once the choice is stored', async () => {
      const user = userEvent.setup();
      const storedWhenCalled: string[] = [];
      render(
        <ThemeToggle label="Theme" onThemeChange={() => storedWhenCalled.push(document.cookie)} />,
      );

      await user.click(screen.getByRole('switch', { name: 'Theme' }));

      expect(storedWhenCalled).toEqual([`${THEME_COOKIE_NAME}=light`]);
    });
  });

  describe('with a running theme controller', () => {
    const setupMatchMedia = window.matchMedia;

    // cleanup() runs first, so no toggle still observes <html> while the attribute is removed.
    afterEach(() => {
      cleanup();
      getThemeController()?.destroy();
      localStorage.clear();
      document.cookie = `${THEME_COOKIE_NAME}=; path=/; max-age=0`;
      document.cookie = `${OTHER_NAME}=; path=/; max-age=0`;
      document.documentElement.removeAttribute('data-theme');
      delete (window as unknown as Record<string, unknown>).__shipItThemeScript;
      window.matchMedia = setupMatchMedia;
    });

    it('sets the mode through the controller, which stores it in the cookie', async () => {
      createThemeController({ storage: 'cookie' }).start();
      const user = userEvent.setup();
      render(<ThemeToggle label="Theme" />);
      expect(getThemeController()!.getMode()).toBe('dark');

      await user.click(screen.getByRole('switch', { name: 'Theme' }));

      expect(getThemeController()!.getMode()).toBe('light');
      expect(document.cookie).toContain('ship-it-theme=light');
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    });

    it('leaves the cookie to the controller: one write for a click, not two', async () => {
      createThemeController({ storage: 'cookie' }).start();
      const writes = recordCookieWrites();
      const user = userEvent.setup();
      render(<ThemeToggle label="Theme" />);

      await user.click(screen.getByRole('switch', { name: 'Theme' }));

      expect(writes).toEqual([`${THEME_COOKIE_NAME}=light; ${THEME_COOKIE_ATTRIBUTES}`]);
    });

    it("stores under the controller's own cookie name, and not under the default one", async () => {
      createThemeController({ storage: 'cookie', storageKey: OTHER_NAME }).start();
      const writes = recordCookieWrites();
      const user = userEvent.setup();
      render(<ThemeToggle label="Theme" />);

      await user.click(screen.getByRole('switch', { name: 'Theme' }));

      expect(writes).toEqual([`${OTHER_NAME}=light; ${THEME_COOKIE_ATTRIBUTES}`]);
      expect(document.cookie).not.toContain(`${THEME_COOKIE_NAME}=`);
    });

    it('writes no cookie when the controller keeps the mode in localStorage', async () => {
      createThemeController({ storage: 'local' }).start();
      const writes = recordCookieWrites();
      const user = userEvent.setup();
      render(<ThemeToggle label="Theme" />);

      await user.click(screen.getByRole('switch', { name: 'Theme' }));

      expect(writes).toEqual([]);
      expect(localStorage.getItem(THEME_COOKIE_NAME)).toBe('light');
      expect(getThemeController()!.getMode()).toBe('light');
    });

    it('shows the theme a system mode resolves to, and a click replaces system with a theme', async () => {
      // The system does not prefer dark, so system shows light.
      window.matchMedia = vi.fn(
        (query: string) => ({ matches: false, media: query }) as MediaQueryList,
      );
      const controller = createThemeController({ storage: 'cookie', defaultMode: 'system' });
      controller.start();
      const user = userEvent.setup();
      render(<ThemeToggle label="Theme" />);
      const toggle = screen.getByRole('switch', { name: 'Theme' });
      expect(controller.getMode()).toBe('system');
      expect(toggle).toBeChecked();

      await user.click(toggle);

      expect(controller.getMode()).toBe('dark');
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
      expect(toggle).not.toBeChecked();
    });
  });
});
