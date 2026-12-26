# Phase 02 — Responsive test report

26 December 2026. Local production build, disposable fixture database, Chromium via Playwright. Widths are emulated viewports, with touch emulation below 1024px. Heights: 740px below 768px wide, otherwise 900px.

## Results by width

| Width | Navigation | Checks | Failures |
|---|---|---|---|
| 320 | drawer | 43 | 0 |
| 375 | drawer | 43 | 0 |
| 390 | drawer | 43 | 0 |
| 414 | drawer | 43 | 0 |
| 768 | drawer | 43 | 0 |
| 1024 | drawer | 43 | 0 |
| 1280 | mega menus | 68 | 0 |
| 1440 | mega menus | 68 | 0 |
| 1920 | mega menus | 68 | 0 |

One run at 390px logged the intermittent hydration error on a property page (see below). Every check still passed.

## What each width checked

- **Header**, on the home, search, properties, projects, property detail and about pages: no sideways scrolling, no overlapping or clipped controls.
- **Drawer:** fits the screen; all five sections expand without overflow; no target under 40px; page scroll locked; focus stays inside; Escape and the close button work; focus returns to the menu button; closes on navigation.
- **Mega menus:** fit the screen; every link clickable and untruncated; Escape returns focus; outside click and navigation close the menu; a BHK chip opens the right URL.
- **Account menu and city selector:** fit the screen and close with Escape.

## Behaviour checks at 1440px

- City aliases Gurgaon, Bangalore and Bombay suggest Gurugram, Bengaluru and Mumbai; a no-match message appears for nonsense.
- Arrow keys and Enter select a city; it persists across pages and into menu links; All India clears it.
- Choosing Maharashtra in the State list shows Mumbai and Pune.
- No location request on load or on opening the selector.
- Header stays at the top when scrolled on projects, property and search pages, and menus sit above those pages' own bars.
- Hover opens a menu, survives the pointer moving into it, and closes on leaving. Menu animation is off with reduced motion.

## Regression comparison

30 routes at 320, 390 and 1280px, before and after: no new horizontal overflow, console errors, failed requests, unnamed controls, broken images, contrast or small-text findings. The one difference is one more control under 44px on phone widths: the new account button, 40×40 like the other header buttons.

## Intermittent hydration error

React error #418 was seen twice during Phase 02 runs. In a repeated six-page sequence it occurred 0 times in 120 loads on the new build and 4 times on the pre-Phase-02 build. A separate 60-load property page test had none on either. It is not fixed.

## Screenshots

[docs/ui-redesign/phase-02-navigation/](docs/ui-redesign/phase-02-navigation/) holds `before-*` and `after-*` images at 1440px (header, Buy, Commercial and Explore menus, account) and 390px (header, drawer, drawer with Buy open). There is no `before-account-390`: the old phone header had no account button.

## Not tested

- Real phones or tablets, Safari, Firefox or Edge.
- The "Detect My Location" button itself (only that nothing asks for location unprompted).
- Screen readers, or browser zoom at 200%.
- Very long city names: the longest used was Bengaluru; the button truncates by design but this was not exercised.
- Launch and waitlist modes in the browser (component tests only).
- The live site, apart from read-only requests to confirm the Delhi NCR fault.
