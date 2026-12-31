'use client';

import { Glyph } from '@ship-it-ui/icons/glyph';
import { circleCheck as circleCheckGlyph } from '@ship-it-ui/icons/glyphs';
import { cn, CodeBlock, Heading, TextLink } from '@ship-it-ui/ui';
import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  memo,
  useContext,
  useId,
  useMemo,
  type CSSProperties,
  type HTMLAttributes,
  type JSX,
  type ReactNode,
} from 'react';
import renderMarkdown, { type Components, type ExtraProps, type Options } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { defaultMarkdownLabels, type MarkdownLabels } from './labels';
import { useLabels, useMarkdownDefaults } from './MarkdownProvider';
import { isExternalUrl, safeUrl } from './safe-url';

/** The level a heading renders at, from `h1` to `h6`. */
export type MarkdownHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** What a fence renderer is given about a fenced code block. */
export interface FenceProps {
  /** The code between the fences, as written, without its final newline. */
  code: string;
  /** The first word of the info string after the opening fence, or `''` when there is none. */
  language: string;
  /** The rest of the info string after its first word, or `undefined` when there is none. */
  meta: string | undefined;
}

/** Draws a fenced code block in place of the default `CodeBlock`. */
export type FenceRenderer = (props: FenceProps) => ReactNode;

export interface MarkdownProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * The Markdown text, GitHub-flavoured: headings, paragraphs, lists, task lists, block quotes,
   * rules, emphasis, strikethrough, inline code, code blocks, tables, links, images and
   * footnotes. Raw HTML in it is shown as text. Blank text renders nothing.
   */
  children: string;
  /**
   * The level a top-level `#` heading renders at. Each deeper heading renders one level lower,
   * never below `h6`, so the text's headings sit under the page's own. Defaults to `2`.
   *
   * @default 2
   */
  headingLevel?: MarkdownHeadingLevel;
  /**
   * The size of the text: `'md'` for body text, `'sm'` for smaller text such as a comment or a
   * side panel, `'lg'` for a page that is mostly text, such as an article or a guide. `'lg'` also
   * sets the headings and the footnotes one step larger. Defaults to `'md'`.
   *
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * Whether an image in the text loads. Images are on by default. `false` draws every image as
   * a link to it, named by its alt text; a function is asked about each address (after
   * `transformUrl` and the address check) and decides for that image.
   *
   * When the text is written by someone other than the application (a colleague, an AI tool),
   * turn images off with `images={false}`, or allow images from your own site only with
   * `images={isInternalHref}` (from `@ship-it-ui/ui`): a remote image in such text tells its
   * host who read the page, and can carry data out in its address. Use `isInternalHref` rather
   * than a hand-written check: it reads an address the way a browser does, while a check such
   * as `src.startsWith('/')` also accepts `//other.example/x.png` and `/\other.example/x.png`,
   * which a browser loads from another host. `isInternalHref` still lets the text name any
   * address on your own site, which each reader's browser then requests with their cookies
   * (`![x](/sign-out)`): keep images off if any address there does something when it is merely
   * requested. Defaults to `true`.
   *
   * @default true
   */
  images?: boolean | ((src: string) => boolean);
  /**
   * Rewrites the address of each link (`kind` is `'link'`) and image (`'image'`) before it is
   * checked, to add a base path, for example. Return `null` to drop the address (a link is then
   * its text, an image its alt text) or `undefined` to leave it. What it returns is checked like
   * any address in the text: only a relative address, or one with the scheme `http`, `https`,
   * `mailto` or `tel`, is kept. Define it outside the component that renders `Markdown`, so the
   * memo holds.
   */
  transformUrl?: (url: string, kind: 'link' | 'image') => string | null | undefined;
  /**
   * Draws a fenced code block whose info string starts with a given word, in place of the
   * default `CodeBlock`. Each key is such a word, matched exactly (case-sensitive), and its
   * function is called with `{ code, language, meta }`. The key `'*'` draws every code block that
   * no other key names, including one with no language: that is where a syntax highlighter
   * goes, returning a `CodeBlock` with the highlighted markup as `children`.
   *
   * Define the object outside the component that renders `Markdown`, so the memo holds and the
   * text is not drawn again each time that component renders. Each function is called as a
   * plain function while the block renders, so it must not call hooks itself: return a component
   * that does.
   */
  fences?: Record<string, FenceRenderer>;
  /**
   * Replaces any of the component's own words: the names of the table and code scroll areas, the
   * footnotes heading and its back links, the words added to a link that opens a new tab, the
   * text of an image link with no alt text, and the names of the task-list marks.
   */
  labels?: Partial<MarkdownLabels>;
}

