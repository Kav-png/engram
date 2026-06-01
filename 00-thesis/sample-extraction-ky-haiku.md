# Ky Library: Design Patterns & Conventions

## Files Read
- `/tmp/yc-validation/source/index.ts` (entry point and factory pattern)
- `/tmp/yc-validation/source/core/Ky.ts` (core HTTP handler with private fields)
- `/tmp/yc-validation/source/utils/type-guards.ts` (error type narrowing)
- `/tmp/yc-validation/source/errors/HTTPError.ts` (error hierarchy)
- `/tmp/yc-validation/source/core/constants.ts` (symbols, retry, marker classes)
- `/tmp/yc-validation/source/utils/merge.ts` (slice: replaceOption pattern)
- `/tmp/yc-validation/source/types/hooks.ts` (slice: hook signatures)

## Ranked Patterns

1. **Private fields prefix-hash for isolation of mutable state in class instances.**
   - All mutable instance state in `Ky` class uses `#fieldName` syntax (e.g., `#retryCount`, `#abortController`, `#beforeRetryHookErrors`) to prevent accidental external mutation and cache invalidation bugs.
   - Evidence: `core/Ky.ts:350-361` (declares 9 private fields), `core/Ky.ts:1021-1023` (invalidates cache when request changes)
   - Consistency: Applied uniformly across all 90+ instance methods; no public mutable state except `request`.

2. **Error hierarchy uses custom `isErrorType()` helper to handle cross-realm instanceof failures (iframes/VM contexts).**
   - Rather than raw `instanceof`, error type guards use `isErrorType(error, ClassName)` which falls back to `.name` string comparison when `instanceof` fails in sandboxed contexts.
   - Evidence: `utils/type-guards.ts:8-9` (helper definition), `utils/type-guards.ts:35-36` (isKyError chains guards), `utils/type-guards.ts:78-80` (isNetworkError uses helper)
   - Consistency: All 5 error type guards (`isHTTPError`, `isNetworkError`, `isTimeoutError`, `isForceRetryError`) use this pattern.

3. **Symbols as sentinel values for out-of-band signaling (stop, timedOutResponseData).**
   - `Symbol('stop')` exported from constants is returned from hooks to signal retry cancellation; `Symbol('timedOutResponseData')` used internally to distinguish stream timeouts from actual data.
   - Evidence: `core/constants.ts:66` (stop export), `core/Ky.ts:46` (timedOutResponseData declaration), `core/Ky.ts:612-615` (check return value against symbol)
   - Consistency: Symbols avoid string collision and allow `===` identity checks without valueOf/toString overhead.

4. **Marker class pattern for distinguishing semantic intent from values (RetryMarker, NonError).**
   - `RetryMarker` (returned by `ky.retry()`) and `NonError` (wraps non-Error throws) are lightweight wrapper classes that preserve type information and hold associated metadata without inheriting from Error.
   - Evidence: `core/constants.ts:153-158` (RetryMarker class), `core/Ky.ts:510` (NonError wrapping), `core/Ky.ts:812-820` (check `instanceof RetryMarker`)
   - Consistency: Used consistently in hook return paths and error normalization.

5. **`replaceOption()` wrapper enforces explicit merge vs. replace semantics in `.extend()`.**
   - Options passed to `.extend()` normally deep-merge (hooks append, headers merge); calling `replaceOption(value)` signals complete replacement instead, preventing accidental hook duplication and header leakage across instances.
   - Evidence: `utils/merge.ts:49-52` (wrapper using unique symbol), `utils/merge.ts:6-19` (getReplaceState helper checks for marker), `index.ts:20-25` (extend function respects wrapper)
   - Consistency: Only way to fully replace merged options; otherwise additive behavior is default.

6. **Mutable options are shallow-cloned per-request to prevent hook mutations from leaking across parallel requests.**
   - Init hooks receive a cloned options object; nested arrays in retry config are explicitly spread to ensure hooks cannot mutate shared state even in hoisted hook arrays.
   - Evidence: `core/Ky.ts:96-109` (cloneInitHookOptions clones json, headers, context, searchParams), `core/Ky.ts:62-74` (cloneRetryOptions spreads methods and statusCodes arrays), `core/Ky.ts:145` (clone happens only if init hooks present)
   - Consistency: Cloning is selective (not deep) to avoid overhead; arrays containing options are always spread.

7. **Hook execution order is strictly defined with specific error-handling paths per hook type.**
   - Init hooks are synchronous and unguarded; beforeRequest hooks can return Request or Response; afterResponse hooks trigger retries only on RetryMarker; beforeRetry hooks on Error can mutate request or return stop/Response; beforeError hooks run last in catch block and cannot break error propagation. Errors from beforeRetry hooks are tagged in WeakSet to pass through unchanged.
   - Evidence: `core/Ky.ts:143-149` (init), `core/Ky.ts:767-783` (beforeRequest may return Response), `core/Ky.ts:786-841` (afterResponse checks RetryMarker), `core/Ky.ts:886-922` (beforeRetry error handling), `core/Ky.ts:270-285` (beforeError cannot stop)
   - Consistency: Each hook type has a single, well-defined entry point; hook-thrown errors bypass downstream hooks unless explicitly preserved.

8. **Retry logic strictly separates forced retries (via `ky.retry()`) from automatic retries (shouldRetry/status codes).**
   - `ForceRetryError` bypasses method/status code/shouldRetry checks and skips jitter when server provides explicit timing. Automatic retries check methods, shouldRetry, timeout, and status codes in sequence; shouldRetry short-circuits other checks if it returns false or true.
   - Evidence: `core/Ky.ts:513-515` (ForceRetryError skips delay calculation), `core/Ky.ts:517-546` (method check → shouldRetry → timeout → status), `core/Ky.ts:522-533` (shouldRetry strict true/false handling)
   - Consistency: Two distinct retry paths with no bleed-through; forced retries observable in beforeRetry hooks as `ForceRetryError`.
