# Phase 01 design system

This documents the design system Property25 already has, plus the rules settled in this phase. The brand palette is unchanged.

**Sources:** [design tokens](src/design-system/tokens), [theme variables](src/styles/globals.css), [Tailwind mapping](tailwind.config.ts) and [layout components](src/design-system/foundations/layout.tsx).

## Colour

Use the role, not the hex value.

| Role | Class | Value | Use for |
| --- | --- | --- | --- |
| Primary | `primary` | #6B0F29 burgundy | Main action, selected state, brand accents |
| Primary hover / active | `primary-hover`, `primary-active` | #560C21 / #430A19 | Interaction |
| Secondary | `secondary` | #2F4A64 slate blue | Supporting actions, neutral information |
| Page background | `background`, `warm` | #F8F4EA ivory | Page and warm sections |
| Surface | `surface` | #FFFFFF | Cards, dialogs, inputs |
| Muted surface | `surface-muted` | #F0F2F4 | Quiet panels |
| Text | `foreground` | #1E2936 deep slate | Reading text |
| Secondary text | `muted-foreground` | #4D5D6D | Metadata and help text |
| Border | `border` | #D5D9DD soft gray | Dividers and card edges only |
| Input border | `input`, `border-strong` | #768493 | Any control whose edge must be visible |
| Focus | `ring` | #6B0F29 | Focus ring on every control |
| Error | `destructive` | #B42318 | Errors and destructive actions |
| Success | `success` | #18794E | Confirmed results only |
| Warning | `warning` | #935500 | Attention needed |
| Disabled | reduced opacity | – | Add the `disabled` attribute as well |

**Contrast, measured:** burgundy on ivory 11.1:1, slate blue on ivory 8.4:1, deep slate on ivory 13.4:1, success on its own tint 4.8:1. Soft gray on white is 1.4:1, so never use it for text or as the only edge of an input.

Do not add colours or gradients. Admin still uses raw Tailwind colours; replace them during the dashboard phases.

## Typography

Manrope is for headings. Inter is for everything else.

| Style | Class | Size |
| --- | --- | --- |
| Display | `type-display` | 32 to 56 px |
| Page heading | `type-page-heading` | 30 to 44 px |
| Section heading | `type-section-heading` | 24 to 34 px |
| Subsection heading | `type-subsection-heading` | 20 to 26 px |
| Card title | `type-card-heading` | 16 to 18 px |
| Large body | `type-body-large` | 16 to 18 px |
| Body | `type-body` | 16 px |
| Form label | `type-label` | 14 px |
| Caption, metadata | `type-caption` | 12 px |
| Price | `type-price` | Set by context, with aligned digits |

**Rules**

- 12 px is the smallest size on public pages.
- Use capitals with wide letter spacing only for short section labels. In narrow cells, use sentence case so text is not cut off.
- Use `tabular-nums` for prices, areas and tables.
- New work uses `type-*`. The older `lsf-*` classes still work but should not be added.

## Spacing and layout

| Item | Rule |
| --- | --- |
| Page width | `Container`: 1280 px standard, 1400 px search, 672 px forms, 768 px reading |
| Section spacing | `Section`, using its spacing options |
| Card padding | 20 px, then 24 px from 640 px up. Page overrides now work at every width. |
| Gaps | `Stack` and `Inline`: 8, 12, 16, 24 or 32 px |
| Control height | 36 px compact, 44 px default, 48 px large, 52 px main search |
| Touch area | Compact controls extend their touch area on touch screens |

## Borders, shadows and layers

| Item | Rule |
| --- | --- |
| Radius | Based on 12 px (`rounded-lg`). Smaller steps for badges, larger for cards and dialogs. |
| Shadows | `subtle` for controls, `card` for cards, `dropdown` for menus, `modal` for dialogs |
| Layers | Use the `--z-*` variables: sticky 20, header 30, bottom action 40, compare tray 45, dialog 50, lightbox 60, toast 100 |

A second layer scale and a second motion scale exist in the token files with different numbers. Do not mix them. They should be merged after the dashboards can be tested.

## Motion

140 ms for hover, 200 ms for most changes, 320 ms for large panels. Animate opacity and position only. Everything must respect the reduced-motion setting.

## Component states

| State | Rule |
| --- | --- |
| Focus | Always visible, using the ring colour |
| Loading | Keep the control's width, show a spinner and block repeat clicks |
| Error | Message below the field, linked to it for screen readers |
| Success | Use the shared success message, only after the action is confirmed |
| Confirmation | Use `ConfirmDialog` for anything that cannot be undone |
| Empty | Say what is missing and offer one useful next step |
| Network error | Use `NetworkErrorState` with a retry |
| Sign-in needed | Use `UnauthorizedState` |

## Real-estate patterns

| Pattern | Rule |
| --- | --- |
| Price | Indian format: ₹3.45 Cr on cards, ₹3,45,00,000 where the exact figure matters |
| Rate per sq.ft. | Always state the basis: carpet, built-up, super built-up or plot. If it cannot be determined, say "Area basis not stated" on detail pages and show no basis on cards. |
| Rent | Per month, with deposit and maintenance shown separately |
| Area | Name the type every time. Never compare rates on different bases. |
| RERA number | "RERA No. Disclosed", in a neutral tone. The number comes from the advertiser. |
| Verified | Only when the listing or advertiser record is marked verified. Never as a general adjective for listings, photos or prices. |
| "Nearby" | Only when every result is in the same city |
| Missing photo, map or price | State it plainly. Never substitute sample data. |

The rate rule is implemented once, in [rate-basis.ts](src/lib/property/rate-basis.ts). It compares the stored rate with price ÷ each disclosed area, and accepts a match within 1%.
