import type { ZodType, ZodError } from 'zod';

// ---------------------------------------------------------------------------
// Field-level types
// ---------------------------------------------------------------------------

/**
 * A single field-level validator.
 * Returns an error message string, or `undefined` / `null` if valid.
 */
export type ValidatorFn<TValue = unknown> = (
  value: TValue,
  values: Record<string, unknown>,
) => string | undefined | null;

/**
 * Map of field paths to validator functions.
 */
export type ValidatorsMap<T extends Record<string, unknown>> = Partial<{
  [K in keyof T]: ValidatorFn<T[K]> | ValidatorFn<T[K]>[];
}>;

// ---------------------------------------------------------------------------
// Form state types
// ---------------------------------------------------------------------------

export interface FormState<T extends Record<string, unknown>> {
  /** Current field values. */
  values: T;
  /** Map of field path → error message. */
  errors: Partial<Record<keyof T, string>>;
  /** Map of field path → whether the field has been touched. */
  touched: Partial<Record<keyof T, boolean>>;
  /** Map of field path → whether the field value has changed from its initial value. */
  dirty: Partial<Record<keyof T, boolean>>;
  /** `true` while validation is running. */
  isValidating: boolean;
  /** `true` if the form was ever submitted. */
  submitted: boolean;
  /** `true` immediately after submit starts, `false` once submission completes. */
  submitting: boolean;
  /** Number of times the form has been submitted. */
  submitCount: number;
}

export type Touched<T extends Record<string, unknown>> = Partial<Record<keyof T, boolean>>;
export type Errors<T extends Record<string, unknown>> = Partial<Record<keyof T, string>>;
export type Dirty<T extends Record<string, unknown>> = Partial<Record<keyof T, boolean>>;

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

export interface UseFormConfig<T extends Record<string, unknown>> {
  /** Initial field values. */
  defaultValues: T;
  /** Zod schema for form-level validation (optional if using field validators). */
  schema?: ZodType<T>;
  /** Field-level validators. */
  validators?: ValidatorsMap<T>;
  /**
   * Validate on every change.
   * @default false
   */
  validateOnChange?: boolean;
  /**
   * Validate when a field is blurred.
   * @default false
   */
  validateOnBlur?: boolean;
  /**
   * Called when the form is submitted with no validation errors.
   */
  onSubmit?: (values: T) => void | Promise<void>;
}

// ---------------------------------------------------------------------------
// Return type of useForm
// ---------------------------------------------------------------------------

export interface UseFormReturn<T extends Record<string, unknown>> {
  /** Current form state. */
  formState: FormState<T>;

  // ---- Value getters / setters ----

  /** Get the value of a single field (supports dot notation). */
  getValue: (path: string) => unknown;
  /** Set the value of a single field (supports dot notation). */
  setValue: (path: string, value: unknown) => void;
  /** Set multiple field values at once. */
  setValues: (values: Partial<T>) => void;
  /** Reset the form to its initial state. */
  reset: (values?: T) => void;

  // ---- Error helpers ----

  /** Get the error message for a field. */
  getError: (path: string) => string | undefined;
  /** Set an error message for a field manually. */
  setError: (path: string, error: string) => void;
  /** Clear all errors. */
  clearErrors: () => void;
  /** Clear the error for a specific field. */
  clearFieldError: (path: string) => void;

  // ---- Dirty / touched ----

  /** Check if a field is dirty. */
  isDirty: (path: string) => boolean;
  /** Check if the entire form is dirty. */
  isFormDirty: () => boolean;
  /** Check if a field has been touched. */
  isTouched: (path: string) => boolean;
  /** Mark a field as touched. */
  setTouched: (path: string, isTouched?: boolean) => void;

  // ---- Validation ----

  /** Validate a single field. */
  validateField: (path: string) => Promise<string | undefined>;
  /** Validate the entire form. */
  validateForm: () => Promise<boolean>;

  // ---- Submission ----

  /** Submit the form (validates first, then calls onSubmit). */
  handleSubmit: (e?: React.FormEvent) => Promise<void>;
  /** Register a field (returns props to spread onto an input). */
  register: <TElement extends { name: string; value: unknown; onChange: unknown; onBlur: unknown }>(
    path: string,
    options?: { validateOnChange?: boolean; validateOnBlur?: boolean },
  ) => {
    name: string;
    value: unknown;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    onBlur: () => void;
  };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

export type ValidationStrategy = 'onChange' | 'onBlur' | 'onSubmit';
