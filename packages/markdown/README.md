# @ship-it-ui/markdown

`<Markdown>` renders GitHub-flavoured Markdown drawn with the system's tokens. Its text is often written by someone other than the application (a colleague, an AI tool), so it shows raw HTML as text and drops unsafe link and image addresses. `<MarkdownField>` is a write and preview field for Markdown. And, from a second entry, `@ship-it-ui/markdown/mermaid`, `<MermaidDiagram>` draws Mermaid diagrams in the colours of the theme around them, in a sandboxed frame.

## How this fits in

An optional package of the [Ship-It Design System](../../docs/architecture.md), built on `@ship-it-ui/ui`. The parser (`react-markdown` with `remark-gfm`) is inside the package and not part of its API. `Markdown` is a client component in this release.

## Install

```bash
pnpm add @ship-it-ui/markdown
```

Its peers are `@ship-it-ui/ui`, `@ship-it-ui/icons` (the task-list boxes are drawn with `IconGlyph`), `react` and `react-dom` 19, and the optional peer `mermaid`, which only an app that [draws Mermaid diagrams in the page](#drawing-diagrams-in-the-page) needs. Install every `@ship-it-ui/*` package from the same release: each names, as a peer, the exact `@ship-it-ui/ui` version it was built with.

## Compile its classes

In the CSS file where your app sets Tailwind up, after the `ui` stylesheet:

```css
@import '@ship-it-ui/ui/styles/globals.css';
@import '@ship-it-ui/markdown/tailwind.css';
```

It must be a CSS `@import` in the file where Tailwind is set up, after the `ui` stylesheet. Importing the file from JavaScript compiles nothing, and the Markdown, the field and the diagrams then render unstyled without an error.

## Quick start

```tsx
'use client';

import { Markdown, MarkdownField } from '@ship-it-ui/markdown';
import { Field } from '@ship-it-ui/ui';
import { useState } from 'react';

export function ReleaseNotes() {
  const [text, setText] = useState('# Release notes\n\n1. Faster search\n2. A new board');
  return (
    <>
      <Field label="Notes" hint="Markdown: # for a heading, - for a list.">
        <MarkdownField name="notes" value={text} onValueChange={setText} />
      </Field>
      <Markdown>{text}</Markdown>
    </>
  );
}
```

The field's value is submitted with its form whichever tab is shown. Images in the text load by default, so for text written by someone other than the application, such as text from an AI tool, write `<Markdown images={false}>` (see [What is not rendered](#what-is-not-rendered)), or set it once for the whole app with `<MarkdownProvider images={false}>`, which the preview of this field follows too.

## What is not rendered

- **Raw HTML** in the text is shown as text, never run.
- **A link or image address** is kept only if it is relative or uses `http`, `https`, `mailto` or `tel`, so `javascript:` and `data:` links become plain text. A `transformUrl` the caller passes runs first, and the check always runs after it.
- **Images load by default**, lazily, sending no referrer. For text written by someone other than the application, such as text from an AI tool, turn them off with `images={false}`, on a `Markdown` or once for the whole app in a `MarkdownProvider`, which draws each image as a link to it, or allow only your own site's images with `images={isInternalHref}` (from `@ship-it-ui/ui`). A remote image in such text tells its host who read the page, and can carry data out in its address. An image on your own site is still a request: with `isInternalHref` the text can name any address there, and each reader's browser requests it with their cookies (`![x](/sign-out)`), so keep images off if any address on your site does something when it is merely requested. In an app that shows both kinds of text, set the strict `images={false}` in the provider, and turn images on with `<Markdown images>` only where the text is your own. The other way round, a `Markdown` added later for untrusted text would load its images.
- **Links** go through `LinkProvider` from `@ship-it-ui/ui`; a link to another site opens in a new tab. An internal link renders the app's router link, and Next.js's `Link` fetches its target as soon as the link comes into view. For text from others, wrap `Markdown` in a nested `LinkProvider` whose adapter passes `prefetch={false}`:

```tsx
// app/untrusted-markdown.tsx
'use client';

import { Markdown } from '@ship-it-ui/markdown';
import { LinkProvider, type LinkComponentProps } from '@ship-it-ui/ui';
import Link from 'next/link';
import { forwardRef } from 'react';

const NoPrefetchLink = forwardRef<HTMLAnchorElement, LinkComponentProps>((props, ref) => (
  <Link ref={ref} prefetch={false} {...props} />
));
NoPrefetchLink.displayName = 'NoPrefetchLink';

export function UntrustedMarkdown({ text }: { text: string }) {
  return (
    <LinkProvider component={NoPrefetchLink}>
      <Markdown>{text}</Markdown>
    </LinkProvider>
  );
}
```

The nearest `LinkProvider` wins, so the links in that text use this adapter and every other link in your app keeps its own.

## Mermaid diagrams

`@ship-it-ui/markdown/mermaid` draws Mermaid diagrams. A diagram's text is often written by someone other than the person reading it, and Mermaid makes requests from that text while it draws, before the drawing can be cleaned. So each diagram is drawn, by default, in a hidden, sandboxed frame, and only the drawing comes back to the page.

### What the sandbox guarantees

While a diagram is drawn in the sandbox, the browser blocks every request for an image, a style, a font or media made from the diagram's text, to any host. No script is made from the text: Mermaid's own label cleaning removes script elements and event handlers, a `script` element written with `innerHTML` never runs, and the frame's policy runs no inline script and loads scripts only from the site that serves the frame. The frame could navigate itself only if Mermaid's own label cleaning failed; such a navigation carries nothing from your page, the navigated document receives no later diagram's text, and a host policy of `frame-src 'self'` stops it reaching another host.

The frame is an `iframe` sandboxed with `allow-scripts` alone, without `allow-same-origin`, so it has no origin: it cannot reach your page, its cookies or its storage. Its document's own Content-Security-Policy lets scripts load only from your app's own site, which is how the frame loads its own script, and nothing else load but inline styles and `data:` images. The document sends no referrer. The page sends it each diagram's text with the colours of the diagram's area, and reads the SVG it answers as untrusted.

Whichever way a diagram is drawn, in the sandbox or [in the page](#drawing-diagrams-in-the-page):

- Its text cannot run script, or change the security level, theme, colours, CSS, fonts, look, layout, HTML labels or any other Mermaid setting through front matter or `%%{init}%%` directives. Every setting written in the text is ignored, including per-diagram options such as gantt's `displayMode`.
- A label cannot hold an image, a link, an inline style, a nested SVG, a frame or embedded object, a form control, a media element, an image map, a dialog or a disclosure (`details`, `summary`), and no element in it keeps an `id`, a `name`, a `tabindex` or a `popover`. A label keeps its `class`, so it can use the page's CSS classes inside the diagram's box. A `click` line never becomes a working link or callback.
- Text over 50,000 characters is not drawn.
- The SVG is cleaned again before it is put in the page: links become their text; scripts, form controls, media, image maps, dialogs and disclosures are removed; its CSS keeps no call that loads from an address but a `url(#…)` as the value of `fill`, `stroke`, `marker`, `marker-start`, `marker-mid`, `marker-end`, `clip-path`, `mask` or `filter`, which name an element of the drawing, no at-rule but `@keyframes` and `@media`, and no rule that names `:host`, `:host-context`, `::slotted` or `::part`; and no address is kept unless it is a `#` reference on an SVG element that names another element by it (`textPath`, `mpath`, `feImage`, a gradient, `pattern` or `filter`; no `use` element is kept), a `data:` image on an `img` or an `image`, or, drawn in the page with `allowImages`, an image shape's address. A `#` reference anywhere else, such as an `img`'s `src` or a `background-image`, would make the browser request the page itself, so it is removed. The cleaned drawing is written into a shadow root of the diagram's own, so its CSS stays in the drawing and the page's CSS stays out of it.

If you find a way around these protections, report it privately, not in a public issue: use GitHub's [private vulnerability reporting](https://github.com/ship-it-ops/ship-it-design/security/advisories/new) (the repository's Security tab, "Report a vulnerability"), as the repository's security policy asks.

### Set up the sandbox

1. Install the package. The sandbox needs no `mermaid`: the frame carries its own copy of Mermaid, version 12.4.1.

   ```bash
   pnpm add @ship-it-ui/markdown
   ```

2. Copy the frame's files into your app's static folder before every `dev` and every `build`, with the package's command, `ship-it-mermaid-frame <folder>`:

   ```json
   {
     "scripts": {
       "predev": "ship-it-mermaid-frame public/mermaid-frame",
       "dev": "next dev",
       "prebuild": "ship-it-mermaid-frame public/mermaid-frame",
       "build": "next build"
     }
   }
   ```

   It copies `frame.html`, `frame.js` and `THIRD-PARTY-NOTICES.txt`. Copy them on every run, not once: the frame must come from the same build as the installed package, and a frame from another build is refused, so a copy made before an upgrade draws nothing. The copy is build output: add `public/mermaid-frame/` to `.gitignore`. If your package manager does not run `pre` scripts, start `dev` and `build` with the command instead (`ship-it-mermaid-frame public/mermaid-frame && next build`).

3. Wrap the app in `MermaidSandbox`, given the address the copied `frame.html` is served at: `<MermaidSandbox src="/mermaid-frame/frame.html">`. An app served under a base path, on GitHub Pages for example, puts the base path in front (`/my-repo/mermaid-frame/frame.html`). `MermaidSandbox` renders nothing of its own, and makes its frame only when the first diagram under it draws, so a page with no diagram loads nothing.

In a Next.js app with the App Router, render it in the root layout. `MermaidSandbox` is a client component (the entry is marked `'use client'`), so the layout, a server component, can render it around the app. Next.js does not add its `basePath` to an address you write yourself, so add it:

```tsx
// app/layout.tsx
import { MermaidSandbox } from '@ship-it-ui/markdown/mermaid';
import type { ReactNode } from 'react';

// The same value as `basePath` in next.config, if it sets one; '' otherwise.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MermaidSandbox src={`${basePath}/mermaid-frame/frame.html`}>{children}</MermaidSandbox>
      </body>
    </html>
  );
}
```

In a Vite app, wrap the root. Vite serves `public/` at the app's `base`, which `import.meta.env.BASE_URL` holds (`/` unless you set one), and the scripts are the same, with `vite` and `vite build`:

```tsx
// src/main.tsx
import { MermaidSandbox } from '@ship-it-ui/markdown/mermaid';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MermaidSandbox src={`${import.meta.env.BASE_URL}mermaid-frame/frame.html`}>
      <App />
    </MermaidSandbox>
  </StrictMode>,
);
```

### What the host page must allow

When your site sends a Content-Security-Policy:

- **Your pages must allow inline styles**, `style-src 'unsafe-inline'`, because Mermaid's SVG carries a `<style>` element and `style` attributes. A nonce or a hash in `style-src` makes the browser ignore `'unsafe-inline'`, so it must have neither. Drawing in the page needs the same.
- **A policy for the frame's folder**, if your host sends one with the frame's files, applies in the frame as well as the frame's own, so it must allow `script-src 'self'` and `style-src 'unsafe-inline'`. A policy with a nonce or `'strict-dynamic'` blocks the frame's script, which carries no nonce: leave the folder out of it. With Next.js middleware (`proxy.ts` from Next.js 16) that sets such a policy, leave `/mermaid-frame/` out of its `matcher`:

  ```ts
  export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|mermaid-frame/).*)'],
  };
  ```

- **Recommended:** `frame-src 'self'` on your pages, so a frame in them can load only your own site, and `frame-ancestors 'self'` on the frame's folder, so no other site can frame your copy of it.

Whatever policy your pages have:

- **A site that forbids framing**, by sending `frame-ancestors 'none'` or `X-Frame-Options: DENY` with every file, must send `frame-ancestors 'self'` or `X-Frame-Options: SAMEORIGIN` with the frame's folder instead. Otherwise the browser refuses to show the frame in your own pages, and every diagram fails with `'load'`.
- **A site whose static files need a session** must leave the frame's folder out of that check. The sandboxed frame has no origin of its own, so its request for `frame.js` carries no `SameSite` cookie, and a check for one refuses it: every diagram fails with `'load'`, for signed-in readers too. The folder's files are the same for everyone and hold nothing private. The answer is never to add `allow-same-origin` to the frame: that would give the frame your site's origin, and with it your page, its cookies and its storage.

### What changes in the sandbox

- **Size.** `frame.js` is about 1.1 MB gzipped: all of Mermaid and the packages it uses, ELK left out. It is loaded once, with the first diagram a page draws, and then from the browser's cache: each build of the frame has its own addresses (`frame.html?v=<build id>`, `frame.js?v=<build id>`), so they can be cached for a long time, and a cached copy of another build is never asked for.
- **The font.** Mermaid's labels in the sandbox are drawn with the system font (`system-ui`, `-apple-system`, `"Segoe UI"`, Roboto, `sans-serif`), not the page's, which the frame cannot load. The drawing names the same font in the page, so each label fits the box Mermaid measured for it. The colours are still those of the diagram's area.
- **Image shapes do not draw.** The frame blocks an image shape's image (`A@{ img: "…" }`), Mermaid then fails to draw it, and the diagram shows its source as "could not be drawn" (`'draw'`). An actor's icon in a sequence diagram is blocked too, and its actor is drawn without it.
- **No ELK.** The ELK layout is not in the sandbox: `layout="elk"` fails at once with `'draw'` and the detail `'elk-unavailable'`. It needs [`loadMermaid`](#drawing-diagrams-in-the-page).
- **`allowImages` has no effect there.** The text is not checked in the sandbox, the frame blocks what it asks for, and no image shape keeps its address.
- **Licences.** `THIRD-PARTY-NOTICES.txt`, copied beside the frame, lists every package bundled into `frame.js` with the licence each declares and the text of its licence and notice files. On Mermaid 12.4.1 those are MIT, ISC, BSD-3-Clause, Apache-2.0 and the Unlicense, and DOMPurify's MPL-2.0 or Apache-2.0. The ELK layout engine is left out, so none of its code is in the frame. Keep the file with the frame's other two.

### Drawing a diagram

Use it as a fence renderer. Define the `fences` object outside the component, so `Markdown`'s memo holds:

```tsx
import { Markdown } from '@ship-it-ui/markdown';
import { mermaidFence } from '@ship-it-ui/markdown/mermaid';

const fences = { mermaid: mermaidFence };

export function Doc({ text }: { text: string }) {
  return <Markdown fences={fences}>{text}</Markdown>;
}
```

Or render `<MermaidDiagram chart={source} />` directly. Either draws in the sandbox of the nearest `MermaidSandbox`.

`createMermaidFence(options)` makes a fence renderer that gives every diagram the same props, such as `labels` or `fit`. Call it once, outside the component, for the same reason:

```tsx
import { createMermaidFence } from '@ship-it-ui/markdown/mermaid';

const fences = { mermaid: createMermaidFence({ fit: true }) };
```

The options apply to every fence in the text, so `loadMermaid` and `allowImages` belong there only when all the text is trusted.

With `fit`, on `MermaidDiagram` or in those options, a diagram wider than its box shrinks to the box, down to 0.625 of its natural size, where a flowchart's labels are 10px and a Gantt chart's about 6px; in a box narrower than that it scrolls sideways. It is never enlarged. Without `fit`, a diagram keeps its natural size and a wide one scrolls.

The drawing is inert, so nothing in it takes focus and its text cannot be selected or copied: "Show source", under each diagram, holds the text. A diagram that is not drawn shows its source and the reason instead. A new frame has 60 seconds to say it is ready, or the `loadTimeoutMs` given to `MermaidSandbox`, in milliseconds; changing it makes a new frame. It is one limit shared by every diagram waiting for it, and each draw then has 20 seconds of its own. A frame that does not answer a draw in time is removed and the next draw makes a new one, so a draw that never ends holds up the diagrams after it for no more than those 20 seconds.

### When a diagram is not drawn

`onError(reason, detail)` is called once for each failure, after it is shown. It is for counting failures or offering a reload, not a security setting.

- `'setup'`: the sandbox cannot be used. It is the app's set-up that is wrong, not the diagram, and the diagram says "This diagram was not drawn because the diagram sandbox is not set up on this page." It never falls back to drawing in the page.
  - `'no-provider'`: no `MermaidSandbox` is above the diagram. Wrap the part of the app that shows diagrams, a `Markdown` with `mermaidFence` included, in one.
  - `'build-mismatch'`: the frame at `src` is from another build of the package than the page's code. Copy it again with `ship-it-mermaid-frame` from the installed package (the `predev` and `prebuild` scripts above do it on every run), and check that `src` points at that copy. The console names both builds, and no diagram under that `MermaidSandbox` is drawn until the page is loaded with the right copy.
  - No detail: the frame could not be made at all, such as for a `src` that is not a URL. The console names `src` and the error, once.
- `'load'`: the frame did not say it was ready within 60 seconds, or the `loadTimeoutMs` given to `MermaidSandbox`. Every diagram waiting fails at the same moment, and each draws again if the frame says it is ready later. Check, in the browser's network tab and console: that `src` serves `frame.html`, not a 404 page or your app's own page; that `frame.js?v=…` beside it loads; that your page's policy lets it frame your own site (`frame-src 'self'`); that a policy sent with the frame's folder allows `script-src 'self'` and has no nonce or `'strict-dynamic'`; that the folder is not sent with `frame-ancestors 'none'` or `X-Frame-Options: DENY`; and that no session check refuses `frame.js`, which is asked for without your site's `SameSite` cookies (see [What the host page must allow](#what-the-host-page-must-allow)).
- `'parse'`: the text did not parse; `detail` is the first line of the parser's message.
- `'draw'`: the text could not be drawn, or took more than 20 seconds; `detail` is `'elk-unavailable'` for `layout="elk"` in the sandbox.
- `'blocked'`: the text is over 50,000 characters, or, in the page only, the check before drawing refused it.

## Drawing diagrams in the page

`loadMermaid` draws a diagram in the page instead, with your app's own Mermaid. It is for text your app trusts. Install `mermaid` (version 12.4.1 or a later 12.x):

```bash
pnpm add mermaid
```

Define the loader once, at module level, and pass it as `loadMermaid`:

```tsx
import { MermaidDiagram } from '@ship-it-ui/markdown/mermaid';

// Once, outside any component: every diagram given this function shares one load of Mermaid.
const loadMermaid = () => import('mermaid');

export function Architecture({ text }: { text: string }) {
  return <MermaidDiagram chart={text} loadMermaid={loadMermaid} />;
}
```

Only whether `loadMermaid` is given decides where a diagram is drawn; a new function on each render does not draw it again. `mermaidFence` always draws in the sandbox: for fences drawn in the page, when all the text is trusted, use `createMermaidFence({ loadMermaid })`. An app that never passes `loadMermaid` needs neither `mermaid` nor any of its code: the entry imports Mermaid only through the loader.

Mermaid is loaded lazily, in the browser. Loading it has one 20-second limit, shared by every diagram waiting for it, and each draw has a 20-second limit of its own, so a stalled download or draw never leaves diagrams loading for ever. A draw that never settles is not stopped, though: Mermaid runs its own calls one after another and none can be cancelled, so every later diagram drawn in the page waits behind it inside Mermaid, and until the page is loaded again each one fails as "could not be drawn" after its own 20 seconds. Whatever temporary element Mermaid made for that draw stays at the end of `body`.

In the page, nothing blocks the requests Mermaid makes while it draws. So a check reads the text first and refuses text that looks as if it could make one, and `allowImages` turns that check off. No such check can be proven complete (see [The limit, said plainly](#the-limit-said-plainly)): text written by others belongs in the sandbox.

### What a diagram's text cannot do

Drawn in the page, as in the sandbox, a diagram's text cannot run script, change a Mermaid setting, put an image, a link or an inline style in a label, or turn a `click` line into a working link or callback (see [What the sandbox guarantees](#what-the-sandbox-guarantees)). What differs is the requests Mermaid makes while it draws. In the page, a diagram's text cannot load anything from another host through a style or an actor's icon, unless `allowImages` is set, as far as the check and the cleaning described below can tell (see "The limit, said plainly"): the check refuses such text before Mermaid draws, and the drawn SVG is cleaned to keep no `@import`, no `image-set()` or other image function, and no `url()` but a `url(#…)` in a property that takes an element of the drawing. A relative address is let through: it is requested from the page's own host while Mermaid draws, and a redirect there can pass it on.

Some requests are made while Mermaid draws, before the drawn SVG is cleaned, and no Mermaid setting stops them: an image shape (`A@{ img: "…" }`) fetches its image, a sequence diagram's actor icon (`properties Alice: {"icon": "…"}`) is an image too, and a style the text gives an element is put into the page as live CSS while Mermaid draws, so an address in it is fetched at once. Many statements do that: `classDef` (applied with `class` or `:::`), `style`, `linkStyle`, `cssClass`, C4's `UpdateElementStyle` and `UpdateRelStyle`, gantt's `todayMarker`, a sequence diagram's `rect`. So, in the page, a check runs before Mermaid is even loaded. Its style rules are tied to no statement's name. It reads the whole text twice, as it is written and as Mermaid reads it: Mermaid deletes every directive (`%%{init: …}%%`, `%%{wrap}%%`) before it reads a statement, so `u%%{wrap}%%rl(` is `url(` by the time it draws. For styles each of those is also read with its CSS escapes decoded (`\75rl(`, `u\72l(` and `\u\r\l(` are all `url(`). A diagram is not drawn, its source shown with the reason, when any reading holds:

- an image in a shape: an image key (`img:`, quoted or not, so a label that says `img:` too), or shape data (`@{ … }`) together with the word `img` or a backslash anywhere in the text;
- an actor's properties in a sequence diagram: a `properties` statement, or a `details` statement, which reads the same properties from an element of the page. Both are refused whatever they set, because the icon key can be spelled without the letters `icon` in a row (`\u0069con`). A statement is the word, in any case, where a statement can start, then spaces or tabs and a name, with a colon later in that statement;
- a call that could load from another host: `url(`, `src(`, `image(`, `image-set(` or `cross-fade(`, in any case, spaced from its parenthesis or not, and with a prefix such as `-webkit-` too. It is refused when anything from its opening parenthesis to the end of that line holds `//`, a `:` or a backslash; when the call is still open at the end of its line; and when a quote or a `/*` comment stands between its parentheses, even around a relative address (`url("a.png")`);
- an import rule: `@import`, unless a space and a word other than `url` follow it;
- more than 50,000 characters. This is checked before anything else, even with `allowImages`, and in the sandbox too, and reported to `onError` as `'blocked'`. It counts the whole text. The number is Mermaid's default `maxTextSize`, but Mermaid measures the text after removing its front matter, directives and comment lines, so a diagram with many comments can be refused here that Mermaid itself would draw.

It lets through a call that closes on its line with none of these: a node named `url(Home)`, a class method `+url(String) String`, a label that says "Paste the url (full)" or "Uses @import in the build", and a relative address such as `url(a.png)`. A relative address is not what this check stops, and it is not always harmless: while Mermaid draws in the page, the browser requests it from the page's own host (or from the page's `<base>` address, if it sets one), with the reader's cookies, and an address there that redirects elsewhere can pass the request on. A Content-Security-Policy's `img-src` still limits where such a redirect may go. `allowImages` turns off this whole check (images in shapes, actors' icons and addresses in styles): the browser then fetches an image shape's image and an actor's icon, and Mermaid may fetch an address in a style while it draws, so set it only for text you trust. It is the diagram's own setting, off by default, and it does something only with `loadMermaid`: `Markdown`'s `images`, which is on by default, does not reach a diagram, and `mermaidFence` never sets `allowImages`.

#### Text that is refused although it is harmless

The check reads the text, not what it means, so some ordinary diagrams are refused in the page too, and their source is shown:

- a gantt or journey task whose name holds such a call before the task's colon: `Optimise image(s) :a1, 2026-01-01, 3d`, `Choose image (PNG): 3: User`;
- a class method written with typed parameters: `+url(base: string): string`;
- an edge label with a colon after such a call: `A -->|image (PNG): resized| B`;
- a label that quotes an import rule, `A["Avoid @import 'theme.css'"]`, or holds a word that starts with `@import`, such as `@important`;
- an apostrophe between a call's parentheses: `A["image (Bob's)"]`;
- a label that says `img:`, and shape data in a text that holds the word `img` or a backslash;
- a line that starts with the word `properties` or `details`, then another word, and holds a colon further on: a gantt task `Details design :a1, 2026-01-01, 3d`, a quadrant point `Properties panel: [0.3, 0.6]`. A sequence diagram that uses these two statements for what they are for, an actor's CSS class or its menu, is refused as well.

To draw one, reword the text: `Optimise images`, `+url(String base) String`, `A -->|image (PNG), resized| B`, `Design details`. Or draw it in the sandbox, without `loadMermaid`: the text is not checked there. Or, for text you wrote yourself, pass `allowImages`. Never pass it for text written by others: it turns the whole check off.

### The limit, said plainly

Drawing in the page rests on that check. It was checked against a list of known attacks in a real browser on Mermaid 12.4.1, and the drawn SVG is cleaned a second time before it enters the page, which protects the copy in the page but cannot stop a request Mermaid makes while it draws. That is not a promise that no diagram text can make the browser fetch something: Mermaid is large and changes between releases, and a list of known routes cannot prove there are no others. Three reviews each found a route the check before them missed: first a style definition loading from another host; then a C4 style statement that reached another host through a CSS escape; then a sequence diagram's actor icon, and a directive written inside a word, which hid that word from every rule. That is why this is said so plainly, and why a diagram is drawn in the sandbox unless `loadMermaid` is given. The check reads the text with its directives removed, as Mermaid does, but not text that Mermaid itself decodes later, such as Mermaid's entity codes (`#40;`) or an escape its parser collapses; no route through that is known in Mermaid 12.4.1. And a relative address is let through, so a redirect on the page's own host can pass a request on to another host.

Text written by others belongs in the sandbox. If you draw it in the page all the same, a Content-Security-Policy is needed, not optional: send one whose `img-src`, `font-src`, `style-src`, `media-src` and `form-action` list only hosts you trust, and watch its reports when you upgrade `mermaid`.

### Other users of Mermaid in your app

Drawing in the page sets Mermaid's global settings. Mermaid keeps one set of settings for the page, and the entry calls `mermaid.initialize` with its own before every diagram it draws there. Other code in the same app that uses Mermaid finds those settings changed, and a diagram may take wrong colours if that code changes them in between. The second cleaning still cleans the copy put in the page whatever the settings are, but it cannot stop a request Mermaid makes while it draws: if your app draws diagrams written by others in the page, do not call `mermaid.initialize`, `mermaid.run` or `mermaid.render` anywhere else. The sandbox's frame has its own copy of Mermaid, which no code in your page reaches.

## Security updates of the bundled packages

The sandbox's `frame.js` carries its own copies of Mermaid, DOMPurify and the packages they use. Updating `mermaid` or `dompurify` in your app does not change them: they change with a new release of this package, once you copy its frame. `mermaid-frame/build.json` in the installed package lists each one with its version, under `packages`, including those that Mermaid and its dependencies were published with already merged into their own files, so you can check them with a tool of your own.

A weekly check in this repository compares that list with npm's security advisories. When an advisory has a fix, the next release of this package bundles it, and its changelog names the versions. Diagrams drawn in the page use your app's own `mermaid`, which you update yourself.

## Upgrading Mermaid

For the maintainers of this repository. A Mermaid bump arrives in a Dependabot pull request of its own (`.github/dependabot.yml` gives `mermaid` its own group). The frame bundles the version of `mermaid` in this package's `devDependencies`, so a bump rebuilds `frame.js`, gives it a new build id, and rebuilds `THIRD-PARTY-NOTICES.txt` from the packages the new bundle takes code from; the build fails if any of ELK's code is left in `frame.js`, or a bundled package declares no licence, or a package that was published with others merged into its files changed version, or a dependency is declared and never imported. In the last two cases look at what the package merged and record it in `MERGED` in `scripts/build-frame.mjs`. Each merged package needs a folder in `scripts/inlined-licences`, with a `package.json` that holds its name and licence, and its licence files. Diagrams drawn in the page use the app's own `mermaid`, within the peer range. Before merging one:

1. Run `pnpm install --frozen-lockfile` and `pnpm exec turbo run build --filter=docs-site`.
2. Run `pnpm --filter @ship-it-ui/markdown test`, with Google Chrome installed: `scripts/frame.browser.test.ts` draws hostile diagrams in the new frame and checks that no request leaves it, and `src/mermaid/secure-config.test.ts` holds the settings and the check before drawing to the new Mermaid.
3. Run `node apps/docs-site/scripts/mermaid-frame-check.mjs`, which draws the docs' diagrams in the frame in Chrome, under a host's policy.
4. Serve the built site: `cd apps/docs-site/out && python3 -m http.server 4173 --bind 127.0.0.1`.
5. Open `http://127.0.0.1:4173/patterns/mermaid-diagram/` with the browser's network tab open.
6. At the example "Text you do not trust", check that no request goes to any host other than the page's own, then press "Check the probe" and see that the probe is not set.
7. Read `packages/markdown/mermaid-frame/THIRD-PARTY-NOTICES.txt` for a package or a licence that is new.
8. Update the list of bundled packages with `pnpm --filter @ship-it-ui/markdown exec vitest run scripts/build-frame.test.ts -u`, and read what changed in `packages/markdown/scripts/frame-packages.txt`. Run `node packages/markdown/scripts/audit-frame.mjs`, and add a changeset that names the versions of `mermaid` and of any package updated for an advisory.
9. Update the version in the comment beside `SECURE_KEYS` in `packages/markdown/src/mermaid/config.ts`, which holds the settings both ways of drawing use.

A regression found this way is answered by a patch release that narrows the `mermaid` peer range to the versions that pass, before the fix itself.

## Module format

The package is ES modules only, because its parser is. Bundlers handle that as usual. On Node, `import` works, and CommonJS `require('@ship-it-ui/markdown')` works from Node 22.12. Mermaid 12 itself needs Node 22.12 or later.

## Docs

For every prop and live examples:

- [Markdown](https://ship-it-ops.github.io/ship-it-design/patterns/markdown/)
- [MarkdownField](https://ship-it-ops.github.io/ship-it-design/patterns/markdown-field/)
- [MermaidDiagram](https://ship-it-ops.github.io/ship-it-design/patterns/mermaid-diagram/)
