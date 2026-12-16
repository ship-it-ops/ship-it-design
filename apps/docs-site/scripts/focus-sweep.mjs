/**
 * Focus sweep: checks, in Chrome, that every keyboard-focusable control of the built docs site
 * shows that it has focus. For each control it takes a screenshot of the area around it, focuses
 * it, takes another, and fails it when almost no pixel changed (`no-change`, or `hidden-control`
 * for a visually hidden control whose frame shows nothing either), or when its focus outline or
 * ring passes the edge of an ancestor that hides its overflow (`clipped`). It checks the controls
 * of every live example (`.docs-preview`), the controls of the dialogs, menus and popovers those
 * examples' buttons open, the full-page demos under `/demo/`, and, with `--shell`, the docs site's
 * own controls. It runs in forced colours by default (`--normal` for normal colours) and can
 * record the focused look of every control and later compare against it (`--record`, `--compare`).
 *
 * It needs a docs build (`pnpm exec turbo run build --filter=docs-site`, which writes
 * `apps/docs-site/out`) and Google Chrome installed locally. It is run by hand, not in CI:
 *
 *   node apps/docs-site/scripts/focus-sweep.mjs [--forced | --normal] [--scheme light|dark]
 *     [--theme light|dark] [--pages /a,/b] [--prefix /x/] [--shell <page>]... [--no-overlays]
 *     [--out <dir>] [--record <dir> | --compare <dir>]
 *
 * It serves the export on 127.0.0.1 only, never a file outside it, and the browser loads nothing
 * from any other origin. Exit status: 0 when every control passes, 1 when one fails, 2 on a usage
 * error or when a page named by `--pages` or `--shell` is missing, checks no control or warns.
 * `--record` and `--compare` exit 0 once they have run.
 */
/* global window, document, getComputedStyle, requestAnimationFrame, SVGElement, OffscreenCanvas, createImageBitmap -- used by the functions that run in the page */
import { realpathSync } from 'node:fs';
import { mkdir, readFile, readdir, realpath, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** What a keyboard user can reach (before the `tabIndex`, rect and visibility filters). */
const CANDIDATE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex], [contenteditable="true"]';
/** An overlay a preview's button can open: a dialog, or anything Radix positions with a popper. */
const OVERLAY_SELECTOR = '[role=dialog], [role=alertdialog], [data-radix-popper-content-wrapper]';
const NO_MOTION_CSS = '*,*::before,*::after{transition:none!important;animation:none!important}';
/** Directories of the export that hold no docs page. */
const EXCLUDED_DIRS = new Set(['_next', '_not-found', '404', 'examples']);
const VIEWPORT = { width: 1280, height: 900 };
/** How far around a control its screenshot reaches. */
const MARGIN = 24;
/** A pixel counts as changed when any channel moves by more than this. */
const CHANNEL_DELTA = 24;
/** Fewer changed pixels than this is no visible change. */
const MIN_CHANGED_PIXELS = 20;
/** The limit on each wait for something a page draws late (React Flow nodes, a map canvas). */
const WAIT_LIMIT = 10_000;
const DEFAULT_OUT = fileURLToPath(new URL('../out', import.meta.url));

/**
 * Controls whose failure is known and accepted. An entry matches a failing control when every
 * field it gives matches: `page`, `name` (the accessible name), `roles` (against the control's
 * `role` attribute), `mode` (`forced` or `normal`), `overlay: true` (only a control measured
 * inside an opened overlay, a `via` line). Every entry needs a reason.
 */
const EXEMPT = [
  {
    page: '/patterns/skip-link',
    name: 'Skip to content',
    reason:
      'a fixed-position link shown inside a docs preview that clips it; on a real page nothing clips it',
  },
  {
    roles: ['menuitem', 'menuitemcheckbox', 'menuitemradio'],
    mode: 'normal',
    overlay: true,
    reason:
      'menu items show focus in normal colours by a background highlight only a few levels from the menu (bg-panel-2 on bg-panel); its contrast is an open question for the maintainer, not changed by this plan',
  },
];

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const USAGE = `usage: node apps/docs-site/scripts/focus-sweep.mjs [--forced | --normal] [--scheme light|dark]
  [--theme light|dark] [--pages /a,/b] [--prefix /x/] [--shell <page>]... [--no-overlays]
  [--out <dir>] [--record <dir> | --compare <dir>]`;

class UsageError extends Error {}
/** A recording file that could not be written: it ends the run instead of warning about a page. */
class RecordError extends Error {}

/**
 * The file a request path names inside the export, or `null` when the decoded path leaves it
 * (`..`, an encoded `%2f`), cannot be decoded, or holds a NUL byte.
 */
