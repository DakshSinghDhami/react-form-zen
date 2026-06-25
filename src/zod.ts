import type { ZodType, ZodError } from 'zod';

/**
 * Extract a flat `{ path: message }` error map from a ZodError.
 */
export function parseZodError<T>(
  error: ZodError<T>,
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (!map[path]) {
      map[path] = issue.message;
    }
  }
  return map;
}

/**
 * Validate a value against a Zod schema and return a flat error map.
 * Returns `null` when validation passes.
 */
export function validateWithZod<T>(
  schema: ZodType<T>,
  value: unknown,
): Record<string, string> | null {
  const result = schema.safeParse(value);
  if (result.success) return null;
  return parseZodError(result.error);
}

/**
 * Type helper: infer the input type from a Zod schema.
 *
 * @example
 * ```tsx
 * const schema = z.object({ name: z.string() });
 * type FormValues = ZodInput<typeof schema>;
 * // { name: string }
 * ```
 */
export type ZodInput<T extends ZodType> = T['_input'];

/**
 * Type helper: infer the output (parsed) type from a Zod schema.
 *
 * @example
 * ```tsx
 * const schema = z.object({ name: z.string().default('') });
 * type FormValues = ZodOutput<typeof schema>;
 * // { name: string }
 * ```
 */
export type ZodOutput<T extends ZodType> = T['_output'];
