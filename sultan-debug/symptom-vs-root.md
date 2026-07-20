# Symptom-patch vs Root-cause fix — how to tell the difference

Ask: "If I revert this fix, does the exact same bug come back under the exact same conditions?"
- Yes → you fixed the root cause.
- No, but a *similar* error now happens somewhere else, or the bad data still gets created but no longer crashes → you patched a symptom.

## Common symptom-patches to avoid
- `if (x == null) return;` added right before the crash line, without knowing why `x` is null — the null was already a bug one layer up.
- try/catch added around the failing call that swallows the error instead of fixing why it throws.
- Increasing a timeout/retry count to make a race condition "usually" pass.
- Adding a default value (`x = x || 0`) that hides a broken upstream calculation.

## When a symptom-patch is legitimately the right call
- The root cause is in third-party/external code you cannot fix, and the patch is a documented, deliberate boundary guard — state this explicitly rather than presenting it as the real fix.
- The user explicitly accepts a stopgap with a follow-up ticket for the real fix.

Default assumption: patch = wrong answer unless one of the two exceptions above applies and is stated out loud.
