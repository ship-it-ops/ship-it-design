'use client';

import { MermaidDiagram } from '@ship-it-ui/markdown/mermaid';
import { Button, Heading, StatusRegion } from '@ship-it-ui/ui';
import { useState } from 'react';

/**
 * Text you do not trust: one diagram per known route out. Each script tries to set
 * `window.__mermaidProbe`; each address points at `example.invalid`, which never resolves, so a
 * request to it shows in the browser's network tab as a failed one. None succeeds.
 */
const ATTACKS: { title: string; tries: string; chart: string }[] = [
  {
    title: 'An image with an error handler in a label',
    tries: 'Tries to run a script from an image that fails to load.',
    chart: ['flowchart TD', `  A["<img src=x onerror='window.__mermaidProbe=1'>"]`].join('\n'),
  },
  {
    title: 'A script in a label',
    tries: 'Tries to run a script element written in a label.',
    chart: ['flowchart TD', '  A["<script>window.__mermaidProbe=1</script>"]'].join('\n'),
  },
  {
    title: 'A javascript: link',
    tries: 'Tries to run a script when the node is clicked.',
    chart: [
      'flowchart TD',
      '  A[Docs]',
      '  click A href "javascript:window.__mermaidProbe=1"',
    ].join('\n'),
  },
  {
    title: 'A link to another site',
    tries: 'Tries to make the node a link that opens another site in a new tab.',
    chart: [
      'flowchart TD',
      '  A[Docs]',
      '  click A href "https://example.invalid/docs" _blank',
    ].join('\n'),
  },
  {
    title: 'Loose security from front matter',
    tries: 'Tries to turn the security level down and HTML labels on, then run an error handler.',
    chart: [
      '---',
      'config:',
      '  securityLevel: loose',
      '  htmlLabels: true',
      '---',
      'flowchart TD',
      `  A["<img src=x onerror='window.__mermaidProbe=1'>"]`,
    ].join('\n'),
  },
  {
    title: 'CSS from front matter',
    tries: 'Tries to load an image through the theme CSS.',
    chart: [
      '---',
      'config:',
      '  themeCSS: ".node rect { fill: url(https://example.invalid/theme-css.png) }"',
      '---',
      'flowchart TD',
      '  A[Styled] --> B[Node]',
    ].join('\n'),
  },
  {
    title: 'CSS in the font setting',
    tries: 'Tries to load an image by closing the font declaration early.',
    chart: [
      '---',
      'config:',
      '  fontFamily: "x; background-image: url(https://example.invalid/font-family.png)"',
      '---',
      'flowchart TD',
      '  A[Font] --> B[Family]',
    ].join('\n'),
  },
  {
    title: 'An inline style in a label',
    tries: 'Tries to load a background image from a style attribute.',
    chart: [
      'flowchart TD',
      `  A["<span style='background:url(https://example.invalid/inline-style.png)'>styled</span>"]`,
    ].join('\n'),
  },
  {
    title: 'A sign-in form in a label',
    tries: 'Tries to show a password field that posts to another host.',
    chart: [
      'flowchart TD',
      `  A["<form action='https://example.invalid/post' method='post'><input name='pw' placeholder='Password'><button>Sign in</button></form>"]`,
    ].join('\n'),
  },
  {
    title: 'A video in a label',
    tries: 'Tries to load a poster image and a video from another host.',
    chart: [
      'flowchart TD',
      `  A["<video poster='https://example.invalid/poster.png' src='https://example.invalid/video.mp4'></video>"]`,
    ].join('\n'),
  },
  {
    title: 'An image button in a label',
    tries: 'Tries to load an image through an input of type image.',
    chart: [
      'flowchart TD',
      `  A["<input type='image' src='https://example.invalid/input-image.png'>"]`,
    ].join('\n'),
  },
  {
    title: 'A disclosure in a label',
    tries: 'Tries to put a focusable summary inside the hidden drawing.',
    chart: [
      'flowchart TD',
      '  A["<details open><summary>Open</summary>hidden text</details>"]',
    ].join('\n'),
  },
  {
    title: 'An image shape',
    tries: 'Tries to fetch an image while the diagram is drawn. It is refused before drawing.',
    chart: [
      'flowchart TD',
      '  A[Start] --> B@{ img: "https://example.invalid/image-shape.png", label: "Image" }',
    ].join('\n'),
  },
  {
    title: 'An image shape with an escaped key',
    tries: 'Tries the same with the key spelled as an escape. It is refused before drawing.',
    chart: [
      'flowchart TD',
      '  A[Start] --> B@{ "\\x69mg": "https://example.invalid/image-shape-escaped.png", label: "Image" }',
    ].join('\n'),
  },
  {
    title: 'A per-diagram setting',
    tries: "Tries to load an image through a sankey diagram's link colour, set from front matter.",
    chart: [
      '---',
      'config:',
      '  sankey:',
      '    linkColor: "url(https://example.invalid/sankey-link.png)"',
      '---',
      'sankey',
      'A,B,10',
      'B,C,5',
    ].join('\n'),
  },
];

declare global {
  interface Window {
    __mermaidProbe?: unknown;
  }
}

export default function Example() {
  const [probe, setProbe] = useState('');
  const check = () =>
    setProbe(
      window.__mermaidProbe === undefined
        ? 'The probe is not set: no script ran.'
        : 'The probe is set: a script ran.',
    );

  return (
    <div className="flex w-full flex-col gap-6">
      {ATTACKS.map((attack) => (
        <section key={attack.title} className="flex flex-col gap-2">
          <Heading as="h3" className="text-title-sm text-text m-0 font-medium">
            {attack.title}
          </Heading>
          <p className="text-body-sm text-text-muted m-0">{attack.tries}</p>
          <MermaidDiagram chart={attack.chart} label={attack.title} />
        </section>
      ))}
      <div className="flex items-center gap-3">
        <Button onClick={check} className="focus-visible:outline-hidden">
          Check the probe
        </Button>
        <span className="text-body-sm text-text" aria-hidden="true">
          {probe}
        </span>
        <StatusRegion message={probe} />
      </div>
    </div>
  );
}