type MarkdownSize = NonNullable<MarkdownProps['size']>;

/** What every element of one `Markdown` reads while it renders. */
interface MarkdownContextValue {
  headingLevel: MarkdownHeadingLevel;
  size: MarkdownSize;
  images: boolean | ((src: string) => boolean);
  fences: Record<string, FenceRenderer> | undefined;
  labels: MarkdownLabels;
  /** The prefix of every id this instance writes, so two documents on a page share none. */
  idPrefix: string;
}

const MarkdownContext = createContext<MarkdownContextValue>({
  headingLevel: 2,
  size: 'md',
  images: true,
  fences: undefined,
  labels: defaultMarkdownLabels,
  idPrefix: '',
});

/** The props the parser passes the component that draws `Tag`, with the syntax-tree `node`. */
type ElementProps<Tag extends keyof JSX.IntrinsicElements> = JSX.IntrinsicElements[Tag] &
  ExtraProps;

type HastElement = NonNullable<ExtraProps['node']>;

/** The most ancestors a node in the parsed text may have before the text is shown as it is. */
const MAX_DEPTH = 64;

/** The id the parser gives the footnotes heading. It is the one footnote id it does not prefix. */
const FOOTNOTE_LABEL_ID = 'footnote-label';

/** The class the parser gives a list that holds task items, and each task item. */
const TASK_LIST = 'contains-task-list';
const TASK_ITEM = 'task-list-item';

interface TreeNode {
  children?: TreeNode[];
}

/**
 * A remark plugin that throws when a node in the parsed text has more than `MAX_DEPTH`
 * ancestors, so text nested deep enough to overflow the stack while it is converted or drawn is
 * shown as its raw text instead. It walks the tree with an explicit stack: a recursive walk would
 * overflow on the very trees it is there to catch.
 */
function limitDepth() {
  return (tree: TreeNode) => {
    const stack: [TreeNode, number][] = [[tree, 0]];
    for (let entry = stack.pop(); entry; entry = stack.pop()) {
      const [node, ancestors] = entry;
      if (ancestors > MAX_DEPTH) {
        throw new Error(`The Markdown text is nested more than ${MAX_DEPTH} levels deep.`);
      }
      for (const child of node.children ?? []) stack.push([child, ancestors + 1]);
    }
  };
}

const REMARK_PLUGINS: Options['remarkPlugins'] = [remarkGfm, limitDepth];

/**
 * The parser's `footnoteBackLabel`, which names each back link from `label`. The parser counts
 * notes from 0 and a note's references from 1; `label` is given both counted from 1.
 */
function footnoteBackLabel(label: MarkdownLabels['footnoteBack']) {
  return (noteIndex: number, repeat: number): string => {
    const reference = noteIndex + 1;
    if (typeof label === 'function') return label(reference, repeat);
    return `${label} ${reference}${repeat > 1 ? `-${repeat}` : ''}`;
  };
}

function hasClass(className: string | undefined, name: string): boolean {
  return className?.split(/\s+/).includes(name) ?? false;
}

/** The ids in an `aria-describedby`, with the footnotes heading's id given this instance's prefix. */
function prefixFootnoteLabel(ids: string | undefined, idPrefix: string): string | undefined {
  return ids
    ?.split(/\s+/)
    .map((id) => (id === FOOTNOTE_LABEL_ID ? idPrefix + id : id))
    .join(' ');
}

/** The `data-` attributes among the parser's props, such as the ones it gives footnote links. */
function dataAttributes(props: object): Record<string, string | number | boolean> {
  const picked: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props)) {
    if (
      key.startsWith('data-') &&
      (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    ) {
      picked[key] = value;
    }
  }
  return picked;
}

/** The class of the text at each size. */
const TEXT_CLASSES: Record<MarkdownSize, string> = {
  sm: 'text-body-sm',
  md: 'text-body',
  lg: 'text-body-lg',
};

/** A heading's class by its depth in the text, whatever level it renders at. */
const DEPTH_CLASSES: Record<MarkdownHeadingLevel, string> = {
  1: 'text-h3',
  2: 'text-h4',
  3: 'text-title',
  4: 'text-title-sm',
  5: 'text-body font-semibold',
  6: 'text-body font-semibold',
};

/** `DEPTH_CLASSES` at `size="lg"`: each heading is one step larger. */
const LARGE_DEPTH_CLASSES: Record<MarkdownHeadingLevel, string> = {
  1: 'text-h2',
  2: 'text-h3',
  3: 'text-h4',
  4: 'text-title',
  5: 'text-body-lg font-semibold',
  6: 'text-body-lg font-semibold',
};

