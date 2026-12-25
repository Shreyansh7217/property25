# 03 — Feature Category Architecture

**Source:** `OWNER_FUTURE_CATEGORIES` in `src/lib/owner/owner-feature-registry.ts`.

| Order | Category ID | Display Name | Lucide Icon | Feature Count | Default State |
| ---: | --- | --- | --- | ---: | --- |
| 1 | `ai-intelligence` | AI & Intelligence | `Sparkles` | 6 | Collapsed |
| 2 | `rental-management` | Rental Management | `KeyRound` | 7 | Collapsed |
| 3 | `property-operations` | Property Operations | `Building2` | 6 | Collapsed |
| 4 | `documents-marketing` | Documents & Marketing | `FolderOpen` | 6 | Collapsed |
| 5 | `communication-automation` | Communication & Automation | `Bot` | 7 | Collapsed |
| 6 | `portfolio-finance` | Portfolio & Finance | `ChartNoAxesCombined` | 6 | Collapsed |

## Architectural Principles

1. **Zero Permanent 38-Link Clutter:** All 6 categories start collapsed by default (`aria-expanded="false"`), keeping total visible navigation compact and calm.
2. **Operational First:** Primary working sections (`Workspace`, `Listing Plan`, `Account`) always appear above `EXPLORE UPCOMING TOOLS`.
3. **Zero Empty Production Pages:** Zero placeholder `/dashboard/owner/*` pages were created for the 38 future capabilities; clicking any item opens the single shared `OwnerComingSoonDialog`.
4. **Compact Discovery Sheet:** Instead of adding a decorative top-level route, a compact `"Browse all upcoming tools"` button opens `OwnerUpcomingToolsSheet` (Radix `Sheet`) with live keyword search and 6-category filter pills.
