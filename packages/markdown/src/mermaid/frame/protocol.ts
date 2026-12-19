// The messages between the page and the sandboxed frame that draws its diagrams. The frame says
// it is ready on the window and hands the page a port; from then on the page asks for each draw on
// that port and the frame answers there. Each side checks a message's shape before it acts on it,
// and the page reads the frame's answer as untrusted: Mermaid made it from text other people wrote.
// The frame bundles this file, so it imports nothing that touches the DOM or React.
import { MAX_TEXT_SIZE } from '../scan';
import { TOKEN_NAMES, type TokenName } from '../tokens';

/** The version of these messages. A frame and a page that disagree on it do not talk. */
export const PROTOCOL = 1;
/** The longest SVG the page accepts from the frame, in characters. */
export const MAX_SVG_LENGTH = 5_000_000;
/** The longest reason for a failure the page accepts from the frame, in characters. */
export const MAX_DETAIL_LENGTH = 200;

/** The frame's first message, on the window, with its port transferred. */
export interface ReadyMessage {
  type: 'ship-mermaid/ready';
  protocol: 1;
  /** The build the frame's files come from, so the page can refuse a stale copy. */
  build: string;
}

/** The page asks the frame, on the port, to draw one diagram. */
export interface DrawMessage {
  type: 'ship-mermaid/draw';
  protocol: 1;
  /** Ties the answer to this request; it also names Mermaid's drawing, so it is a whole number. */
  id: number;
  chart: string;
  layout: 'dagre' | 'elk';
  /** The width of the diagram's area in the page, in CSS pixels: the frame lays the drawing out in it. */
  width: number;
  palette: { colors: Record<TokenName, string>; fontFamily: string };
}

/** The frame's answer to one `DrawMessage`, on the port. */
export interface ResultMessage {
  type: 'ship-mermaid/result';
  protocol: 1;
  id: number;
  outcome:
    | { kind: 'drawn'; svg: string }
    | { kind: 'failed'; reason: 'parse' | 'draw'; detail?: string };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** A request's id: Mermaid takes only letters, digits, `_` and `-` in the id it is drawn under. */
function isId(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

/** Whether `data` is the frame's `ready` message. */
export function isReadyMessage(data: unknown): data is ReadyMessage {
  return (
    isRecord(data) &&
    data.type === 'ship-mermaid/ready' &&
    data.protocol === PROTOCOL &&
    typeof data.build === 'string'
  );
}

/**
 * Whether `data` is a draw request the frame may act on: text no longer than Mermaid's limit, one
 * of the two layouts, a finite width above zero, and every colour and the font given as text.
 */
export function isDrawRequest(data: unknown): data is DrawMessage {
  if (
    !isRecord(data) ||
    data.type !== 'ship-mermaid/draw' ||
    data.protocol !== PROTOCOL ||
    !isId(data.id) ||
    typeof data.chart !== 'string' ||
    data.chart.length > MAX_TEXT_SIZE ||
    (data.layout !== 'dagre' && data.layout !== 'elk') ||
    typeof data.width !== 'number' ||
    !Number.isFinite(data.width) ||
    data.width <= 0
  ) {
    return false;
  }
  const { palette } = data;
  if (!isRecord(palette) || typeof palette.fontFamily !== 'string') return false;
  const { colors } = palette;
  return isRecord(colors) && TOKEN_NAMES.every((name) => typeof colors[name] === 'string');
}

/**
 * The frame's answer, rebuilt from only the fields it may have; null for anything else, for an SVG
 * longer than `MAX_SVG_LENGTH` and for a reason longer than `MAX_DETAIL_LENGTH`.
 */
export function readResultMessage(data: unknown): ResultMessage | null {
  if (
    !isRecord(data) ||
    data.type !== 'ship-mermaid/result' ||
    data.protocol !== PROTOCOL ||
    !isId(data.id) ||
    !isRecord(data.outcome)
  ) {
    return null;
  }
  const { id, outcome } = data;
  const message = { type: 'ship-mermaid/result', protocol: PROTOCOL, id } as const;
  if (outcome.kind === 'drawn') {
    const { svg } = outcome;
    if (typeof svg !== 'string' || svg.length > MAX_SVG_LENGTH) return null;
    return { ...message, outcome: { kind: 'drawn', svg } };
  }
  if (outcome.kind === 'failed') {
    const { reason, detail } = outcome;
    if (reason !== 'parse' && reason !== 'draw') return null;
    if (detail === undefined) return { ...message, outcome: { kind: 'failed', reason } };
    if (typeof detail !== 'string' || detail.length > MAX_DETAIL_LENGTH) return null;
    return { ...message, outcome: { kind: 'failed', reason, detail } };
  }
  return null;
}
