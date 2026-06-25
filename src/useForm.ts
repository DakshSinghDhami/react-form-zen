import { useState, useCallback, useRef } from 'react';
import type {
  UseFormConfig,
  UseFormReturn,
  FormState,
  ValidatorFn,
} from './types';

// ---------------------------------------------------------------------------
// Dot-notation helpers
// ---------------------------------------------------------------------------

/**
 * Get a nested value from an object using dot notation.
 * e.g. `getNested({ user: { name: 'Alice' } }, 'user.name')` → `'Alice'`
 */
function getNested(obj: Record<string, unknown>, path: string): unknown {
  const keys = path.split('.');
  let current: unknown = obj;
  for (const key of keys) {
    if (current == null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

/**
 * Set a nested value in an object using dot notation (immutable).
 * e.g. `setNested({ user: { name: 'Alice' } }, 'user.name', 'Bob')`
 */
function setNested<T extends Record<string, unknown>>(
  obj: T,
  path: string,
  value: unknown,
): T {
  const keys = path.split('.');
  const result = { ...obj } as Record<string, unknown>;
  let current = result;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    const next = current[key];
    current[key] = next != null ? { ...(next as Record<string, unknown>) } : {};
    current = current[key] as Record<string, unknown>;
  }

  current[keys[keys.length - 1]] = value;
  return result as T;
}

// ---------------------------------------------------------------------------
// Initial state factory
// ---------------------------------------------------------------------------

function createInitialState<T extends Record<string, unknown>>(
  values: T,
): FormState<T> {
  return {
    values,
    errors: {} as Partial<Record<keyof T, string>>,
    touched: {} as Partial<Record<keyof T, boolean>>,
    dirty: {} as Partial<Record<keyof T, boolean>>,
    isValidating: false,
    submitted: false,
    submitting: false,
    submitCount: 0,
  };
}

// ---------------------------------------------------------------------------
// useForm
// ---------------------------------------------------------------------------

/**
 * A lightweight form-validation hook with support for Zod schemas,
 * field-level validators, dot-notation paths, and dirty/touched/submitting states.
 */
export function useForm<T extends Record<string, unknown>>(
  config: UseFormConfig<T>,
): UseFormReturn<T> {
  const { defaultValues, validators, validateOnChange, validateOnBlur, onSubmit } = config;

  // Keep the config ref-stable so we don't re-create closures on every render.
  const configRef = useRef(config);
  configRef.current = config;

  const [formState, setFormState] = useState<FormState<T>>(() =>
    createInitialState(defaultValues),
  );

  // We need a mutable ref to formState for async validation callbacks.
  const formStateRef = useRef(formState);
  formStateRef.current = formState;

  // -----------------------------------------------------------------------
  // Internal: resolve field-level validators for a given path
  // -----------------------------------------------------------------------
  const getFieldValidators = useCallback(
    (path: string): ValidatorFn[] => {
      if (!validators) return [];

      const v = (validators as Record<string, unknown>)[path];
      if (!v) return [];

      if (Array.isArray(v)) return v as ValidatorFn[];
      return [v as ValidatorFn];
    },
    [validators],
  );

  // -----------------------------------------------------------------------
  // Internal: validate a single field
  // -----------------------------------------------------------------------
  const validateSingleField = useCallback(
    (path: string): string | undefined => {
      const fieldValidators = getFieldValidators(path);
      const value = getNested(
        formStateRef.current.values as Record<string, unknown>,
        path,
      );

      for (const validator of fieldValidators) {
        const error = validator(
          value,
          formStateRef.current.values as Record<string, unknown>,
        );
        if (error) return error;
      }

      return undefined;
    },
    [getFieldValidators],
  );

  // -----------------------------------------------------------------------
  // Internal: run all field-level validators
  // -----------------------------------------------------------------------
  const validateAllFields = useCallback((): Partial<Record<keyof T, string>> => {
    if (!validators) return {};

    const errors: Partial<Record<keyof T, string>> = {};
    for (const path of Object.keys(validators)) {
      const error = validateSingleField(path);
      if (error) {
        (errors as Record<string, string>)[path] = error;
      }
    }
    return errors;
  }, [validators, validateSingleField]);

  // -----------------------------------------------------------------------
  // Internal: run Zod schema validation
  // -----------------------------------------------------------------------
  const validateWithSchema = useCallback(
    async (
      values: T,
    ): Promise<{ errors: Partial<Record<keyof T, string>>; valid: boolean }> => {
      const schema = configRef.current.schema;
      if (!schema) return { errors: {}, valid: true };

      try {
        schema.parse(values);
        return { errors: {}, valid: true };
      } catch (err: unknown) {
        const zodError = err as { issues?: Array<{ path: (string | number)[]; message: string }> };
        const errors: Record<string, string> = {};
        if (zodError.issues) {
          for (const issue of zodError.issues) {
            const path = issue.path.join('.');
            if (!errors[path]) {
              errors[path] = issue.message;
            }
          }
        }
        return { errors: errors as Partial<Record<keyof T, string>>, valid: false };
      }
    },
    [],
  );

  // -----------------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------------

  const getValue = useCallback((path: string): unknown => {
    return getNested(formStateRef.current.values as Record<string, unknown>, path);
  }, []);

  const setValue = useCallback(
    (path: string, value: unknown) => {
      setFormState((prev) => {
        const newValues = setNested(prev.values, path, value);
        return {
          ...prev,
          values: newValues,
          dirty: {
            ...prev.dirty,
            [path]: true,
          } as Partial<Record<keyof T, boolean>>,
        };
      });

      // Validate on change if configured
      if (configRef.current.validateOnChange) {
        const error = validateSingleField(path);
        setFormState((prev) => ({
          ...prev,
          errors: {
            ...prev.errors,
            [path]: error,
          } as Partial<Record<keyof T, string>>,
        }));
      }
    },
    [validateSingleField],
  );

  const setValues = useCallback((values: Partial<T>) => {
    setFormState((prev) => ({
      ...prev,
      values: { ...prev.values, ...values },
      dirty: Object.keys(values).reduce(
        (acc, key) => ({ ...acc, [key]: true }),
        prev.dirty,
      ) as Partial<Record<keyof T, boolean>>,
    }));
  }, []);

  const reset = useCallback((values?: T) => {
    setFormState(
      createInitialState(values ?? configRef.current.defaultValues),
    );
  }, []);

  const getError = useCallback((path: string): string | undefined => {
    return (formStateRef.current.errors as Record<string, string>)[path];
  }, []);

  const setError = useCallback((path: string, error: string) => {
    setFormState((prev) => ({
      ...prev,
      errors: {
        ...prev.errors,
        [path]: error,
      } as Partial<Record<keyof T, string>>,
    }));
  }, []);

  const clearErrors = useCallback(() => {
    setFormState((prev) => ({ ...prev, errors: {} as Partial<Record<keyof T, string>> }));
  }, []);

  const clearFieldError = useCallback((path: string) => {
    setFormState((prev) => {
      const newErrors = { ...prev.errors };
      delete (newErrors as Record<string, string | undefined>)[path];
      return { ...prev, errors: newErrors };
    });
  }, []);

  const isDirty = useCallback((path: string): boolean => {
    return !!(formStateRef.current.dirty as Record<string, boolean>)[path];
  }, []);

  const isFormDirty = useCallback((): boolean => {
    return Object.values(formStateRef.current.dirty).some(Boolean);
  }, []);

  const isTouched = useCallback((path: string): boolean => {
    return !!(formStateRef.current.touched as Record<string, boolean>)[path];
  }, []);

  const setTouched = useCallback((path: string, touched = true) => {
    setFormState((prev) => ({
      ...prev,
      touched: {
        ...prev.touched,
        [path]: touched,
      } as Partial<Record<keyof T, boolean>>,
    }));
  }, []);

  const validateField = useCallback(
    async (path: string): Promise<string | undefined> => {
      // 1. Field-level validators
      let error = validateSingleField(path);

      // 2. Zod schema – try to parse the specific path if possible
      const schema = configRef.current.schema;
      if (!error && schema) {
        const value = getNested(
          formStateRef.current.values as Record<string, unknown>,
          path,
        );
        // Attempt partial validation by constructing a nested schema
        try {
          // We do a full parse and then grab the specific error for this path
          schema.parse(formStateRef.current.values);
        } catch (err: unknown) {
          const zodError = err as { issues?: Array<{ path: (string | number)[]; message: string }> };
          if (zodError.issues) {
            for (const issue of zodError.issues) {
              if (issue.path.join('.') === path) {
                error = issue.message;
                break;
              }
            }
          }
        }
      }

      setFormState((prev) => ({
        ...prev,
        errors: {
          ...prev.errors,
          [path]: error,
        } as Partial<Record<keyof T, string>>,
      }));

      return error;
    },
    [validateSingleField],
  );

  const validateForm = useCallback(async (): Promise<boolean> => {
    setFormState((prev) => ({ ...prev, isValidating: true }));

    // Field-level validators
    const fieldErrors = validateAllFields();

    // Zod schema
    const schemaResult = await validateWithSchema(formStateRef.current.values);

    const mergedErrors = { ...schemaResult.errors };
    for (const key of Object.keys(fieldErrors)) {
      const k = key as keyof T;
      if (fieldErrors[k]) {
        (mergedErrors as Record<string, string>)[key] = fieldErrors[k] as string;
      }
    }

    const valid = Object.keys(mergedErrors).length === 0;

    setFormState((prev) => ({
      ...prev,
      errors: mergedErrors,
      isValidating: false,
    }));

    return valid;
  }, [validateAllFields, validateWithSchema]);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();

      setFormState((prev) => ({
        ...prev,
        submitted: true,
        submitting: true,
        submitCount: prev.submitCount + 1,
        touched: Object.keys(prev.values).reduce(
          (acc, key) => ({ ...acc, [key]: true }),
          {} as Partial<Record<keyof T, boolean>>,
        ),
      }));

      const valid = await validateForm();

      if (valid) {
        const cb = configRef.current.onSubmit;
        if (cb) {
          await cb(formStateRef.current.values);
        }
      }

      setFormState((prev) => ({ ...prev, submitting: false }));
    },
    [validateForm],
  );

  const register = useCallback(
    <
      TElement extends {
        name: string;
        value: unknown;
        onChange: unknown;
        onBlur: unknown;
      },
    >(
      path: string,
      options?: { validateOnChange?: boolean; validateOnBlur?: boolean },
    ): {
      name: string;
      value: unknown;
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
      onBlur: () => void;
    } => {
      const doValidateOnChange = options?.validateOnChange ?? validateOnChange ?? false;
      const doValidateOnBlur = options?.validateOnBlur ?? validateOnBlur ?? false;

      return {
        name: path,
        value: getNested(formStateRef.current.values as Record<string, unknown>, path),
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
          const target = e.target;
          const newValue =
            target.type === 'checkbox'
              ? (target as HTMLInputElement).checked
              : target.value;
          setValue(path, newValue);
          if (doValidateOnChange) {
            validateField(path);
          }
        },
        onBlur: () => {
          setTouched(path);
          if (doValidateOnBlur) {
            validateField(path);
          }
        },
      };
    },
    [setValue, setTouched, validateField, validateOnChange, validateOnBlur],
  );

  return {
    formState,
    getValue,
    setValue,
    setValues,
    reset,
    getError,
    setError,
    clearErrors,
    clearFieldError,
    isDirty,
    isFormDirty,
    isTouched,
    setTouched,
    validateField,
    validateForm,
    handleSubmit,
    register,
  };
}

export default useForm;
