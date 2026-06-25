# react-form-zen 🧘

A lightweight form validation library for React with first-class Zod integration.
Minimal API surface, maximum flexibility.

```bash
npm install react-form-zen zod
```

---

## Features

- **`useForm<T>`** — generic hook with full TypeScript inference
- **Zod integration** — pass a Zod schema for form-level validation
- **Nested field support** — dot notation (`user.name`, `address.street`)
- **Field-level validators** — `required`, `minLength`, `maxLength`, `pattern`, `email`, …
- **Dirty / touched / submitting states** — track every interaction
- **Custom validators** — bring your own logic
- **~1.5 kB gzipped** — no dependencies besides React and Zod

---

## Quick Start

```tsx
import { useForm, required, email } from 'react-form-zen';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
});

function LoginForm() {
  const { formState, register, handleSubmit, getError } = useForm({
    defaultValues: { name: '', email: '' },
    schema,
    validateOnChange: true,
    onSubmit: (values) => {
      console.log('Submitted:', values);
    },
  });

  return (
    <form onSubmit={handleSubmit}>
      <input {...register('name')} placeholder="Name" />
      {getError('name') && <span>{getError('name')}</span>}

      <input {...register('email')} placeholder="Email" />
      {getError('email') && <span>{getError('email')}</span>}

      <button type="submit" disabled={formState.submitting}>
        {formState.submitting ? 'Submitting…' : 'Submit'}
      </button>
    </form>
  );
}
```

---

## API

### `useForm(config)`

| Option            | Type                            | Default  | Description                             |
| ----------------- | ------------------------------- | -------- | --------------------------------------- |
| `defaultValues`   | `T`                             | —        | Initial field values _(required)_       |
| `schema`          | `ZodType<T>`                    | —        | Zod schema for form-level validation    |
| `validators`      | `ValidatorsMap<T>`              | —        | Field-level validator functions         |
| `validateOnChange`| `boolean`                       | `false`  | Run validation on every change          |
| `validateOnBlur`  | `boolean`                       | `false`  | Run validation when a field loses focus |
| `onSubmit`        | `(values: T) => void \| Promise`| —        | Called after successful validation      |

### Return value

| Method / Property     | Description                                    |
| --------------------- | ---------------------------------------------- |
| `formState`           | `{ values, errors, touched, dirty, submitting, submitted, submitCount, isValidating }` |
| `register(path)`      | Returns `{ name, value, onChange, onBlur }` to spread onto an input |
| `setValue(path, val)` | Update a single field's value                  |
| `setValues(obj)`      | Update multiple fields at once                 |
| `getValue(path)`      | Read a field's current value                   |
| `getError(path)`      | Get the error message for a field              |
| `setError(path, msg)` | Manually set an error on a field               |
| `clearErrors()`       | Clear all errors                               |
| `clearFieldError(path)` | Clear a single field error                   |
| `isDirty(path)`       | Whether a field has been changed               |
| `isFormDirty()`       | Whether any field has been changed             |
| `isTouched(path)`     | Whether a field has been blurred               |
| `setTouched(path)`    | Mark a field as touched                        |
| `validateField(path)` | Validate a single field (returns error or `undefined`) |
| `validateForm()`      | Validate all fields (returns `boolean`)        |
| `handleSubmit(e)`     | Validate then call `onSubmit`                  |
| `reset(values?)`      | Reset to initial values (or a new set)         |

---

## Nested Fields (dot notation)

```tsx
const { register } = useForm({
  defaultValues: { user: { name: '', address: { city: '' } } },
});

// Dot-notation paths work everywhere
<input {...register('user.name')} />
<input {...register('user.address.city')} />

getError('user.name');        // "This field is required"
setValue('user.address.city', 'London');
```

---

## Field-level Validators

```tsx
const { register, formState } = useForm({
  defaultValues: { username: '', age: 0 },
  validators: {
    username: [required(), minLength(3)],
    age: [min(18, 'Must be 18 or older')],
  },
  validateOnChange: true,
});
```

### Built-in validators

| Validator                  | Usage                           |
| -------------------------- | ------------------------------- |
| `required(msg?)`           | Field must not be empty         |
| `minLength(n, msg?)`       | String length ≥ n               |
| `maxLength(n, msg?)`       | String length ≤ n               |
| `min(n, msg?)`             | Number value ≥ n                |
| `max(n, msg?)`             | Number value ≤ n                |
| `pattern(regex, msg?)`     | Must match regex                |
| `email`                    | Must be a valid email           |
| `compose(...validators)`   | Chain multiple validators       |
| `createValidator(fn, msg)` | Custom predicate-based validator|

### Custom validator example

```tsx
const { useForm, createValidator } from 'react-form-zen';

const { register, getError } = useForm({
  defaultValues: { password: '', confirm: '' },
  validators: {
    confirm: createValidator(
      (value, values) => value === values.password,
      'Passwords must match',
    ),
  },
});
```

---

## Zod Schema Integration

```tsx
import { z } from 'zod';
import { useForm, parseZodError } from 'react-form-zen';

const schema = z.object({
  email: z.string().email('Invalid email'),
  age: z.coerce.number().min(18, 'Must be 18+'),
});

function MyForm() {
  const { register, formState, handleSubmit } = useForm({
    defaultValues: { email: '', age: 0 },
    schema,
    onSubmit: (values) => console.log(values),
  });

  return (
    <form onSubmit={handleSubmit}>
      <input {...register('email')} />
      {formState.errors.email && <span>{formState.errors.email}</span>}

      <input {...register('age')} type="number" />
      {formState.errors.age && <span>{formState.errors.age}</span>}

      <button type="submit">Submit</button>
    </form>
  );
}
```

Zod and field-level validators compose automatically — the hook merges both sets of errors, with field-level validators taking precedence on conflicts.

---

## TypeScript

`react-form-zen` is written in TypeScript and provides full type inference:

```tsx
import { useForm, type UseFormReturn, type ValidatorFn } from 'react-form-zen';

interface LoginForm {
  email: string;
  password: string;
}

const form = useForm<LoginForm>({
  defaultValues: { email: '', password: '' },
  // TypeScript enforces that keys match `LoginForm`
  validators: {
    email: required(),
  },
});
```

---

## License

MIT © [Daksh Singh Dhami](https://github.com/DakshSinghDhami)

---

## Changelog

- **0.1.0** — Initial release: `useForm` hook, Zod integration, field-level validators, nested field support, dirty/touched/submitting states.
