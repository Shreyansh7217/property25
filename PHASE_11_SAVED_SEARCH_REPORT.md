# Phase 11 — Saved search report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

| Before | Now |
|---|---|
| **Alerts ignored most filters.** Only purpose and city were compared, so a "2 BHK under ₹90 lakh" alert sent every home in the city | The alert runs the same search as the page |
| Alerts could include listings older than the saved search | Only listings published afterwards |
| The same search could be saved twice | Refused, naming the existing one |
| "Instant" alerts were offered | Removed: the job runs once a day. Existing ones are shown as daily |

**Limit:** the daily job checks 20 saved searches per run, in rotation. With more than 20 active searches, each is checked less than once a day. Raise the limit or run the job more often as use grows.

No alert was sent during testing.
