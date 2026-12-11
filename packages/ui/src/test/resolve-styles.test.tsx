import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { resolvedSizes, resolvedVariant } from './resolve-styles';

/**
 * The density rules a later change adds to the stylesheet, in the same shape:
 * a comfortable default on `:root`, a touch override, and an `auto` override
 * inside `@media`, which the helper must ignore.
 */
const probeCss = `
:root, [data-density='comfortable'], [data-density='auto'] {
  --probe-h: var(--density-comfortable-probe-h, 32px);
  --probe-text: var(--density-comfortable-probe-text, var(--font-size-body));
  --probe-travel: var(--density-comfortable-probe-travel, 12px);
}
:root[data-density='touch'], [data-density='touch'] {
  --probe-h: var(--density-touch-probe-h, var(--touch-min));
  --probe-text: var(--density-touch-probe-text, var(--font-size-m-body));
  --probe-travel: var(--density-touch-probe-travel, 18px);
}
@media (pointer: coarse) {
  :root[data-density='auto'], [data-density='auto'] {
    --probe-h: 99px;
  }
}
`;

describe('resolvedSizes', () => {
  it('reads a height from a variable on :root', async () => {
    render(<div data-testid="probe" className="h-[var(--probe-h)]" />);
    expect(await resolvedSizes(screen.getByTestId('probe'), probeCss)).toMatchObject({
      height: '32px',
    });
  });

  it('lays the touch rule over :root inside a touch element', async () => {
    render(
      <div data-density="touch">
        <div data-testid="probe" className="h-[var(--probe-h)]" />
      </div>,
    );
    expect(await resolvedSizes(screen.getByTestId('probe'), probeCss)).toMatchObject({
      height: '44px',
    });
  });

  it('uses the nearest density: comfortable inside touch is comfortable', async () => {
    render(
      <div data-density="touch">
        <div data-density="comfortable">
          <div data-testid="probe" className="h-[var(--probe-h)]" />
        </div>
      </div>,
    );
    expect(await resolvedSizes(screen.getByTestId('probe'), probeCss)).toMatchObject({
      height: '32px',
    });
  });

  it('ignores a rule inside @media', async () => {
    render(
      <div data-density="auto">
        <div data-testid="probe" className="h-[var(--probe-h)]" />
      </div>,
    );
    expect(await resolvedSizes(screen.getByTestId('probe'), probeCss)).toMatchObject({
      height: '32px',
    });
  });

  it('reads a font size from a bracket class that carries a length hint, colon and all', async () => {
    render(
      <>
        <div data-testid="comfortable" className="text-[length:var(--probe-text)]" />
        <div data-density="touch">
          <div data-testid="touch" className="text-[length:var(--probe-text)]" />
        </div>
      </>,
    );
    expect(await resolvedSizes(screen.getByTestId('comfortable'), probeCss)).toMatchObject({
      'font-size': '13px',
    });
    expect(await resolvedSizes(screen.getByTestId('touch'), probeCss)).toMatchObject({
      'font-size': '15px',
    });
  });

  it('lets a variable set on :root replace a fallback', async () => {
    const withOverride = `${probeCss}\n:root { --density-touch-probe-h: 48px; }`;
    render(
      <>
        <div data-testid="comfortable" className="h-[var(--probe-h)]" />
        <div data-density="touch">
          <div data-testid="touch" className="h-[var(--probe-h)]" />
        </div>
      </>,
    );
    expect(await resolvedSizes(screen.getByTestId('touch'), withOverride)).toMatchObject({
      height: '48px',
    });
    expect(await resolvedSizes(screen.getByTestId('comfortable'), withOverride)).toMatchObject({
      height: '32px',
    });
  });
});

describe('resolvedVariant', () => {
  const prefix = 'data-[state=checked]:translate-x-';

  it('reads a variant class through the same variables', async () => {
    render(
      <>
        <span
          data-testid="comfortable"
          className="data-[state=checked]:translate-x-[var(--probe-travel)]"
        />
        <div data-density="touch">
          <span
            data-testid="touch"
            className="data-[state=checked]:translate-x-[var(--probe-travel)]"
          />
        </div>
      </>,
    );
    expect(
      await resolvedVariant(
        screen.getByTestId('comfortable'),
        prefix,
        '--tw-translate-x',
        probeCss,
      ),
    ).toBe('12px');
    expect(
      await resolvedVariant(screen.getByTestId('touch'), prefix, '--tw-translate-x', probeCss),
    ).toBe('18px');
  });
});
