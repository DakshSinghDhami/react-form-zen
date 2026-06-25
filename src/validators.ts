import type { ValidatorFn } from './types';

/**
 * Creates a required-field validator.
 * @param message Optional custom error message.
 */
export function required(message = 'This field is required'): ValidatorFn {
  return (value: unknown) => {
    if (value === undefined || value === null) return message;
    if (typeof value === 'string' && value.trim() === '') return message;
    if (Array.isArray(value) && value.length === 0) return message;
    return undefined;
  };
}

/**
 * Creates a minimum-length validator.
 */
export function minLength(min: number, message?: string): ValidatorFn<string> {
  return (value: string) => {
    if (value == null) return undefined;
    return value.length >= min
      ? undefined
      : message ?? `Must be at least ${min} characters`;
  };
}

/**
 * Creates a maximum-length validator.
 */
export function maxLength(max: number, message?: string): ValidatorFn<string> {
  return (value: string) => {
    if (value == null) return undefined;
    return value.length <= max
      ? undefined
      : message ?? `Must be at most ${max} characters`;
  };
}

/**
 * Creates a minimum-value validator (for numbers).
 */
export function min(min: number, message?: string): ValidatorFn<number> {
  return (value: number) => {
    if (value == null) return undefined;
    return value >= min
      ? undefined
      : message ?? `Must be at least ${min}`;
  };
}

/**
 * Creates a maximum-value validator (for numbers).
 */
export function max(max: number, message?: string): ValidatorFn<number> {
  return (value: number) => {
    if (value == null) return undefined;
    return value <= max
      ? undefined
      : message ?? `Must be at most ${max}`;
  };
}

/**
 * Creates a regex pattern validator.
 */
export function pattern(regex: RegExp, message?: string): ValidatorFn<string> {
  return (value: string) => {
    if (value == null) return undefined;
    return regex.test(value)
      ? undefined
      : message ?? 'Invalid format';
  };
}

/**
 * Email format validator.
 */
export const email: ValidatorFn<string> = (value: string) => {
  if (value == null) return undefined;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(value)
    ? undefined
    : 'Invalid email address';
};

/**
 * Composes multiple validators into a single validator.
 * Returns the first error message encountered.
 */
export function compose<TValue = unknown>(
  ...validators: ValidatorFn<TValue>[]
): ValidatorFn<TValue> {
  return (value: TValue, allValues: Record<string, unknown>) => {
    for (const validator of validators) {
      const error = validator(value, allValues);
      if (error) return error;
    }
    return undefined;
  };
}

/**
 * Creates a custom validator from a predicate function.
 */
export function createValidator<TValue = unknown>(
  predicate: (value: TValue, values: Record<string, unknown>) => boolean,
  message: string,
): ValidatorFn<TValue> {
  return (value: TValue, values: Record<string, unknown>) => {
    return predicate(value, values) ? undefined : message;
  };
}