/** The component that draws a heading written at `depth` (`#` is 1). */
function headingAt(depth: MarkdownHeadingLevel) {
  function MarkdownHeading({ id, children }: ElementProps<'h1'>) {
    const { headingLevel, size, idPrefix } = useContext(MarkdownContext);
    if (id === FOOTNOTE_LABEL_ID) {
      // The parser already made the footnotes heading at the level a `##` heading renders at
      // (`footnoteLabelTagName`), so it keeps the tag it arrives with.
      return (
        <Heading
          as={`h${depth}`}
          id={idPrefix + FOOTNOTE_LABEL_ID}
          dir="auto"
          className={cn('text-text text-title-sm m-0 font-medium', size === 'lg' && 'text-title')}
        >
          {children}
        </Heading>
      );
    }
    const level = Math.min(6, headingLevel + depth - 1) as MarkdownHeadingLevel;
    return (
      <Heading
        as={`h${level}`}
        dir="auto"
        className={cn(
          'text-text m-0 font-medium',
          size === 'lg' ? LARGE_DEPTH_CLASSES[depth] : DEPTH_CLASSES[depth],
        )}
      >
        {children}
      </Heading>
    );
  }
  MarkdownHeading.displayName = `MarkdownHeading${depth}`;
  return MarkdownHeading;
}

function Paragraph({ children }: ElementProps<'p'>) {
  return (
    <p dir="auto" className="m-0">
      {children}
    </p>
  );
}

function Strong({ children }: ElementProps<'strong'>) {
  return <strong className="font-semibold">{children}</strong>;
}

function Emphasis({ children }: ElementProps<'em'>) {
  return <em className="italic">{children}</em>;
}

function Strikethrough({ children }: ElementProps<'del'>) {
  return <del className="line-through">{children}</del>;
}

function UnorderedList({ className, children }: ElementProps<'ul'>) {
  return (
    <ul
      dir="auto"
      className={cn('m-0 list-disc ps-5', hasClass(className, TASK_LIST) && 'list-none ps-0')}
    >
      {children}
    </ul>
  );
}

function OrderedList({ className, start, children }: ElementProps<'ol'>) {
  return (
    <ol
      start={start}
      dir="auto"
      className={cn('m-0 list-decimal ps-5', hasClass(className, TASK_LIST) && 'list-none ps-0')}
    >
      {children}
    </ol>
  );
}

/**
 * The mark of a task-list item. The parser writes a disabled checkbox; a labelled image takes
 * its place, so the page holds no form control that has no name and cannot be used.
 */
function TaskMark({ type, checked }: ElementProps<'input'>) {
  const { labels } = useContext(MarkdownContext);
  if (type !== 'checkbox') return null;
  return (
    <span
      role="img"
      aria-label={checked ? labels.taskDone : labels.taskOpen}
      className="inline-flex h-[1.6em] shrink-0 items-center align-top"
    >
      {checked ? (
        <Glyph icon={circleCheckGlyph} className="text-accent-text" />
      ) : (
        <span className="border-border-strong block size-[1em] rounded-full border" />
      )}
    </span>
  );
}

function ListItem({ id, className, children }: ElementProps<'li'>) {
  if (hasClass(className, TASK_ITEM)) {
    // In a tight task list the mark is the item's first child: it sits beside the rest, which is
    // kept together so inline formatting in it flows as text. In a loose one the mark is inside
    // the item's first paragraph, and the item is drawn as any other.
    const [mark, ...rest] = Children.toArray(children);
    if (isValidElement(mark) && mark.type === TaskMark) {
      return (
        <li id={id} dir="auto" className="flex items-start gap-2">
          {mark}
          <div className="min-w-0">{rest}</div>
        </li>
      );
    }
  }
  return (
    <li id={id} dir="auto">
      {children}
    </li>
  );
}

function Blockquote({ children }: ElementProps<'blockquote'>) {
  return (
    <blockquote dir="auto" className="border-border text-text-muted m-0 border-s-2 ps-3">
      {children}
    </blockquote>
  );
}

function Rule() {
  return <hr className="border-border my-1 border-t" />;
}

/** Inline code. A code block is drawn by `CodeFence`, which does not render its `code` child. */
function InlineCode({ children }: ElementProps<'code'>) {
  return (
    <code dir="ltr" className="bg-panel-2 text-mono rounded-xs px-1 font-mono">
      {children}
    </code>
  );
}