export function resolveExportPath(root, urlPath) {
  const base = path.resolve(root);
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const target = path.resolve(base, `.${path.sep}${decoded}`);
  if (target !== base && !target.startsWith(base + path.sep)) return null;
  return target;
}

// ---------------------------------------------------------------------------------------------
// Options

function normalizePage(value) {
  let page = value.trim();
  if (!page.startsWith('/')) page = `/${page}`;
  page = page.replace(/\/+$/, '');
  return page === '' ? '/' : page;
}

function oneOf(option, value, allowed) {
  if (!allowed.includes(value)) {
    throw new UsageError(`${option} takes ${allowed.join(' or ')}, not "${value}"`);
  }
  return value;
}

function parseArgs(argv) {
  const opts = {
    forced: true,
    forcedGiven: false,
    normalGiven: false,
    scheme: 'light',
    theme: 'dark',
    pages: null,
    prefix: null,
    shell: [],
    overlays: true,
    out: DEFAULT_OUT,
    record: null,
    compare: null,
  };
  for (let i = 0; i < argv.length; i++) {
    let option = argv[i];
    let inline;
    const eq = option.indexOf('=');
    if (option.startsWith('--') && eq > 0) {
      inline = option.slice(eq + 1);
      option = option.slice(0, eq);
    }
    const value = () => {
      if (inline !== undefined) return inline;
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--'))
        throw new UsageError(`${option} needs a value`);
      i++;
      return next;
    };
    const flag = () => {
      if (inline !== undefined) throw new UsageError(`${option} takes no value`);
    };
    switch (option) {
      case '--forced':
        flag();
        opts.forced = true;
        opts.forcedGiven = true;
        break;
      case '--normal':
        flag();
        opts.forced = false;
        opts.normalGiven = true;
        break;
      case '--scheme':
        opts.scheme = oneOf(option, value(), ['light', 'dark']);
        break;
      case '--theme':
        opts.theme = oneOf(option, value(), ['light', 'dark']);
        break;
      case '--pages': {
        const pages = value()
          .split(',')
          .map((page) => page.trim())
          .filter(Boolean)
          .map(normalizePage);
        if (pages.length === 0) throw new UsageError('--pages names no page');
        opts.pages = [...(opts.pages ?? []), ...pages];
        break;
      }
      case '--prefix':
        opts.prefix = value();
        break;
      case '--shell':
        opts.shell.push(normalizePage(value()));
        break;
      case '--no-overlays':
        flag();
        opts.overlays = false;
        break;
      case '--out':
        opts.out = path.resolve(value());
        break;
      case '--record':
        opts.record = path.resolve(value());
        break;
      case '--compare':
        opts.compare = path.resolve(value());
        break;
      default:
        throw new UsageError(`unknown option ${argv[i]}`);
    }
  }
  if (opts.forcedGiven && opts.normalGiven) {
    throw new UsageError('--forced and --normal cannot be used together');
  }
  if ((opts.record || opts.compare) && opts.forcedGiven) {
    throw new UsageError('--record and --compare work in normal colours only: drop --forced');
  }
  if (opts.record && opts.compare) {
    throw new UsageError('--record and --compare cannot be used together');
  }
  if (opts.record || opts.compare) opts.forced = false;
  return opts;
}

// ---------------------------------------------------------------------------------------------
// The export: its pages and a server for it

async function statOrNull(file) {
  try {
    return await stat(file);
  } catch {
    return null;
  }
}

/** Every directory of the export holding an `index.html`, as `/<path>`, sorted. */
async function findPages(root) {
  const pages = [];
  async function walk(dir, rel) {
    const entries = await readdir(dir, { withFileTypes: true });
    if (entries.some((entry) => entry.isFile() && entry.name === 'index.html')) {
      pages.push(rel === '' ? '/' : `/${rel}`);
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (rel === '' && EXCLUDED_DIRS.has(entry.name)) continue;
      await walk(path.join(dir, entry.name), rel === '' ? entry.name : `${rel}/${entry.name}`);
    }
  }
  await walk(root, '');
  return pages.sort();
}

/** The file to send for a path inside the export, or `null` for a 404. */
async function findFile(rootReal, target) {
  const info = await statOrNull(target);
  let file = null;
  if (info?.isDirectory()) {
    const index = path.join(target, 'index.html');
    if ((await statOrNull(index))?.isFile()) file = index;
  } else if (info?.isFile()) {
    file = target;
  } else if (path.extname(target) === '') {
    const html = `${target}.html`;
    if ((await statOrNull(html))?.isFile()) file = html;
  }
  if (file === null) return null;
  // A link inside the export must not lead out of it.
  const real = await realpath(file);
  return real === rootReal || real.startsWith(rootReal + path.sep) ? real : null;
}

