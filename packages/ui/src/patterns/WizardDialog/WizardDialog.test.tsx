import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLayoutEffect, useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { WizardDialog, type WizardStep } from './WizardDialog';

const STEPS: WizardStep[] = [
  { id: 'plan', label: 'Plan', content: <div>Plan content</div> },
  { id: 'review', label: 'Review', content: <div>Review content</div> },
  { id: 'launch', label: 'Launch', content: <div>Launch content</div> },
];

describe('WizardDialog', () => {
  it('renders the first step body', () => {
    render(<WizardDialog open steps={STEPS} title="New flow" />);
    expect(screen.getByText('Plan content')).toBeInTheDocument();
  });

  it('disables Back on the first step', () => {
    render(<WizardDialog open steps={STEPS} />);
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
  });

  it('advances when Next is clicked', async () => {
    render(<WizardDialog open steps={STEPS} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Review content')).toBeInTheDocument();
  });

  it('disables Next when canAdvance returns false', () => {
    const blocked: WizardStep[] = [{ ...STEPS[0]!, canAdvance: () => false }, ...STEPS.slice(1)];
    render(<WizardDialog open steps={blocked} />);
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('shows the completion label and fires onComplete on the last step', async () => {
    const onComplete = vi.fn();
    render(<WizardDialog open steps={STEPS} initialStep={2} onComplete={onComplete} />);
    const primary = screen.getByRole('button', { name: 'Done' });
    await userEvent.click(primary);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('wraps its footer', () => {
    render(<WizardDialog open steps={STEPS} />);
    expect(screen.getByRole('button', { name: 'Next' }).parentElement).toHaveClass('flex-wrap');
  });

  it('has no a11y violations', async () => {
    const { baseElement } = render(
      <WizardDialog open steps={STEPS} title="Wizard" description="Test wizard." />,
    );
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  const scroller = (text: string) => screen.getByText(text).closest('.overflow-y-auto')!;

  it('scrolls everything between the title and the buttons', () => {
    render(<WizardDialog open steps={STEPS} title="New flow" description="Three steps." />);
    expect(screen.getByRole('dialog')).toHaveClass('max-h-[calc(100dvh-40px)]', 'flex-col');
    const body = scroller('Plan content');
    expect(body).toBeInTheDocument();
    expect(body).toContainElement(screen.getByText('Three steps.'));
    expect(body).toContainElement(screen.getByRole('list', { name: 'Progress' }));
    expect(body).not.toContainElement(screen.getByRole('heading', { name: 'New flow' }));
    expect(body).not.toContainElement(screen.getByRole('button', { name: 'Back' }));
    expect(body).not.toContainElement(screen.getByRole('button', { name: 'Next' }));
  });

  it('lets its scrolling element shrink, and positions it', () => {
    render(<WizardDialog open steps={STEPS} title="New flow" />);
    // A flex item is no shorter than its content without `min-h-0`, so each
    // element from the scroller up to the capped panel needs it.
    const panel = screen.getByRole('dialog');
    let element: Element = scroller('Plan content');
    expect(element).toHaveClass('relative');
    while (element !== panel) {
      expect(element).toHaveClass('min-h-0');
      element = element.parentElement!;
    }
  });

  it('opens each step at its top', async () => {
    render(<WizardDialog open steps={STEPS} title="New flow" />);
    const body = scroller('Plan content');
    body.scrollTop = 300;
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(scroller('Review content').scrollTop).toBe(0);
    scroller('Review content').scrollTop = 300;
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(scroller('Plan content').scrollTop).toBe(0);
  });

  it('leaves a step that scrolls as it mounts where the step scrolled to', async () => {
    function ScrollsToError() {
      const ref = useRef<HTMLParagraphElement>(null);
      useLayoutEffect(() => {
        ref.current!.closest('.overflow-y-auto')!.scrollTop = 120;
      }, []);
      return <p ref={ref}>The error</p>;
    }
    const steps = [STEPS[0]!, { id: 'result', label: 'Result', content: <ScrollsToError /> }];
    render(<WizardDialog open steps={steps} title="New flow" />);
    scroller('Plan content').scrollTop = 300;
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(scroller('The error').scrollTop).toBe(120);
  });

  it('keeps its scroll position when it renders again on the same step', () => {
    const { rerender } = render(<WizardDialog open steps={STEPS} title="New flow" />);
    scroller('Plan content').scrollTop = 300;
    rerender(<WizardDialog open steps={[...STEPS]} title="Renamed flow" />);
    expect(scroller('Plan content').scrollTop).toBe(300);
  });

  it('keeps the state of content that two steps share', async () => {
    function Counter() {
      const [count, setCount] = useState(0);
      return <button onClick={() => setCount(count + 1)}>Count {count}</button>;
    }
    const steps = STEPS.map((step) => ({ ...step, content: <Counter /> }));
    render(<WizardDialog open steps={steps} title="New flow" />);
    await userEvent.click(screen.getByRole('button', { name: 'Count 0' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('button', { name: 'Count 1' })).toBeInTheDocument();
  });
});
