/** Success with a value, or a list of readable messages. Used by validation and layer conversion. */
export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly errors: readonly string[] };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });

export const fail = (...errors: readonly string[]): Result<never> => ({ ok: false, errors });

/** Runs every result so all problems are reported at once, not just the first. */
export const combine = <T extends Record<string, unknown>>(
  results: {
    readonly [K in keyof T]: Result<T[K]>;
  },
): Result<T> => {
  const entries = Object.entries(results) as [string, Result<unknown>][];
  const errors = entries.flatMap(([, result]) => (result.ok ? [] : result.errors));
  if (errors.length > 0) return fail(...errors);
  const values = entries.map(([key, result]) => [key, result.ok ? result.value : undefined] as const);
  return ok(Object.fromEntries(values) as T);
};

/** Combines a list of results of the same kind, keeping their order. */
export const combineList = <T>(results: readonly Result<T>[]): Result<readonly T[]> => {
  const errors = results.flatMap((result) => (result.ok ? [] : result.errors));
  return errors.length > 0
    ? fail(...errors)
    : ok(results.flatMap((result) => (result.ok ? [result.value] : [])));
};

export const mapResult = <A, B>(result: Result<A>, change: (value: A) => B): Result<B> =>
  result.ok ? ok(change(result.value)) : result;

/** Feeds a successful value into the next step. */
export const andThen = <A, B>(result: Result<A>, next: (value: A) => Result<B>): Result<B> =>
  result.ok ? next(result.value) : result;
