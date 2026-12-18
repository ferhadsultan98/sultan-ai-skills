# Case Checklist (walk every line for every function under test)

## Happy path
- One typical valid input → expected output. Do not write more than 1-2 happy-path tests; extra happy-path tests are noise.

## Boundary values
- Empty: empty string, empty array, empty object, 0, empty collection
- Extremes: min/max safe integer, very long string, very large array
- Off-by-one: exactly at a limit, one below, one above (e.g. pagination size, rate limit count)
- Divisor/denominator = 0 if any division exists
- null / undefined / missing key on every parameter that isn't guaranteed non-null by the type system

## Error paths
- Invalid input type — does it throw the right error, not a generic/unrelated one?
- External dependency failure (mocked network error, DB error) — does the function propagate or handle it correctly?

## Async / concurrency (only if the code is async)
- Rejected promise / thrown error inside an async function
- Two concurrent calls against shared state — does either corrupt the other's result?
- Timeout behavior if the function has one

## State mutation (only if the function has side effects)
- Does it mutate its input argument when the caller wouldn't expect that?
- Is the side effect (DB write, file write, event emit) verified, not just the return value?
