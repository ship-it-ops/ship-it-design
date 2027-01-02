/**
 * Public API for @ship-it-ui/ui.
 *
 * Add new components here as they're built. Keep exports alphabetical within each
 * category so the barrel stays scannable.
 */

// Utilities
export { cn } from './utils/cn';
export type { ClassValue } from './utils/cn';
export { JsonLd, type JsonLdProps } from './utils/JsonLd';
export { nodeToString, toIsoString } from './utils/structuredData';
export { Heading, type HeadingLevel, type HeadingProps } from './utils/Heading';
export { DateTime, type DateTimeProps } from './utils/DateTime';

// Hooks
export * from './hooks';

// Theme
export type {
  ThemeController,
  ThemeControllerOptions,
  ThemeMode,
  ThemeSnapshot,
  ThemeStorage,
} from './theme';
export * from './components/ThemeScript';

// Default words
export * from './components/LabelsProvider';

// Reading direction
export * from './components/DirectionProvider';

// Components — inputs
export * from './components/Button';
export * from './components/Checkbox';
export * from './components/Field';
export * from './components/InlineEdit';
export * from './components/Input';
export * from './components/NumberInput';
export * from './components/OTP';
export * from './components/Radio';
export * from './components/SegmentedControl';
export * from './components/Select';
export * from './components/Slider';
export * from './components/SwatchGroup';
export * from './components/Switch';
export * from './components/Textarea';
export * from './components/ThemeModeControl';

// Components — display
export * from './components/Accordion';
export * from './components/Avatar';
export * from './components/Badge';
export * from './components/Card';
export * from './components/Chip';
export * from './components/CodeBlock';
export * from './components/CopyButton';
export * from './components/DescriptionList';
export * from './components/Kbd';
export * from './components/Rating';
export * from './components/ScrollArea';
export * from './components/Skeleton';
export * from './components/StatusDot';
export * from './components/StatusRegion';
export * from './components/Tag';
export * from './components/VisuallyHidden';

// Components — navigation
export * from './components/BackLink';
export * from './components/LinkProvider';
export * from './components/TextLink';

// Components — overlays
export * from './components/ContextMenu';
export * from './components/Dialog';
export * from './components/DropdownMenu';
export * from './components/HoverCard';
export * from './components/Popover';
export * from './components/Toast';
export * from './components/Tooltip';

// Components — patterns
export * from './patterns/Alert';
export * from './patterns/AppShell';
export * from './patterns/Banner';
export * from './patterns/Breadcrumbs';
export * from './patterns/Carousel';
export * from './patterns/Combobox';
export * from './patterns/CommandPalette';
export * from './patterns/ComparisonTable';
export * from './patterns/DataState';
export * from './patterns/DataTable';
export * from './patterns/DatePicker';
export * from './patterns/DateRangePicker';
export * from './patterns/Lightbox';
export * from './patterns/ListingCard';
export * from './patterns/ListingDetail';
export * from './patterns/PhoneInput';
export * from './patterns/PriceBreakdown';
export * from './patterns/ReviewCard';
export * from './patterns/Dots';
export * from './patterns/Dropzone';
export * from './patterns/EmptyState';
export * from './patterns/ErrorState';
export * from './patterns/FieldBundles';
export * from './patterns/FileChip';
export * from './patterns/FilterBar';
export * from './patterns/FilterPanel';
export * from './patterns/FormDrawer';
export * from './patterns/HealthScore';
export * from './patterns/LargeTitle';
export * from './patterns/LoadingState';
export * from './patterns/Menubar';
export * from './patterns/NavBar';
export * from './patterns/OnboardingChecklist';
export * from './patterns/PageContainer';
export * from './patterns/PageHeader';
export * from './patterns/Pagination';
export * from './patterns/Progress';
export * from './patterns/PullToRefresh';
export * from './patterns/RadialProgress';
export * from './patterns/RecordCard';
export * from './patterns/RecordRow';
export * from './patterns/SectionNav';
export * from './patterns/Sidebar';
export * from './patterns/SkipLink';
export * from './patterns/Sparkline';
export * from './patterns/Spinner';
export * from './patterns/Stepper';
export * from './patterns/TabBar';
export * from './patterns/Tabs';
export * from './patterns/Timeline';
export * from './patterns/Topbar';
export * from './patterns/Tree';
export * from './patterns/WizardDialog';
