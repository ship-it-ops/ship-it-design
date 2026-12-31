/**
 * The height, side padding and text size of a one-line field, for each `size`.
 * Private to the package: the fields that share it are the same size in a row.
 */
export const FIELD_SIZE_CLASSES = {
  sm: 'h-[var(--field-h-sm)] px-[var(--field-px-sm)] text-[length:var(--field-text-sm)]',
  md: 'h-[var(--field-h-md)] px-[var(--field-px-md)] text-[length:var(--field-text-md)]',
  lg: 'h-[var(--field-h-lg)] px-[var(--field-px-lg)] text-[length:var(--field-text-lg)]',
} as const;

/** The sizes a field comes in. */
export type FieldSize = keyof typeof FIELD_SIZE_CLASSES;
