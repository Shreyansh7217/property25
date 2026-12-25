# 16 — Mobile Sales Workspace Architecture (Prompt 31 / Phase 7)

## Purpose-Built Mobile Experience (`< 768px`, Verified down to `320px`)
1. **Single-Line Mode Switcher (Pass 2 Fix):** `Lead Pipeline (N) | Follow-Ups (N) | Calendar` renders with `whitespace-nowrap` inside a horizontally safe scroll container so labels never split onto awkward 2-line stacks on `390px`, `360px`, or `320px` devices.
2. **Mobile Sales Pipeline (`data-testid="mobile-kanban-pipeline"`):**
   - Replaces desktop's 8-column horizontal board with an intentional **Mobile Stage Selector** (`role="tablist"`, `44px` tall scrollable stage pills showing real server `statusCounts`) + vertical stack of `PipelineLeadCard`s.
   - Each mobile card provides `44px` (`h-11`) **Inspect** and **Move Stage** buttons so brokers update lead stages effortlessly without needing touch drag-and-drop.
3. **Mobile Follow-Up Management:**
   - Single-column stacked follow-up cards with `44px` (`h-11`) **Done**, **Reschedule**, **Cancel**, and **Open** buttons, plus full-width accessible scheduling dialogs.
4. **Mobile Calendar (`BrokerSalesCalendar`):**
   - Auto-defaults to chronological **Agenda View** on narrow phones (`< 768px`), hides Week view on narrow screens, and upgrades mobile **Month View** (`< 640px`) to render crisp multi-colored event indicator dots inside day cells paired with the full Selected Day Schedule card list below — zero truncated `"12:00"` pills and `0px` horizontal overflow down to `320px`.
5. **Zero Duplicate DOM Trees:** Driven by `matchMedia("(max-width: 767px)")` so only desktop OR mobile layout trees mount at any time.
