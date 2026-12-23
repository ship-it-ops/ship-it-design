interface DemoFrameProps {
  /** Names the frame for assistive technology. */
  title: string;
  /**
   * The frame's width in pixels. The frame keeps it even when the column is
   * narrower, and scrolls sideways instead: inside a frame, `md:` classes
   * follow the frame's own width, so a frame shrunk to the column would only
   * ever show the phone layout.
   */
  width: number;
  /** The frame's height in pixels. Default 560. */
  height?: number;
}

/**
 * The AppShell demo route in an `iframe`, so a docs page can show a whole
 * application page, with its own `<main>`, skip link and `md:` layout, at a
 * width of its choosing.
 */
export function DemoFrame({ title, width, height = 560 }: DemoFrameProps) {
  return (
    <div
      // A scrollable region must be focusable, so a keyboard user can scroll it
      // sideways with the arrow keys (WCAG 2.1.1).
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      role="region"
      aria-label={title}
      className="focus-visible:ring-focus-ring my-4 overflow-x-auto outline-none focus-visible:ring-[3px] focus-visible:outline-hidden"
    >
      <iframe
        src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demo/app-shell/`}
        title={title}
        width={width}
        height={height}
        loading="lazy"
        className="border-border rounded-base block border"
      />
    </div>
  );
}
