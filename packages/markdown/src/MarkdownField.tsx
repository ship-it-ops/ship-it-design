'use client';

import {
  cn,
  Tab,
  Tabs,
  TabsContent,
  TabsList,
  Textarea,
  useFieldLabelId,
  VisuallyHidden,
  type TextareaProps,
} from '@ship-it-ui/ui';
import {
  forwardRef,
  useCallback,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

import { defaultMarkdownFieldLabels, type MarkdownFieldLabels } from './labels';
import { Markdown } from './Markdown';

type Mode = 'write' | 'preview';

export interface MarkdownFieldProps extends Omit<TextareaProps, 'value' | 'defaultValue'> {
  /** The text, for a controlled field. Pass `onChange` or `onValueChange` with it. */
  value?: string;
  /** The text the field starts with, for an uncontrolled field. A form `reset()` restores it. */
  defaultValue?: string;
  /** Called with the text on every change, beside the native `onChange`. */
  onValueChange?: (value: string) => void;
  /** The textarea's height in lines of text. Defaults to `8`. */
  rows?: number;
  /**
   * Draws the Preview tab from the text, which is never blank here: blank text previews the
   * `empty` label. Defaults to `<Markdown>{value}</Markdown>`, which follows the
   * `MarkdownProvider` around the field and, without one, loads images. Pass your own to give the
   * preview of this one field other settings, such as `fences`, `headingLevel` or
   * `images={false}`.
   */
  renderPreview?: (value: string) => ReactNode;
  /**
   * Replaces any of the component's own words: the two tabs, the name of the tab list after the
   * field's label, and the text the preview shows when there is nothing to preview.
   */
  labels?: Partial<MarkdownFieldLabels>;
}

/** The labels, with each one the caller gave in place of its default. */
function mergeLabels(labels: Partial<MarkdownFieldLabels> | undefined): MarkdownFieldLabels {
  return {
    write: labels?.write ?? defaultMarkdownFieldLabels.write,
    preview: labels?.preview ?? defaultMarkdownFieldLabels.preview,
    mode: labels?.mode ?? defaultMarkdownFieldLabels.mode,
    empty: labels?.empty ?? defaultMarkdownFieldLabels.empty,
  };
}

/**
 * MarkdownField — a textarea for writing Markdown, with a "Write" tab and a "Preview" tab that
 * shows the text rendered. It is one form control: inside a `Field` it takes the field's label,
 * hint and error, and its tab list is named after the field ("Summary write or preview").
 *
 * The textarea stays in the page, hidden, while Preview is shown, so its value is submitted with
 * the form whichever tab is shown, the field's label still points at it, and what was typed is
 * kept. When the browser finds it invalid on submit, the Write tab is shown again, so the
 * browser can show its message. Every `Textarea` prop passes through to the textarea; the `ref`
 * goes to it too, and `className` to the root element.
 *
 * Do not set `maxLength` on a field for long text: a browser drops the keystrokes past it
 * without a message. Let the server's limit be the bound, and show it as the field's error.
 */
export const MarkdownField = forwardRef<HTMLTextAreaElement, MarkdownFieldProps>(
  function MarkdownField(
    {
      value,
      defaultValue,
      onValueChange,
      onChange,
      onInvalid,
      rows = 8,
      renderPreview,
      labels,
      className,
      ...props
    },
    ref,
  ) {
    const words = mergeLabels(labels);
    const [mode, setMode] = useState<Mode>('write');
    // An uncontrolled textarea is read only when Preview is chosen, not mirrored on every key.
    const [uncontrolledText, setUncontrolledText] = useState(defaultValue ?? '');
    const labelId = useFieldLabelId();
    const modeId = useId();

    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const setTextarea = useCallback(
      (node: HTMLTextAreaElement | null) => {
        textareaRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    const text = value ?? uncontrolledText;

    const handleModeChange = (next: string) => {
      if (next === 'preview' && value === undefined) {
        setUncontrolledText(textareaRef.current?.value ?? '');
      }
      setMode(next === 'preview' ? 'preview' : 'write');
    };

    const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
      onChange?.(event);
      onValueChange?.(event.target.value);
    };

    const handleInvalid = (event: FormEvent<HTMLTextAreaElement>) => {
      // A browser cannot show its message on a hidden control, so Write is shown before the
      // event returns to it.
      if (mode !== 'write') flushSync(() => setMode('write'));
      onInvalid?.(event);
    };

    let preview: ReactNode = null;
    if (mode === 'preview') {
      preview =
        text.trim() === '' ? (
          <p className="text-text-muted text-body-sm m-0">{words.empty}</p>
        ) : renderPreview ? (
          renderPreview(text)
        ) : (
          <Markdown>{text}</Markdown>
        );
    }

    return (
      <div className={cn('min-w-0', className)}>
        <Tabs variant="pill" value={mode} onValueChange={handleModeChange} className="gap-2">
          <TabsList
            aria-labelledby={[labelId, modeId].filter(Boolean).join(' ')}
            className="self-start"
          >
            <Tab value="write" className="focus-visible:outline-hidden">
              {words.write}
            </Tab>
            <Tab value="preview" className="focus-visible:outline-hidden">
              {words.preview}
            </Tab>
          </TabsList>
          <VisuallyHidden id={modeId}>{words.mode}</VisuallyHidden>
          {/*
           * Force-mounted, so the textarea stays in the form while Preview is shown. Radix does
           * not hide a force-mounted panel, so `hidden` is passed here, and it makes each panel
           * a tab stop, which here would come before the textarea.
           */}
          <TabsContent value="write" forceMount hidden={mode !== 'write'} tabIndex={-1}>
            <Textarea
              {...props}
              ref={setTextarea}
              rows={rows}
              value={value}
              defaultValue={defaultValue}
              onChange={handleChange}
              onInvalid={handleInvalid}
            />
          </TabsContent>
          <TabsContent value="preview" className="focus-visible:outline-hidden">
            {preview !== null && (
              <div className="border-border bg-panel min-h-[44px] rounded-md border px-3 py-2">
                {preview}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    );
  },
);

MarkdownField.displayName = 'MarkdownField';
