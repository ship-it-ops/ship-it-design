'use client';

import {
  forwardRef,
  useCallback,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { directionOf, FLIP_IN_RTL } from '../../utils/direction';

/**
 * Tree — recursive expandable list. Pass a nested `items` tree; the component
 * handles expand/collapse and selection state. Both can be uncontrolled
 * (`defaultExpanded` / `defaultValue`) or controlled (`expanded` / `value` +
 * change callbacks).
 *
 * Implements the WAI-ARIA tree pattern with roving tabindex and the standard
 * keyboard model (Up/Down/Left/Right/Home/End/Enter/Space). Left and Right
 * follow the direction the tree is drawn in: in right-to-left, Left opens a
 * branch and Right closes it.
 */

const EMPTY_SET: ReadonlySet<string> = new Set();

export interface TreeItem {
  id: string;
  label: ReactNode;
  /** Leading glyph or icon node. */
  icon?: ReactNode;
  /** Trailing badge / hint. */
  trailing?: ReactNode;
  children?: ReadonlyArray<TreeItem>;
}

export interface TreeProps extends Omit<HTMLAttributes<HTMLUListElement>, 'onSelect'> {
  /** Tree data. */
  items: ReadonlyArray<TreeItem>;
  /** Controlled set of expanded node ids. */
  expanded?: ReadonlySet<string>;
  /** Default expanded ids (uncontrolled). */
  defaultExpanded?: ReadonlyArray<string>;
  /** Fires with the new expanded set whenever a node toggles. */
  onExpandedChange?: (expanded: ReadonlySet<string>) => void;
  /** Controlled selected node id. */
  value?: string;
  /** Default selected (uncontrolled). */
  defaultValue?: string;
  /** Fires with the selected node id. */
  onValueChange?: (id: string) => void;
}

interface FlatItem {
  id: string;
  level: number;
  hasChildren: boolean;
  parentId: string | null;
}

function flattenVisible(
  items: ReadonlyArray<TreeItem>,
  expanded: ReadonlySet<string>,
  level: number,
  parentId: string | null,
  out: FlatItem[],
): void {
  for (const item of items) {
    const hasChildren = !!item.children && item.children.length > 0;
    out.push({ id: item.id, level, hasChildren, parentId });
    if (hasChildren && expanded.has(item.id)) {
      flattenVisible(item.children ?? [], expanded, level + 1, item.id, out);
    }
  }
}

export const Tree = forwardRef<HTMLUListElement, TreeProps>(function Tree(
  {
    items,
    expanded: expandedProp,
    defaultExpanded,
    onExpandedChange,
    value: valueProp,
    defaultValue,
    onValueChange,
    className,
    onKeyDown,
    ...props
  },
  ref,
) {
  const [expanded, setExpanded] = useControllableState<ReadonlySet<string>>({
    value: expandedProp,
    defaultValue: defaultExpanded ? new Set(defaultExpanded) : undefined,
    onChange: onExpandedChange,
  });

  const [value, setValue] = useControllableState<string>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });

  const expandedSet = expanded ?? EMPTY_SET;

  const flatVisible = useMemo<FlatItem[]>(() => {
    const out: FlatItem[] = [];
    flattenVisible(items, expandedSet, 1, null, out);
    return out;
  }, [items, expandedSet]);

  // Roving tabindex: track which item is the focus target.
  const [activeId, setActiveId] = useState<string | null>(null);

  // If activeId is no longer visible (parent collapsed), clear it. Done during
  // render rather than in an effect — the React-docs-sanctioned "adjusting
  // state on prop change" pattern; eslint-plugin-react-hooks v7's
  // `set-state-in-effect` rule (rightly) flags the effect form.
  if (activeId && !flatVisible.some((f) => f.id === activeId)) {
    setActiveId(null);
  }

  // The "tab stop" is: explicit activeId if visible, else the selected value if
  // visible, else the first visible item.
  const tabStopId = useMemo<string | null>(() => {
    if (activeId && flatVisible.some((f) => f.id === activeId)) return activeId;
    if (value && flatVisible.some((f) => f.id === value)) return value;
    return flatVisible[0]?.id ?? null;
  }, [activeId, flatVisible, value]);

  const listRef = useRef<HTMLUListElement | null>(null);
  const setRefs = useCallback(
    (node: HTMLUListElement | null) => {
      listRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLUListElement | null>).current = node;
    },
    [ref],
  );

  const focusItem = useCallback((id: string) => {
    const root = listRef.current;
    if (!root) return;
    // Compared one by one: an id in a selector needs `CSS.escape`, which some test DOMs lack.
    const rows = root.querySelectorAll<HTMLElement>('[data-treeitem-id]');
    Array.from(rows)
      .find((row) => row.dataset.treeitemId === id)
      ?.focus();
  }, []);

  const moveActive = useCallback(
    (id: string) => {
      // flushSync commits the activeId state update inline so the new tab-stop
      // element is in the DOM before we focus it. The previous approach used
      // `queueMicrotask` to defer focus past the render, but the microtask
      // resolved outside React's act() scope in tests — the focus event then
      // fired `setActiveId` outside act and tripped a warning.
      flushSync(() => setActiveId(id));
      focusItem(id);
    },
    [focusItem],
  );

  const toggle = useCallback(
    (id: string) => {
      setExpanded((prev) => {
        const next = new Set(prev ?? EMPTY_SET);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [setExpanded],
  );

  const expand = useCallback(
    (id: string) => {
      setExpanded((prev) => {
        const base = prev ?? EMPTY_SET;
        if (base.has(id)) return base;
        const next = new Set(base);
        next.add(id);
        return next;
      });
    },
    [setExpanded],
  );

  const collapse = useCallback(
    (id: string) => {
      setExpanded((prev) => {
        const base = prev ?? EMPTY_SET;
        if (!base.has(id)) return base;
        const next = new Set(base);
        next.delete(id);
        return next;
      });
    },
    [setExpanded],
  );

  const selectItem = useCallback(
    (id: string) => {
      setValue(id);
    },
    [setValue],
  );

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLUListElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented) return;
      if (flatVisible.length === 0) return;

      const currentId = tabStopId;
      const currentIndex = currentId ? flatVisible.findIndex((f) => f.id === currentId) : -1;
      const current = currentIndex >= 0 ? flatVisible[currentIndex] : undefined;

      // A right-to-left tree is drawn mirrored, so its Left and Right arrows
      // swap. The cases below are written for left-to-right.
      let key = e.key;
      if (directionOf(e.currentTarget) === 'rtl') {
        if (key === 'ArrowLeft') key = 'ArrowRight';
        else if (key === 'ArrowRight') key = 'ArrowLeft';
      }

      switch (key) {
        case 'ArrowDown': {
          e.preventDefault();
          const next = flatVisible[Math.min(flatVisible.length - 1, currentIndex + 1)];
          if (next) moveActive(next.id);
          break;
        }
        case 'ArrowUp': {
          e.preventDefault();
          const prev = flatVisible[Math.max(0, currentIndex - 1)];
          if (prev) moveActive(prev.id);
          break;
        }
        case 'ArrowRight': {
          if (!current) return;
          e.preventDefault();
          if (current.hasChildren) {
            if (!expandedSet.has(current.id)) {
              expand(current.id);
            } else {
              // Move to first child (the next item in the flat visible list).
              const child = flatVisible[currentIndex + 1];
              if (child && child.parentId === current.id) moveActive(child.id);
            }
          }
          break;
        }
        case 'ArrowLeft': {
          if (!current) return;
          e.preventDefault();
          if (current.hasChildren && expandedSet.has(current.id)) {
            collapse(current.id);
          } else if (current.parentId) {
            moveActive(current.parentId);
          }
          break;
        }
        case 'Home': {
          e.preventDefault();
          const first = flatVisible[0];
          if (first) moveActive(first.id);
          break;
        }
        case 'End': {
          e.preventDefault();
          const last = flatVisible[flatVisible.length - 1];
          if (last) moveActive(last.id);
          break;
        }
        case 'Enter':
        case ' ': {
          if (!current) return;
          e.preventDefault();
          selectItem(current.id);
          if (current.hasChildren) toggle(current.id);
          break;
        }
        default:
          break;
      }
    },
    [
      collapse,
      expand,
      expandedSet,
      flatVisible,
      moveActive,
      onKeyDown,
      selectItem,
      tabStopId,
      toggle,
    ],
  );

  return (
    <ul
      ref={setRefs}
      role="tree"
      className={cn('text-body-sm flex flex-col gap-px', className)}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {items.map((item) => (
        <TreeItemRow
          key={item.id}
          item={item}
          level={1}
          expanded={expandedSet}
          selected={value}
          tabStopId={tabStopId}
          onFocusItem={setActiveId}
          onActivate={(id) => {
            setActiveId(id);
            selectItem(id);
          }}
          onToggle={toggle}
        />
      ))}
    </ul>
  );
});

