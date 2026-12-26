# Phase 08 — Performance report

26 December 2026.

| Property page, simulated phone | Before | After |
|---|---|---|
| Transfer | 1,502 KB | 805 KB |
| Largest content | 2,555 ms | 2,492 ms |
| Main thread blocked | 513 ms | 456 ms |
| Server, signed in | 549 ms | 40 ms |

**Known script error, no visible effect.** Under heavy load the browser console can show `Cannot read properties of null (reading 'parentNode')`. It comes from React's streaming code. In 36 loads under load, 3 showed it; all 36 had the same headings and text length. The build from before the redesign has it too. Retest after upgrading to Next 16.
