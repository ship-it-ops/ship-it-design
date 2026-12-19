// The words `MermaidDiagram` shows and says that do not come from the diagram's text. Every
// default can be replaced through the component's `labels` prop, for another language or another
// wording. The main entry's `Markdown` labels live in `../labels.ts`; nothing here reaches it.

/** The words of a `MermaidDiagram`. */
export interface MermaidDiagramLabels {
  /** The diagram's name when its text has no `accTitle` and no `label` is given. */
  diagram: string;
  /** What a screen reader hears while the diagram loads. */
  loading: string;
  /** The summary of the disclosure that holds the diagram's source. */
  showSource: string;
  /** Shown, with the source, when Mermaid could not be loaded. */
  loadFailed: string;
  /** Shown, with the source, when the text did not parse; given the parser's first line, or `''`. */
  parseFailed: (detail: string) => string;
  /** Shown, with the source, when the text parsed but could not be drawn. */
  drawFailed: string;
  /**
   * Shown, with the source, when the check before drawing refuses the text and `allowImages` is
   * off: the text holds an image key, shape data the check cannot clear, a CSS call that could
   * load from another host, or an import rule. Harmless text can be refused too (a method
   * `+url(base: string)`, a label "Mark it @important"), so the default says what the check
   * judged, not that the text is hostile.
   */
  blocked: string;
  /**
   * Shown, with the source, when the whole text is longer than 50,000 characters, the same number
   * as Mermaid's default `maxTextSize`.
   */
  tooLong: string;
  /**
   * Shown, with the source, when the diagram would draw in the sandbox and cannot: there is no
   * `MermaidSandbox` above it, or the frame the app serves is from another build. It is the app's
   * setup that is wrong, not the diagram.
   */
  setup: string;
}

export const defaultMermaidDiagramLabels: MermaidDiagramLabels = {
  diagram: 'Diagram',
  loading: 'Reading your world.',
  showSource: 'Show source',
  loadFailed: 'This diagram could not be loaded, so its source is shown.',
  parseFailed: (detail) =>
    detail ? `This diagram did not parse: ${detail}` : 'This diagram did not parse.',
  drawFailed: 'This diagram could not be drawn, so its source is shown.',
  blocked:
    'This diagram was not drawn because its text looks as if it could load an image or a style from another place. Its source is shown instead.',
  tooLong: 'This diagram is too long to draw, so its source is shown.',
  setup: 'This diagram was not drawn because the diagram sandbox is not set up on this page.',
};
