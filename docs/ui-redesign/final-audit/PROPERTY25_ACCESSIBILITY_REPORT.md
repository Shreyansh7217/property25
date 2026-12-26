# Property25 — Accessibility report

26 December 2026. Tested on a local production build with invented fixture data. Nothing here was tested on the live site, committed or deployed.

Target: WCAG 2.2 AA. **This is a test report, not a certificate of conformance.** Nobody tested with a screen reader.

| Method | Coverage | Result |
|---|---|---|
| Automatic rules (axe-core) | public pages, rich and nearly empty site | one remaining rule: overlapping map markers (below) |
| Automatic rules, signed in | owner, broker, builder, admin, buyer pages | one remaining message: avatar initials and a shortcut hint are not part of the button name. It does not block use |
| Keyboard script | 7 main pages, 60–68 stops each | 17 of 17 pass |
| Reduced motion, 200% zoom, wider text spacing | main pages | pass |
| Sideways scrolling | public pages at 15 widths, signed-in pages at 6 | none |

The keyboard script checks that the first stop is "Skip to content", focus is always visible and never covered, dialogs keep focus and give it back, and Escape closes them.

## Open

| Item | Severity |
|---|---|
| Two map clusters can overlap when zoomed out, leaving less than 24 px to press. The list shows the same homes | P3 |
| Dashboard and admin screens use 10–11 px text in many labels | P3 |
| Contrast of text over photographs was not measured | P3 |

## Not tested

VoiceOver, TalkBack, NVDA, voice control, Safari, Firefox, real phones, and people with disabilities. Do this before making any public accessibility statement.
