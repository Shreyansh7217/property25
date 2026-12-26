# Performance optimisation report

26 December 2026. Committed (d51d9e7) and pushed by the project owner; not checked on the live site here.

## Result

About half the page weight on every page tested, 60–93% less server time for signed-in pages, and the two slowest pages now load like the others. Details: [matrix](PERFORMANCE_BEFORE_AFTER_MATRIX.md).

## What was done

| Area | Change |
|---|---|
| Database access | Keyed lookups read only matching records; owner checks are batched; a transaction clears only the collections it wrote; a stale copy answers while one reload runs |
| Images | Next image optimisation (AVIF/WebP, sized per screen); card-size copies of listing photos, still behind the sign-in check |
| Fonts | One variable file per family, Latin subset |
| Scripts | Offer dialog, toasts and maps load when needed |
| Hydration | A small build-time patch carries React's own later fix. It does nothing on a fixed React; **remove it when upgrading to Next 16** |

## Rules kept

Signed-in pages, private photos, account and payment responses are never publicly cached. No database schema, index or hosting setting was changed.
