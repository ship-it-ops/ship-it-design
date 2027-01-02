/**
 * Single source of truth for the docs sidebar.
 *
 * Filesystem order is meaningless — the order here is the order users see.
 * Pages are served directly as `app/(docs)/<slug>/page.mdx` via Next's
 * `pageExtensions: ['ts','tsx','mdx']`, so a route only becomes reachable
 * once an entry is added here AND a matching `page.mdx` exists.
 *
 * To add a page: drop the MDX at `app/(docs)/<section>/<slug>/page.mdx`
 * and add an entry to the matching section below.
 */

import type { GlyphName } from '@ship-it-ui/icons';

export interface NavLeaf {
  title: string;
  /** Slug relative to site root, no leading slash. */
  slug: string;
  badge?: string;
}

export interface NavGroup {
  label: string;
  items: NavLeaf[];
}

export interface NavSection {
  /** Top-level section, becomes the first slug segment. */
  id: string;
  label: string;
  /** Glyph rendered next to the section header in the sidebar. */
  icon?: GlyphName;
  groups: NavGroup[];
}

export const navigation: NavSection[] = [
  {
    id: 'get-started',
    label: 'Get Started',
    icon: 'home',
    groups: [
      {
        label: 'Overview',
        items: [
          { title: 'Introduction', slug: 'get-started/introduction' },
          { title: 'Installation', slug: 'get-started/installation' },
          { title: 'Your first app', slug: 'get-started/first-app' },
          { title: 'Upgrading', slug: 'get-started/upgrading' },
          { title: 'Theming', slug: 'get-started/theming' },
          { title: 'Theme modes', slug: 'get-started/theme-modes' },
          { title: 'Routing', slug: 'get-started/routing' },
          { title: 'Right-to-left', slug: 'get-started/right-to-left' },
          { title: 'Next.js', slug: 'get-started/next' },
        ],
      },
    ],
  },
  {
    id: 'foundations',
    label: 'Foundations',
    icon: 'layer',
    groups: [
      {
        label: 'Tokens',
        items: [
          { title: 'Color', slug: 'foundations/color' },
          { title: 'Typography', slug: 'foundations/typography' },
          { title: 'Spacing', slug: 'foundations/spacing' },
          { title: 'Motion', slug: 'foundations/motion' },
        ],
      },
      {
        label: 'Guidelines',
        items: [
          { title: 'Design Principles', slug: 'foundations/principles' },
          { title: 'Iconography', slug: 'foundations/iconography' },
          { title: 'Layout', slug: 'foundations/layout' },
          { title: 'Accessibility', slug: 'foundations/accessibility' },
          { title: 'Voice & Content', slug: 'foundations/voice-and-content' },
          { title: 'Touch & density', slug: 'foundations/touch', badge: 'mobile' },
        ],
      },
    ],
  },
  {
    id: 'components',
    label: 'Components',
    icon: 'service',
    groups: [
      {
        label: 'Inputs',
        items: [
          { title: 'Button', slug: 'components/button' },
          { title: 'ButtonGroup', slug: 'components/button-group' },
          { title: 'Checkbox', slug: 'components/checkbox' },
          { title: 'FAB', slug: 'components/fab' },
          { title: 'Field', slug: 'components/field' },
          { title: 'IconButton', slug: 'components/icon-button' },
          { title: 'InlineEdit', slug: 'components/inline-edit' },
          { title: 'Input', slug: 'components/input' },
          { title: 'NumberInput', slug: 'components/number-input' },
          { title: 'OTP', slug: 'components/otp' },
          { title: 'PasswordInput', slug: 'components/password-input' },
          { title: 'Radio', slug: 'components/radio' },
          { title: 'SearchInput', slug: 'components/search-input' },
          { title: 'SegmentedControl', slug: 'components/segmented-control' },
          { title: 'Select', slug: 'components/select' },
          { title: 'Slider', slug: 'components/slider' },
          { title: 'SplitButton', slug: 'components/split-button' },
          { title: 'Switch', slug: 'components/switch' },
          { title: 'Textarea', slug: 'components/textarea' },
          { title: 'ThemeModeControl', slug: 'components/theme-mode-control' },
        ],
      },
      {
        label: 'Display',
        items: [
          { title: 'Accordion', slug: 'components/accordion' },
          { title: 'Avatar', slug: 'components/avatar' },
          { title: 'Badge', slug: 'components/badge' },
          { title: 'Card', slug: 'components/card' },
          { title: 'Chip', slug: 'components/chip' },
          { title: 'CodeBlock', slug: 'components/code-block' },
          { title: 'CopyButton', slug: 'components/copy-button' },
          { title: 'DescriptionList', slug: 'components/description-list' },
          { title: 'Kbd', slug: 'components/kbd' },
          { title: 'Rating', slug: 'components/rating' },
          { title: 'ScrollArea', slug: 'components/scroll-area' },
          { title: 'Skeleton', slug: 'components/skeleton' },
          { title: 'StatusDot', slug: 'components/status-dot' },
          { title: 'StatusRegion', slug: 'components/status-region' },
          { title: 'Tag', slug: 'components/tag' },
          { title: 'TextLink', slug: 'components/text-link' },
        ],
      },
      {
        label: 'Overlays',
        items: [
          { title: 'ContextMenu', slug: 'components/context-menu' },
          { title: 'Dialog', slug: 'components/dialog' },
          { title: 'DropdownMenu', slug: 'components/dropdown-menu' },
          { title: 'HoverCard', slug: 'components/hover-card' },
          { title: 'Popover', slug: 'components/popover' },
          { title: 'Toast', slug: 'components/toast' },
          { title: 'Tooltip', slug: 'components/tooltip' },
        ],
      },
    ],
  },
  {
    id: 'patterns',
    label: 'Patterns',
    icon: 'graph',
    groups: [
      {
        label: 'Navigation',
        items: [
          { title: 'Breadcrumbs', slug: 'patterns/breadcrumbs' },
          { title: 'CommandPalette', slug: 'patterns/command-palette' },
          { title: 'Dots', slug: 'patterns/dots' },
          { title: 'Pagination', slug: 'patterns/pagination' },
          { title: 'SectionNav', slug: 'patterns/section-nav' },
          { title: 'SkipLink', slug: 'patterns/skip-link' },
          { title: 'Stepper', slug: 'patterns/stepper' },
          { title: 'Tabs', slug: 'patterns/tabs' },
        ],
      },
      {
        label: 'Forms',
        items: [
          { title: 'Combobox', slug: 'patterns/combobox' },
          { title: 'DatePicker', slug: 'patterns/date-picker' },
          { title: 'DateRangePicker', slug: 'patterns/date-range-picker' },
          { title: 'Dropzone', slug: 'patterns/dropzone' },
          { title: 'FileChip', slug: 'patterns/file-chip' },
          { title: 'FilterBar', slug: 'patterns/filter-bar' },
          { title: 'FilterPanel', slug: 'patterns/filter-panel' },
          { title: 'FormDrawer', slug: 'patterns/form-drawer' },
          { title: 'PhoneInput', slug: 'patterns/phone-input' },
        ],
      },
      {
        label: 'Feedback',
        items: [
          { title: 'Alert', slug: 'patterns/alert' },
          { title: 'Banner', slug: 'patterns/banner' },
          { title: 'DataState', slug: 'patterns/data-state' },
          { title: 'EmptyState', slug: 'patterns/empty-state' },
          { title: 'ErrorState', slug: 'patterns/error-state' },
          { title: 'HealthScore', slug: 'patterns/health-score' },
          { title: 'LoadingState', slug: 'patterns/loading-state' },
          { title: 'Progress', slug: 'patterns/progress' },
          { title: 'RadialProgress', slug: 'patterns/radial-progress' },
          { title: 'Spinner', slug: 'patterns/spinner' },
        ],
      },
      {
        label: 'Data',
        items: [
          { title: 'ActivityTimeline', slug: 'patterns/activity-timeline' },
          { title: 'ComparisonTable', slug: 'patterns/comparison-table' },
          { title: 'DataTable', slug: 'patterns/data-table' },
          { title: 'RecordCard', slug: 'patterns/record-card' },
          { title: 'RecordRow', slug: 'patterns/record-row' },
          { title: 'Timeline', slug: 'patterns/timeline' },
          { title: 'Tree', slug: 'patterns/tree' },
        ],
      },
      {
        label: 'Drag and drop',
        items: [
          { title: 'SortableList', slug: 'patterns/sortable-list' },
          { title: 'Board', slug: 'patterns/board' },
        ],
      },
      {
        label: 'Content',
        items: [
          { title: 'Markdown', slug: 'patterns/markdown' },
          { title: 'MarkdownField', slug: 'patterns/markdown-field' },
          { title: 'MermaidDiagram', slug: 'patterns/mermaid-diagram' },
        ],
      },
      {
        label: 'Layout',
        items: [
          { title: 'AppShell', slug: 'patterns/app-shell' },
          { title: 'Menubar', slug: 'patterns/menubar' },
          { title: 'NavBar', slug: 'patterns/nav-bar' },
          { title: 'PageContainer', slug: 'patterns/page-container' },
          { title: 'PageHeader', slug: 'patterns/page-header' },
          { title: 'Sidebar', slug: 'patterns/sidebar' },
          { title: 'Topbar', slug: 'patterns/topbar' },
        ],
      },
      {
        label: 'Media',
        items: [
          { title: 'Carousel', slug: 'patterns/carousel' },
          { title: 'Lightbox', slug: 'patterns/lightbox' },
        ],
      },
      {
        label: 'Marketplace',
        items: [
          { title: 'ListingCard', slug: 'patterns/listing-card' },
          { title: 'ListingDetail', slug: 'patterns/listing-detail' },
          { title: 'PriceBreakdown', slug: 'patterns/price-breakdown' },
          { title: 'ReviewCard', slug: 'patterns/review-card' },
        ],
      },
      {
        label: 'Geo',
        items: [{ title: 'Map', slug: 'patterns/map' }],
      },
      {
        label: 'Charts',
        items: [{ title: 'Sparkline', slug: 'patterns/sparkline' }],
      },
      {
        label: 'Onboarding',
        items: [
          { title: 'OnboardingChecklist', slug: 'patterns/onboarding-checklist' },
          { title: 'WizardDialog', slug: 'patterns/wizard-dialog' },
        ],
      },
      {
        label: 'Mobile',
        items: [
          { title: 'LargeTitle', slug: 'patterns/large-title', badge: 'mobile' },
          { title: 'PullToRefresh', slug: 'patterns/pull-to-refresh', badge: 'mobile' },
          { title: 'TabBar', slug: 'patterns/tab-bar', badge: 'mobile' },
        ],
      },
    ],
  },
  {
    id: 'shipit',
    label: 'ShipIt',
    icon: 'sparkle',
    groups: [
      {
        label: 'AI',
        items: [
          { title: 'AskBar', slug: 'shipit/ask-bar' },
          { title: 'Citation', slug: 'shipit/citation' },
          { title: 'ConfidenceIndicator', slug: 'shipit/confidence-indicator' },
          { title: 'CopilotMessage', slug: 'shipit/copilot-message' },
          { title: 'ReasoningBlock', slug: 'shipit/reasoning-block' },
          { title: 'SuggestionChip', slug: 'shipit/suggestion-chip' },
          { title: 'ToolCallCard', slug: 'shipit/tool-call-card' },
        ],
      },
      {
        label: 'Entity',
        items: [
          { title: 'EntityBadge', slug: 'shipit/entity-badge' },
          { title: 'EntityCard', slug: 'shipit/entity-card' },
          { title: 'EntityListRow', slug: 'shipit/entity-list-row' },
        ],
      },
      {
        label: 'Graph',
        items: [
          { title: 'GraphEdge', slug: 'shipit/graph-edge' },
          { title: 'GraphInspector', slug: 'shipit/graph-inspector' },
          { title: 'GraphLegend', slug: 'shipit/graph-legend' },
          { title: 'GraphMinimap', slug: 'shipit/graph-minimap' },
          { title: 'GraphNode', slug: 'shipit/graph-node' },
          { title: 'PathOverlay', slug: 'shipit/path-overlay' },
        ],
      },
      {
        label: 'Marketing',
        items: [
          { title: 'CTAStrip', slug: 'shipit/ctastrip' },
          { title: 'FeatureGrid', slug: 'shipit/feature-grid' },
          { title: 'Footer', slug: 'shipit/footer' },
          { title: 'Hero', slug: 'shipit/hero' },
          { title: 'PricingCard', slug: 'shipit/pricing-card' },
          { title: 'Testimonial', slug: 'shipit/testimonial' },
        ],
      },
      {
        label: 'Data',
        items: [
          { title: 'ConnectorCard', slug: 'shipit/connector-card' },
          { title: 'EntityTable', slug: 'shipit/entity-table' },
        ],
      },
      {
        label: 'Notifications',
        items: [{ title: 'NotifRow', slug: 'shipit/notif-row', badge: 'mobile' }],
      },
    ],
  },
  {
    id: 'mobile',
    label: 'Mobile',
    icon: 'home',
    groups: [
      {
        label: 'Showcase',
        items: [{ title: 'Screen showcase', slug: 'mobile/showcase' }],
      },
    ],
  },
  {
    id: 'graph',
    label: 'Graph',
    icon: 'graph',
    groups: [
      {
        label: 'Engines',
        items: [
          { title: 'Cytoscape adapter', slug: 'graph/cytoscape' },
          { title: 'Graph editor canvas', slug: 'graph/editor' },
        ],
      },
    ],
  },
];

/** Flatten to an ordered list of leafs (used by Pager and Search). */
export function flatNav(): NavLeaf[] {
  return navigation.flatMap((s) => s.groups.flatMap((g) => g.items));
}

/** Resolve a slug to its leaf entry, or undefined. */
export function findLeaf(slug: string): NavLeaf | undefined {
  return flatNav().find((l) => l.slug === slug);
}

/** Find prev/next neighbors for the Pager. */
export function neighbors(slug: string): { prev?: NavLeaf; next?: NavLeaf } {
  const flat = flatNav();
  const i = flat.findIndex((l) => l.slug === slug);
  if (i === -1) return {};
  return { prev: flat[i - 1], next: flat[i + 1] };
}
