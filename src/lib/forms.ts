import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { errorMessage, isApiError } from '@/lib/api/errors';

/**
 * Put the backend's `fieldErrors` (from its Zod validation) on the matching inputs.
 * The backend keys form-level issues as `_`; those, and errors without field details,
 * go to `errors.root.server`: show that above the submit button.
 */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>) {
  if (!isApiError(err)) {
    setError('root.server', { type: 'server', message: errorMessage(err) });
    return;
  }
  const fields = Object.entries(err.fieldErrors).filter(([field]) => field !== '_');
  for (const [field, message] of fields) setError(field as Path<T>, { type: 'server', message });
  if (fields.length === 0) {
    setError('root.server', { type: 'server', message: err.fieldErrors._ ?? errorMessage(err) });
  }
}
