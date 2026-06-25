// ---------------------------------------------------------------------------
// react-form-zen — A lightweight form validation library for React with Zod
// ---------------------------------------------------------------------------

export { useForm } from './useForm';
export { default as useFormDefault } from './useForm';

// Validator helpers
export {
  required,
  minLength,
  maxLength,
  min,
  max,
  pattern,
  email,
  compose,
  createValidator,
} from './validators';

// Zod integration
export { parseZodError, validateWithZod } from './zod';
export type { ZodInput, ZodOutput } from './zod';

// Types
export type {
  ValidatorFn,
  ValidatorsMap,
  FormState,
  Touched,
  Errors,
  Dirty,
  UseFormConfig,
  UseFormReturn,
  ValidationStrategy,
} from './types';