Tree.displayName = 'Tree';

interface TreeItemRowProps {
  item: TreeItem;
  level: number;
  expanded: ReadonlySet<string>;
  selected: string | undefined;
  tabStopId: string | null;
  onFocusItem: (id: string) => void;
  onActivate: (id: string) => void;
  onToggle: (id: string) => void;
}

function TreeItemRow({
  item,
  level,
  expanded,
  selected,
  tabStopId,
  onFocusItem,
  onActivate,
  onToggle,
}: TreeItemRowProps) {
  const hasChildren = !!item.children && item.children.length > 0;
  const isExpanded = hasChildren && expanded.has(item.id);
  const isSelected = selected === item.id;
  const isTabStop = tabStopId === item.id;

  return (
    <li role="none">
      {/* Keyboard activation lives on the parent <ul> via the APG roving-tabindex
          model, so this row's onClick has no per-element keydown handler. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
      <div
        role="treeitem"
        data-treeitem-id={item.id}
        aria-level={level}
        aria-expanded={hasChildren ? isExpanded : undefined}
        aria-selected={isSelected}
        tabIndex={isTabStop ? 0 : -1}
        onFocus={(e) => {
          if (e.target === e.currentTarget) onFocusItem(item.id);
        }}
        onClick={() => {
          onActivate(item.id);
          if (hasChildren) onToggle(item.id);
        }}
        style={{ paddingInlineStart: 4 + (level - 1) * 16 }}
        className={cn(
          'flex cursor-pointer items-center gap-[6px] rounded-xs py-[5px] pe-2 outline-none',
          // The ring is a shadow, which forced colours drop; the outline shows focus there.
          'focus-visible:ring-focus-ring focus-visible:ring-[3px] focus-visible:outline-hidden focus-visible:-outline-offset-2',
          isSelected ? 'bg-accent-dim text-accent-text' : 'text-text hover:bg-panel-2',
        )}
      >
        {/* The closed marker points the way the branch opens, so it is mirrored
            in right-to-left. The span is a grid box, which a transform applies to. */}
        <span
          aria-hidden
          className={cn('text-text-dim grid w-3 place-items-center text-[10px]', FLIP_IN_RTL)}
        >
          {hasChildren ? (isExpanded ? '▾' : '▸') : ''}
        </span>
        {item.icon && (
          <span aria-hidden className="text-[12px] opacity-80">
            {item.icon}
          </span>
        )}
        {/* Forced colours drop the selected background. Focus shows in that
            mode as the row's outline (`focus-visible:outline-hidden`), so
            selection underlines the label instead: it looks unlike focus and
            leaves the outline free for it. */}
        <span className={cn('flex-1 truncate', isSelected && 'forced-colors:underline')}>
          {item.label}
        </span>
        {item.trailing}
      </div>
      {hasChildren && isExpanded && (
        <ul role="group" className="flex flex-col gap-px">
          {(item.children ?? []).map((child) => (
            <TreeItemRow
              key={child.id}
              item={child}
              level={level + 1}
              expanded={expanded}
              selected={selected}
              tabStopId={tabStopId}
              onFocusItem={onFocusItem}
              onActivate={onActivate}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