async function serve(rootReal, req, res) {
  let body = null;
  let file = null;
  if (req.method === 'GET' || req.method === 'HEAD') {
    let pathname;
    try {
      pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname;
    } catch {
      pathname = null;
    }
    const target = pathname === null ? null : resolveExportPath(rootReal, pathname);
    file = target === null ? null : await findFile(rootReal, target);
    // Read before writing any header: a header written first cannot become a 404.
    if (file !== null) {
      try {
        body = await readFile(file);
      } catch {
        body = null;
      }
    }
  }
  if (body === null) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  res.writeHead(200, {
    'content-type': CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': body.length,
    'cache-control': 'no-store',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

async function startServer(rootReal) {
  const server = createServer((req, res) => {
    serve(rootReal, req, res).catch(() => {
      if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      res.end();
    });
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { address, port } = server.address();
  return { server, base: `http://${address}:${port}` };
}

// ---------------------------------------------------------------------------------------------
// Recordings

/** Why `--record` cannot write into `dir`, or `null` when it is new or an empty directory. */
async function recordDirProblem(dir) {
  let entries;
  try {
    entries = await readdir(dir);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    if (error.code === 'ENOTDIR') return `${dir} exists and is not a directory`;
    throw error;
  }
  return entries.length > 0
    ? `${dir} already exists and is not empty: record into a new or empty directory`
    : null;
}

/** The entries of a recording's `index.json`, or `null` when it has none that can be read. */
async function readRecordingIndex(dir) {
  let entries;
  try {
    entries = JSON.parse(await readFile(path.join(dir, 'index.json'), 'utf8'));
  } catch {
    return null;
  }
  const valid =
    Array.isArray(entries) &&
    entries.every(
      (entry) =>
        typeof entry?.key === 'string' &&
        typeof entry.page === 'string' &&
        Number.isInteger(entry.n),
    );
  return valid ? entries : null;
}

// ---------------------------------------------------------------------------------------------
// In the page

/**
 * Installs `window.__focusSweep`, the part of the sweep that runs in the page. It is serialised
 * into the page, so it uses nothing from this module.
 */
function installHelpers({ selector, overlaySelector, margin }) {
  const frames = (count) =>
    new Promise((resolve) => {
      const step = (left) => {
        if (left === 0) return resolve();
        // A frame never comes in a page the browser stopped drawing: do not wait forever.
        let done = false;
        const next = () => {
          if (done) return;
          done = true;
          step(left - 1);
        };
        requestAnimationFrame(next);
        setTimeout(next, 250);
      };
      step(count);
    });
  const rectOf = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  };
  const same = (a, b) =>
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.right - b.right) < 0.5 &&
    Math.abs(a.bottom - b.bottom) < 0.5;
  const norm = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
  const classOf = (el) => norm(el.getAttribute('class'));
  const nameOf = (el) => {
    const label = norm(el.getAttribute('aria-label'));
    if (label) return label;
    const ids = el.getAttribute('aria-labelledby');
    if (ids) {
      const text = norm(
        ids
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' '),
      );
      if (text) return text;
    }
    const text = norm(el.textContent);
    if (text) return text.slice(0, 30);
    return norm(el.getAttribute('placeholder'));
  };
  const describe = (el) => ({
    tag: el.tagName.toLowerCase(),
    role: el.getAttribute('role') ?? '',
    name: nameOf(el),
    cls: classOf(el),
  });
  const isCandidate = (el) =>
    el.isConnected &&
    el.tabIndex >= 0 &&
    el.getClientRects().length > 0 &&
    getComputedStyle(el).visibility !== 'hidden';
  const visible = (el) => el.isConnected && el.getClientRects().length > 0;
  const ancestorsOf = (el) => {
    const chain = [];
    for (
      let a = el.parentElement;
      a && a !== document.body && a !== document.documentElement;
      a = a.parentElement
    ) {
      chain.push(a);
    }
    return chain;
  };
  /** The largest spread of a layer of a computed `box-shadow` that is not `inset`. */
  const maxSpread = (shadow) => {
    if (!shadow || shadow === 'none') return 0;
    const layers = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < shadow.length; i++) {
      const c = shadow[i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (c === ',' && depth === 0) {
        layers.push(shadow.slice(start, i));
        start = i + 1;
      }
    }
    layers.push(shadow.slice(start));
    let max = 0;
    for (const layer of layers) {
      if (/\binset\b/.test(layer)) continue;
      let lengths = layer;
      // Drop colour functions, whose arguments are not lengths.
      while (/\([^()]*\)/.test(lengths)) lengths = lengths.replace(/\([^()]*\)/g, '');
      const values = lengths.match(/-?\d*\.?\d+(?:e[+-]?\d+)?px/gi) ?? [];
      if (values.length >= 4) max = Math.max(max, parseFloat(values[3]));
    }
    return max;
  };
  /** The nearest ancestor that hides overflow the element's outline or shadow passes, if any. */
  const clipperOf = (el) => {
    const style = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    let grow = 0;
    if (style.outlineStyle !== 'none') {
      grow = Math.max(
        grow,
        (parseFloat(style.outlineWidth) || 0) + (parseFloat(style.outlineOffset) || 0),
      );
    }
    grow = Math.max(grow, maxSpread(style.boxShadow));
    const grown = {
      left: r.left - grow,
      top: r.top - grow,
      right: r.right + grow,
      bottom: r.bottom + grow,
    };
    for (const a of ancestorsOf(el)) {
      // An SVG element inside an <svg> has no CSS box to measure.
      if (a instanceof SVGElement && a.ownerSVGElement) continue;
      const s = getComputedStyle(a);
      // Overflow does not apply to an inline box or to one that draws no box.
      if (s.display === 'inline' || s.display === 'contents') continue;
      const clipX = s.overflowX !== 'visible';
      const clipY = s.overflowY !== 'visible';
      if (!clipX && !clipY) continue;
      const b = a.getBoundingClientRect();
      const left = b.left + a.clientLeft;
      const top = b.top + a.clientTop;
      const right = left + a.clientWidth;
      const bottom = top + a.clientHeight;
      if (clipX && (grown.left < left - 0.5 || grown.right > right + 0.5)) return a;
      if (clipY && (grown.top < top - 0.5 || grown.bottom > bottom + 0.5)) return a;
    }
    return null;
  };

  window.__focusSweep = {
    shell: false,
    main: [],
    overlays: [],
    overlayItems: [],
    openBefore: new Set(),
    target: null,
    boundEl: null,
    box: null,
    ancestorBox: false,
    rect: null,
    chain: [],
    outlineBefore: [],

    /** Step 6: the candidates of the page, in document order. */
    collect(shell) {
      this.shell = shell;
      this.main = [...document.querySelectorAll(selector)].filter((el) => {
        // Shell mode: everything but what is inside a preview. Otherwise: only what is.
        const excluded = shell
          ? el.parentElement !== null && el.parentElement.closest('.docs-preview') !== null
          : el.closest('.docs-preview') === null;
        return !excluded && isCandidate(el);
      });
      return this.main.map(describe);
    },

    setTarget(kind, index) {
      const item = kind === 'overlay' ? this.overlayItems[index] : { el: this.main[index] };
      if (!item || !item.el || !isCandidate(item.el)) return false;
      this.target = item.el;
      if (kind === 'overlay') this.boundEl = item.overlay;
      else this.boundEl = this.shell ? null : item.el.closest('.docs-preview');
      return true;
    },

    /** Step 7a: the element, or for a control 1px or less, its nearest ancestor of 8×8. */
    pickBox() {
      const el = this.target;
      const r = el.getBoundingClientRect();
      this.box = el;
      this.ancestorBox = false;
      if (r.width <= 1 || r.height <= 1) {
        this.ancestorBox = true;
        let box = el.parentElement;
        while (box) {
          const b = box.getBoundingClientRect();
          if (b.width >= 8 && b.height >= 8) break;
          box = box.parentElement;
        }
        this.box = box ?? document.documentElement;
      }
    },

    /** Steps 7b and 7c: scroll, blur, wait until the box stops moving; the region to shoot. */
    async settle() {
      this.box.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const active = document.activeElement;
      if (active && active !== document.body && typeof active.blur === 'function') active.blur();
      let previous = rectOf(this.box);
      for (let i = 0; i < 30; i++) {
        await frames(2);
        const current = rectOf(this.box);
        if (same(previous, current)) break;
        previous = current;
      }
      this.rect = previous;
      this.chain = ancestorsOf(this.target);
      this.outlineBefore = this.chain.map((a) => getComputedStyle(a).outlineStyle);
      let left = this.rect.left - margin;
      let top = this.rect.top - margin;
      let right = this.rect.right + margin;
      let bottom = this.rect.bottom + margin;
      if (this.boundEl) {
        const b = this.boundEl.getBoundingClientRect();
        left = Math.max(left, b.left);
        top = Math.max(top, b.top);
        right = Math.min(right, b.right);
        bottom = Math.min(bottom, b.bottom);
      }
      left = Math.max(left, 0);
      top = Math.max(top, 0);
      right = Math.min(right, document.documentElement.clientWidth);
      bottom = Math.min(bottom, document.documentElement.clientHeight);
      const x = Math.floor(left);
      const y = Math.floor(top);
      const width = Math.ceil(right) - x;
      const height = Math.ceil(bottom) - y;
      if (width < 1 || height < 1) return null;
      return { x, y, width, height, ancestorBox: this.ancestorBox };
    },

    /** Step 7d: focus the control and see where focus went. */
    async focusTarget() {
      const el = this.target;
      el.focus();
      await frames(1);
      const active = document.activeElement;
      if (active === el) return { state: 'self', moved: !same(rectOf(this.box), this.rect) };
      if (active && el.contains(active)) {
        // A roving group's root handed focus to its current item: measure the item.
        this.target = active;
        active.blur();
        return { state: 'descendant' };
      }
      return { state: 'elsewhere' };
    },

    describeTarget() {
      return describe(this.target);
    },

    /** Step 7f: the class of what clips the focused control, or of what clips its frame. */
    clipCheck() {
      const own = clipperOf(this.target);
      if (own) return { clipped: true, by: classOf(own).slice(0, 70) };
      for (let i = 0; i < this.chain.length; i++) {
        const frame = this.chain[i];
        if (this.outlineBefore[i] !== 'none') continue;
        if (getComputedStyle(frame).outlineStyle === 'none') continue;
        const clipper = clipperOf(frame);
        if (clipper) return { clipped: true, by: classOf(clipper).slice(0, 70) };
      }
      return { clipped: false };
    },

    /** Step 9: focus a preview's button and note the overlays already open. */
    armTrigger(index) {
      const el = this.main[index];
      if (!el || !isCandidate(el) || el.disabled) return null;
      this.openBefore = new Set([...document.querySelectorAll(overlaySelector)].filter(visible));
      el.focus();
      return document.activeElement === el ? describe(el) : null;
    },

    /** The overlays that appeared outside every preview, and their candidates. */
    findOverlays() {
      const found = [...document.querySelectorAll(overlaySelector)].filter(
        (el) => visible(el) && !this.openBefore.has(el) && el.closest('.docs-preview') === null,
      );
      this.overlays = found.filter(
        (el) => !found.some((other) => other !== el && other.contains(el)),
      );
      this.overlayItems = [];
      for (const overlay of this.overlays) {
        for (const el of overlay.querySelectorAll(selector)) {
          if (isCandidate(el)) this.overlayItems.push({ el, overlay });
        }
      }
      return {
        overlays: this.overlays.length,
        items: this.overlayItems.map((item) => describe(item.el)),
      };
    },

    overlaysOpen() {
      return this.overlays.some(visible);
    },
  };
}

// ---------------------------------------------------------------------------------------------
// The sweep

function pageKey(page) {
  return page.replaceAll('/', '_');
}

/** Whether the control was measured inside an overlay a trigger opened (whatever its name). */
function inOverlay(ctx) {
  return ctx.trigger !== undefined;
}

/** ` via "<trigger name>"` for an overlay's control, `#<trigger n>` when the trigger has no name. */
function viaOf(ctx) {
  return inOverlay(ctx) ? ` via "${ctx.via || `#${ctx.trigger}`}"` : '';
}

/** The trigger number of a recorded overlay control's key, or `undefined` for a preview's. */
function triggerOfKey(page, key) {
  const prefix = pageKey(page);
  if (!key.startsWith(prefix)) return undefined;
  const match = /^__via(\d+)__\d+$/.exec(key.slice(prefix.length));
  return match ? Number(match[1]) : undefined;
}

function lineFor(word, ctx, n, control, reason) {
  const why = reason ? ` [${reason}]` : '';
  const role = control.role ? ` role=${control.role}` : '';
  return `${word} ${ctx.page}${viaOf(ctx)} #${n}${why} ${control.tag}${role} "${control.name}" ${control.cls.slice(0, 90)}`.trimEnd();
}

function exemptionFor(control, ctx, mode) {
  return EXEMPT.find(
    (entry) =>
      (entry.page === undefined || entry.page === ctx.page) &&
      (entry.name === undefined || entry.name === control.name) &&
      (entry.roles === undefined || entry.roles.includes(control.role)) &&
      (entry.mode === undefined || entry.mode === mode) &&
      (entry.overlay === undefined || entry.overlay === inOverlay(ctx)),
  );
}

async function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (error) {
    if (error instanceof UsageError) return usageError(error.message);
    throw error;
  }

  if (!(await statOrNull(path.join(opts.out, 'index.html')))?.isFile()) {
    return usageError(
      `${opts.out} holds no index.html: build the docs first (pnpm exec turbo run build --filter=docs-site) or name the export with --out`,
    );
  }
  const rootReal = await realpath(opts.out);
  const allPages = await findPages(rootReal);
  const known = new Set(allPages);
  for (const page of [...(opts.pages ?? []), ...opts.shell]) {
    if (!known.has(page)) return usageError(`the export holds no page ${page}`);
  }

  // The pages to check, each in preview or shell mode.
  const shellSet = new Set(opts.shell);
  const chosen = [];
  const add = (page) => {
    if (!chosen.includes(page)) chosen.push(page);
  };
  if (opts.pages) opts.pages.forEach(add);
  if (opts.prefix !== null) allPages.filter((page) => page.startsWith(opts.prefix)).forEach(add);
  if (!opts.pages && opts.prefix === null && opts.shell.length === 0) allPages.forEach(add);
  opts.shell.forEach(add);
  if (chosen.length === 0) return usageError(`no page of the export starts with ${opts.prefix}`);
  const named = new Set([...(opts.pages ?? []), ...opts.shell]);
  const units = chosen.map((page) => ({
    page,
    shell: shellSet.has(page) || page.startsWith('/demo/'),
  }));

  if (opts.record) {
    // Never write into what is already there: a link planted in it would redirect a write.
    const problem = await recordDirProblem(opts.record);
    if (problem) return usageError(problem);
    await mkdir(opts.record, { recursive: true });
  }
  /** The recording's entries by page, to report the recorded controls this run does not measure. */
  const recordedByPage = new Map();
  if (opts.compare) {
    const index = await readRecordingIndex(opts.compare);
    if (index === null) {
      return usageError(
        `${opts.compare} holds no readable index.json: record into a new directory with --record first`,
      );
    }
    for (const entry of index) {
      if (!recordedByPage.has(entry.page)) recordedByPage.set(entry.page, []);
      recordedByPage.get(entry.page).push(entry);
    }
  }

  const mode = opts.forced ? 'forced' : 'normal';
  const { chromium } = await import('playwright-core');
  const { server, base } = await startServer(rootReal);
  const origin = new URL(base).origin;
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });
    // A service worker's requests would not pass the context's route: allow none.
    const context = await browser.newContext({
      viewport: VIEWPORT,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    let aborted = 0;
    let closedSockets = 0;
    await context.route('**/*', (route) => {
      let local;
      try {
        local = new URL(route.request().url()).origin === origin;
      } catch {
        local = false;
      }
      if (local) return route.continue();
      aborted++;
      return route.abort();
    });
    // WebSockets do not pass the route above. A handler that never connects to the server closes
    // every socket before it reaches any origin (the static export serves none of its own).
    await context.routeWebSocket(
      () => true,
      (ws) => {
        closedSockets++;
        return ws.close().catch(() => {});
      },
    );
    // The docs site starts dark whatever the scheme: set its theme before any of its scripts run.
    await context.addInitScript((theme) => {
      try {
        window.localStorage.setItem('theme', theme);
      } catch {
        // about:blank has no storage.
      }
    }, opts.theme);
    // Close any tab a control opens; only the sweep's own pages stay.
    let opening = false;
    context.on('page', (opened) => {
      if (!opening) opened.close().catch(() => {});
    });
    const newPage = async () => {
      opening = true;
      try {
        return await context.newPage();
      } finally {
        opening = false;
      }
    };
    const helper = await newPage();

    console.log(
      `focus sweep: ${opts.forced ? 'forced' : 'normal'} colours, scheme ${opts.scheme}, theme ${opts.theme}, ${units.length} page${units.length === 1 ? '' : 's'}, ${base}`,
    );

    const totals = {
      checked: 0,
      failed: 0,
      exempt: 0,
      overlays: 0,
      empty: 0,
      changed: 0,
      missing: 0,
      new: 0,
    };
    const recorded = [];
    /** The keys this run measured, to find the recorded controls it did not. */
    const measuredKeys = new Set();
    let namedProblem = false;

    /** Writes a file of the recording; `wx` fails on any path that exists, a symlink included. */
    const writeRecording = async (name, data) => {
      const file = path.join(opts.record, name);
      try {
        await writeFile(file, data, { flag: 'wx' });
      } catch (error) {
        throw new RecordError(`cannot write ${file}: ${error.message}`);
      }
    };

    /** Changed pixels between two PNGs, decoded on a canvas in the browser; -1 when sizes differ. */
    const countChanged = (a, b) =>
      helper.evaluate(
        async ([first, second, delta]) => {
          const decode = async (base64) => {
            const binary = atob(base64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }), {
              colorSpaceConversion: 'none',
              premultiplyAlpha: 'none',
            });
            const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(bitmap, 0, 0);
            return ctx.getImageData(0, 0, bitmap.width, bitmap.height);
          };
          const [x, y] = await Promise.all([decode(first), decode(second)]);
          if (x.width !== y.width || x.height !== y.height) return -1;
          const p = x.data;
          const q = y.data;
          let changed = 0;
          for (let i = 0; i < p.length; i += 4) {
            if (
              Math.abs(p[i] - q[i]) > delta ||
              Math.abs(p[i + 1] - q[i + 1]) > delta ||
              Math.abs(p[i + 2] - q[i + 2]) > delta ||
              Math.abs(p[i + 3] - q[i + 3]) > delta
            ) {
              changed++;
            }
          }
          return changed;
        },
        [a.toString('base64'), b.toString('base64'), CHANNEL_DELTA],
      );
    const isChange = (count) => count < 0 || count >= MIN_CHANGED_PIXELS;

    for (const unit of units) {
      const state = { warned: false, checked: 0, failed: 0, overlays: 0 };
      const warn = (what) => {
        state.warned = true;
        console.log(`WARN ${unit.page} ${what}`);
      };
      const page = await newPage();
      const call = (method, ...args) =>
        page.evaluate(([m, a]) => window.__focusSweep[m](...a), [method, args]);
      const url = `${base}${unit.page === '/' ? '/' : `${unit.page}/`}`;
      const expectedPath = new URL(url).pathname;

      /** Step 5: load the page, let it settle, and press Tab once. */
      const prepare = async () => {
        try {
          await page.goto(url, { waitUntil: 'networkidle', timeout: 30_000 });
        } catch (error) {
          warn(`load (${error.message.split('\n')[0]})`);
        }
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        await page.addStyleTag({ content: NO_MOTION_CSS });
        const has = await page.evaluate(() => ({
          flow: document.querySelector('.react-flow') !== null,
          map: document.querySelector('.maplibregl-map') !== null,
        }));
        if (has.flow) {
          try {
            await page.waitForSelector('.react-flow__node', { timeout: WAIT_LIMIT });
          } catch {
            warn('react-flow nodes');
          }
        }
        if (has.map || unit.page === '/patterns/map') {
          try {
            await page.waitForSelector('.maplibregl-map canvas', { timeout: WAIT_LIMIT });
          } catch {
            warn('map canvas');
          }
        }
        await page.waitForTimeout(500);
        await page.keyboard.press('Tab');
        await page.evaluate(installHelpers, {
          selector: CANDIDATE_SELECTOR,
          overlaySelector: OVERLAY_SELECTOR,
          margin: MARGIN,
        });
        return call('collect', unit.shell);
      };

      /** Whether the page is still the one prepared (no navigation, no reload). */
      const alive = async () => {
        try {
          if (new URL(page.url()).pathname !== expectedPath) return false;
          return await page.evaluate(() => window.__focusSweep !== undefined);
        } catch {
          return false;
        }
      };

      const shot = (region) =>
        page.screenshot({
          clip: { x: region.x, y: region.y, width: region.width, height: region.height },
          caret: 'hide',
          scale: 'css',
          type: 'png',
        });

      /** Step 7, once. */
      const measureOnce = async (kind, index) => {
        if (!(await call('setTarget', kind, index))) return { skipped: true };
        let redirected = false;
        for (;;) {
          await call('pickBox');
          let restarts = 0;
          // Ends in a result, or breaks when focus went to a descendant, which is measured next.
          for (;;) {
            const region = await call('settle');
            if (region === null) return { skipped: true };
            const before = await shot(region);
            const focus = await call('focusTarget');
            if (focus.state === 'descendant') break;
            if (focus.state !== 'self') return { skipped: true };
            if (focus.moved && restarts < 3) {
              restarts++;
              continue;
            }
            const after = await shot(region);
            const control = await call('describeTarget');
            const changed = await countChanged(before, after);
            let reason = null;
            let clippedBy;
            if (!isChange(changed)) {
              reason = region.ancestorBox ? 'hidden-control' : 'no-change';
            } else if (!region.ancestorBox) {
              const clip = await call('clipCheck');
              if (clip.clipped) {
                reason = 'clipped';
                clippedBy = clip.by;
              }
            }
            return { skipped: false, control, reason, clippedBy, shot: after };
          }
          // Follow focus into a descendant once; a second hand-off is not followed.
          if (redirected) return { skipped: true };
          redirected = true;
        }
      };

      /** Steps 7, 8, 10 and 13 for one control. */
      const measure = async (kind, index, n, ctx) => {
        let result = await measureOnce(kind, index);
        if (!result.skipped && result.reason) {
          const again = await measureOnce(kind, index);
          if (!again.skipped) result = again;
        }
        if (result.skipped) return;
        state.checked++;
        const { control, reason, clippedBy } = result;
        if (reason) {
          const exemption = exemptionFor(control, ctx, mode);
          const clip = reason === 'clipped' ? ` clippedBy="${clippedBy}"` : '';
          if (exemption) {
            totals.exempt++;
            console.log(
              `${lineFor('EXEMPT', ctx, n, control, reason)}${clip} (${exemption.reason})`,
            );
          } else {
            state.failed++;
            console.log(`${lineFor('FAIL', ctx, n, control, reason)}${clip}`);
          }
        }
        const key = ctx.trigger
          ? `${pageKey(unit.page)}__via${ctx.trigger}__${n}`
          : `${pageKey(unit.page)}__${n}`;
        if (opts.record) {
          await writeRecording(`${key}.png`, result.shot);
          recorded.push({ key, page: unit.page, n, name: control.name });
        }
        if (opts.compare) {
          measuredKeys.add(key);
          let saved;
          try {
            saved = await readFile(path.join(opts.compare, `${key}.png`));
          } catch {
            saved = null;
          }
          const via = viaOf(ctx);
          if (saved === null) {
            totals.new++;
            console.log(`NEW ${unit.page}${via} #${n} "${control.name}"`);
          } else if (isChange(await countChanged(saved, result.shot))) {
            totals.changed++;
            console.log(
              `CHANGED ${unit.page}${via} #${n} "${control.name}" ${control.cls.slice(0, 90)}`.trimEnd(),
            );
          }
        }
      };

      try {
        await page.emulateMedia({
          forcedColors: opts.forced ? 'active' : 'none',
          colorScheme: opts.scheme,
        });
        let list = await prepare();
        for (let i = 0; i < list.length; i++) {
          await measure('main', i, i + 1, { page: unit.page });
        }

        // Step 9: the overlays the preview's buttons open.
        if (!unit.shell && opts.overlays) {
          for (let i = 0; i < list.length; i++) {
            if (list[i].tag !== 'button') continue;
            const trigger = await call('armTrigger', i);
            if (trigger === null) continue;
            await page.keyboard.press('Enter');
            await page.waitForTimeout(400);
            if (!(await alive())) {
              list = await prepare();
              continue;
            }
            const found = await call('findOverlays');
            if (found.overlays > 0) {
              state.overlays++;
              const ctx = { page: unit.page, via: trigger.name, trigger: i + 1 };
              for (let j = 0; j < found.items.length; j++) {
                await measure('overlay', j, j + 1, ctx);
              }
            }
            await page.keyboard.press('Escape');
            if (found.overlays > 0) await page.waitForTimeout(250);
            if (!(await alive()) || (found.overlays > 0 && (await call('overlaysOpen')))) {
              list = await prepare();
            }
          }
        }
      } catch (error) {
        if (error instanceof RecordError) throw error;
        warn(`error: ${error.message.split('\n')[0]}`);
      } finally {
        await page.close().catch(() => {});
      }

      for (const entry of recordedByPage.get(unit.page) ?? []) {
        if (measuredKeys.has(entry.key)) continue;
        totals.missing++;
        const trigger = triggerOfKey(entry.page, entry.key);
        console.log(`MISSING ${entry.page}${viaOf({ trigger, via: '' })} #${entry.n}`);
      }
      console.log(
        `${unit.page}: ${state.checked} checked, ${state.failed} failed, ${state.overlays} overlays`,
      );
      totals.checked += state.checked;
      totals.failed += state.failed;
      totals.overlays += state.overlays;
      if (state.checked === 0) totals.empty++;
      if (named.has(unit.page) && (state.checked === 0 || state.warned)) {
        namedProblem = true;
        if (state.checked === 0) console.log(`${unit.page} is named but checked no control`);
      }
    }

    console.log(
      `total: ${units.length} page${units.length === 1 ? '' : 's'}, ${totals.checked} checked, ${totals.failed} failed, ${totals.exempt} exempt, ${totals.overlays} overlays, ${totals.empty} page${totals.empty === 1 ? '' : 's'} checked no control`,
    );
    console.log(
      `aborted ${aborted} request${aborted === 1 ? '' : 's'} to other origins, closed ${closedSockets} WebSocket${closedSockets === 1 ? '' : 's'}`,
    );

    if (opts.record) {
      await writeRecording('index.json', `${JSON.stringify(recorded, null, 2)}\n`);
      console.log(`recorded ${recorded.length} controls in ${opts.record}`);
      return 0;
    }
    if (opts.compare) {
      console.log(
        `compared with ${opts.compare}: ${totals.changed} changed, ${totals.missing} missing, ${totals.new} new`,
      );
      return 0;
    }
    if (namedProblem) return 2;
    return totals.failed > 0 ? 1 : 0;
  } finally {
    await browser?.close().catch(() => {});
    server.close();
  }
}

function usageError(message) {
  console.error(`focus-sweep: ${message}\n${USAGE}`);
  return 2;
}

/** Whether node was asked to run this file, also through a symlinked path (macOS `/tmp`). */
function isEntryPoint() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isEntryPoint()) {
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      console.error(
        `focus-sweep: ${error instanceof RecordError ? error.message : (error?.stack ?? error)}`,
      );
      process.exitCode = 2;
    },
  );
}
