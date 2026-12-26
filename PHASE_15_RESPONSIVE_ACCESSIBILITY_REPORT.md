# Phase 15 — Responsive, motion and accessibility report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

The site was checked against WCAG 2.2 AA with automatic and keyboard tests. **This is not a statement of conformance**: nobody tested it with a screen reader or with disabled users.

## Fixed

| Problem | Who it affected |
|---|---|
| Between 420 and 460 px the header's "Post Property" button ran past the screen edge | large phones |
| Fact lists on property and project pages were marked up wrongly | screen readers |
| Buttons were named differently from their visible text ("Sort", city, contact and others) | voice control |
| 162 form labels in the dashboards and admin were not tied to their fields | screen readers |
| 39 menus and 25 icon buttons had no name | screen readers |
| Closing a dialog lost the keyboard position | keyboard users |
| Controls reached with Tab could hide behind the sticky header | keyboard users |
| The offer dialog interrupted people filling in the posting form | everyone |
| Long developer names were cut off | everyone |

New shared piece: [use-return-focus.ts](src/components/ui/use-return-focus.ts). Picture zoom on hover is shorter (300 ms).

## Results on the final build

| Check | Result |
|---|---|
| Public pages at 320, 360, 375, 390, 414, 430, 480, 640, 768, 820, 1024, 1280, 1440, 1920 and 2560 px | 660 loads (44 addresses × 15 widths), no sideways overflow |
| Nearly empty site at 320, 390, 768 and 1440 px | 176 loads, no sideways overflow |
| Signed-in and admin pages at 320 to 1920 px | 234 loads (39 addresses × 6 widths), no sideways overflow, no error pages |
| Keyboard, focus, reduced motion, 200% zoom, text spacing | 17 of 17 pass |
| Automatic accessibility rules | see [accessibility report](docs/ui-redesign/final-audit/PROPERTY25_ACCESSIBILITY_REPORT.md) |

## Browsers

| Browser | State |
|---|---|
| Chromium, desktop | tested |
| Chromium imitating a phone | tested |
| Chrome, Edge | not run; both use the same engine as Chromium |
| Safari, iPhone Safari | **not tested** |
| Firefox | **not tested** |
| Real Android phone | **not tested** |

## Speed

See the [performance report](docs/ui-redesign/final-audit/PROPERTY25_PERFORMANCE_REPORT.md).

## Tests

New: `tests/phase15-accessibility.test.tsx`. Changed because a button's name changed on purpose: navigation, Indian locations, homepage UI, results navigation, launch mode, owner analytics and phase 36 tests. They look for the new names; no check was removed.