/** The code, language and meta of a code block, read from the `pre` element the parser made. */
function readFence(node: HastElement | undefined): FenceProps {
  const code = node?.children[0];
  if (code?.type !== 'element') return { code: '', language: '', meta: undefined };
  const classes = code.properties.className;
  const languageClass = (Array.isArray(classes) ? classes : [])
    .map(String)
    .find((name) => name.startsWith('language-'));
  const text = code.children.map((child) => (child.type === 'text' ? child.value : '')).join('');
  const meta = (code.data as { meta?: unknown } | undefined)?.meta;
  return {
    code: text.endsWith('\n') ? text.slice(0, -1) : text,
    language: languageClass ? languageClass.slice('language-'.length) : '',
    meta: typeof meta === 'string' ? meta : undefined,
  };
}

/** A fenced or indented code block: a caller's fence renderer, or a `CodeBlock`. */
function CodeFence({ node }: ElementProps<'pre'>) {
  const { fences, labels } = useContext(MarkdownContext);
  const fence = readFence(node);
  const renderFence = !fences
    ? undefined
    : Object.hasOwn(fences, fence.language)
      ? fences[fence.language]
      : Object.hasOwn(fences, '*')
        ? fences['*']
        : undefined;
  if (renderFence) return renderFence(fence);
  return (
    <CodeBlock code={fence.code} language={fence.language || undefined} codeLabel={labels.code} />
  );
}

function Table({ children }: ElementProps<'table'>) {
  const { labels } = useContext(MarkdownContext);
  return (
    <div
      role="group"
      aria-label={labels.table}
      // A wide table scrolls sideways, and a scroll area a keyboard cannot reach fails WCAG
      // 2.1.1, so it always takes focus. It is a group, not a region: a region is a landmark, and
      // two tables would be two landmarks with the same name.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className="focus-visible:ring-focus-ring relative overflow-x-auto rounded-xs outline-none focus-visible:ring-[3px] focus-visible:outline-hidden"
    >
      <table className="w-full border-collapse">{children}</table>
    </div>
  );
}

/** A column's alignment arrives as a `text-align` style; it becomes a logical class. */
const ALIGN_CLASSES: Record<string, string> = {
  left: 'text-start',
  center: 'text-center',
  right: 'text-end',
};

function alignClass(style: CSSProperties | undefined): string {
  const align = style?.textAlign;
  return (typeof align === 'string' && ALIGN_CLASSES[align]) || 'text-start';
}

function TableHeader({ style, children }: ElementProps<'th'>) {
  return (
    <th
      dir="auto"
      className={cn('border-border text-text border-b px-2 py-1 font-medium', alignClass(style))}
    >
      {children}
    </th>
  );
}

function TableCell({ style, children }: ElementProps<'td'>) {
  return (
    <td dir="auto" className={cn('border-border border-b px-2 py-1 align-top', alignClass(style))}>
      {children}
    </td>
  );
}

/** A link. When the address check dropped its address, it is its text alone. */
function MarkdownLink({
  href,
  title,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': describedBy,
  children,
  ...props
}: ElementProps<'a'>) {
  const { labels, idPrefix } = useContext(MarkdownContext);
  if (!href) return <span>{children}</span>;
  return (
    <TextLink
      href={href}
      title={title}
      id={id}
      aria-label={ariaLabel}
      aria-describedby={prefixFootnoteLabel(describedBy, idPrefix)}
      {...dataAttributes(props)}
      external={isExternalUrl(href)}
      externalLabel={labels.externalLink}
    >
      {children}
    </TextLink>
  );
}

/** An image, or a link to it when `images` does not allow it to load. */
function MarkdownImage({ src, alt, title }: ElementProps<'img'>) {
  const { images, labels } = useContext(MarkdownContext);
  const source = typeof src === 'string' ? src : '';
  if (!source) return <span>{alt}</span>;
  const allowed = typeof images === 'function' ? images(source) : images !== false;
  if (allowed) {
    return (
      <img
        src={source}
        alt={alt ?? ''}
        title={title}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-auto max-w-full rounded-xs"
      />
    );
  }
  return (
    <TextLink
      href={source}
      title={title}
      external={isExternalUrl(source)}
      externalLabel={labels.externalLink}
    >
      {alt || labels.image}
    </TextLink>
  );
}

/** The footnotes, the one section the parser writes. */
function Section({ children, ...props }: ElementProps<'section'>) {
  const { size } = useContext(MarkdownContext);
  return (
    <section
      {...dataAttributes(props)}
      className={cn(
        'border-border text-body-sm flex flex-col gap-2 border-t pt-3',
        size === 'lg' && 'text-body',
      )}
    >
      {children}
    </section>
  );
}

