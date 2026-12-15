// The words `Markdown` and `MarkdownField` show and say that do not come from the text itself.
// Every default can be replaced through the component's `labels` prop, for another language or
// another wording.

/** The words of a `Markdown`. */
export interface MarkdownLabels {
  /** The name of the scroll area around each table. */
  table: string;
  /** The name of the scroll area around each code block. */
  code: string;
  /** The heading above the footnotes. */
  footnotes: string;
  /** The name of the link from a footnote back to where it is referenced. */
  footnoteBack: string;
  /** Added, in brackets, to the name of a link that opens another site in a new tab. */
  externalLink: string;
  /** The text of a link to an image that is not loaded, when the image has no alt text. */
  image: string;
  /** The name of the mark on a done task-list item. */
  taskDone: string;
  /** The name of the mark on an open task-list item. */
  taskOpen: string;
}

export const defaultMarkdownLabels: MarkdownLabels = {
  table: 'Table',
  code: 'Code',
  footnotes: 'Footnotes',
  footnoteBack: 'Back to reference',
  externalLink: 'opens in a new tab',
  image: 'Image',
  taskDone: 'Done',
  taskOpen: 'Not done',
};

/** The words of a `MarkdownField`. */
export interface MarkdownFieldLabels {
  /** The tab that shows the textarea. */
  write: string;
  /** The tab that shows the text rendered. */
  preview: string;
  /**
   * The name of the tab list, after the field's label when the field has one: "Summary write
   * or preview".
   */
  mode: string;
  /** Shown in the preview when the text is blank. */
  empty: string;
}

export const defaultMarkdownFieldLabels: MarkdownFieldLabels = {
  write: 'Write',
  preview: 'Preview',
  mode: 'write or preview',
  empty: 'Nothing to preview yet.',
};