/** One component per element the parser writes; none passes the parser's `node` to the DOM. */
const COMPONENTS: Components = {
  h1: headingAt(1),
  h2: headingAt(2),
  h3: headingAt(3),
  h4: headingAt(4),
  h5: headingAt(5),
  h6: headingAt(6),
  p: Paragraph,
  strong: Strong,
  em: Emphasis,
  del: Strikethrough,
  ul: UnorderedList,
  ol: OrderedList,
  li: ListItem,
  input: TaskMark,
  blockquote: Blockquote,
  hr: Rule,
  code: InlineCode,
  pre: CodeFence,
  table: Table,
  th: TableHeader,
  td: TableCell,
  a: MarkdownLink,
  img: MarkdownImage,
  section: Section,
};

/**
 * Markdown — renders a string of GitHub-flavoured Markdown with the design system's tokens:
 * headings, paragraphs, lists and task lists, block quotes, rules, emphasis, strikethrough,
 * inline code, code blocks (`CodeBlock`, or a caller's `fences`), tables, links (`TextLink`,
 * through the app's `LinkProvider`), images and footnotes.
 *
 * The text is often written by someone other than the application and read by someone else
 * again, so what it refuses matters as much as what it draws: raw HTML is shown as text; a link
 * or image address is kept only when it is relative or its scheme is `http`, `https`, `mailto`
 * or `tel`; and text nested more than 64 levels deep, or that the parser cannot read, is shown
 * as its raw text instead of breaking the page. See `images` for text from others.
 *
 * Tables and code blocks scroll inside named, focusable groups. Footnote ids carry a prefix
 * unique to the instance, so two documents on one page share no id. The component is memoised:
 * define `fences` and `transformUrl` outside the component that renders it.
 *
 * A prop left out takes its value from the nearest `MarkdownProvider`, when there is one.
 */
const MarkdownRoot = forwardRef<HTMLDivElement, MarkdownProps>(function Markdown(
  {
    children: text,
    headingLevel: ownHeadingLevel,
    size: ownSize,
    images: ownImages,
    transformUrl: ownTransformUrl,
    fences: ownFences,
    labels,
    className,
    ...props
  },
  ref,
) {
  const defaults = useMarkdownDefaults();
  const headingLevel = ownHeadingLevel ?? defaults.headingLevel ?? 2;
  const size = ownSize ?? defaults.size ?? 'md';
  const images = ownImages ?? defaults.images ?? true;
  const transformUrl = ownTransformUrl ?? defaults.transformUrl;
  const fences = ownFences ?? defaults.fences;
  const words = useLabels(labels, defaults.labels);
  const idPrefix = `${useId().replace(/[^\w-]/g, '')}-`;
  const blank = text.trim() === '';
  const footnoteLevel = Math.min(6, headingLevel + 1);

  const content = useMemo(() => {
    if (blank) return null;
    const urlTransform = (url: string, key: string) => {
      const kind = key === 'src' ? 'image' : 'link';
      const mapped = transformUrl?.(url, kind);
      if (mapped === null) return '';
      return safeUrl(mapped ?? url);
    };
    try {
      // The parser's synchronous `Markdown` is a plain function that calls no hook, so it runs
      // here, where its errors can be caught: text nested deep enough overflows the stack while
      // it is parsed or converted, and an error thrown while rendering would take the page down.
      return renderMarkdown({
        children: text,
        remarkPlugins: REMARK_PLUGINS,
        components: COMPONENTS,
        urlTransform,
        remarkRehypeOptions: {
          clobberPrefix: idPrefix,
          footnoteLabel: words.footnotes,
          footnoteLabelTagName: `h${footnoteLevel}`,
          footnoteLabelProperties: {},
          footnoteBackLabel: footnoteBackLabel(words.footnoteBack),
        },
      });
    } catch {
      return (
        <pre dir="auto" className="m-0 break-words whitespace-pre-wrap">
          {text}
        </pre>
      );
    }
  }, [blank, text, transformUrl, idPrefix, words.footnotes, words.footnoteBack, footnoteLevel]);

  const context = useMemo<MarkdownContextValue>(
    () => ({ headingLevel, size, images, fences, labels: words, idPrefix }),
    [headingLevel, size, images, fences, words, idPrefix],
  );

  if (blank) return null;
  return (
    <div
      ref={ref}
      {...props}
      className={cn(
        'text-text flex min-w-0 flex-col gap-3 break-words',
        TEXT_CLASSES[size],
        'leading-[1.6]',
        className,
      )}
    >
      <MarkdownContext.Provider value={context}>{content}</MarkdownContext.Provider>
    </div>
  );
});

export const Markdown = memo(MarkdownRoot);

Markdown.displayName = 'Markdown';
