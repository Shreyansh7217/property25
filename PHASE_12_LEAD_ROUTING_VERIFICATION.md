# Phase 12 — Lead routing verification

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.** Local fixture accounts; no real enquiry was created and no message was sent.

| Enquiry | Owner | Broker | Developer | Admin | Buyer |
|---|---|---|---|---|---|
| Visit request, owner's listing | **sees** | no | no | sees | sees |
| Callback, broker's listing | no | **sees** | no | sees | sees |
| Brochure, developer's project (guest) | no | no | **sees** | sees | no |

Also checked: an owner cannot read or change a broker's enquiry (403); seven attempts to use another role's address are refused; missing consent, a past visit time and a repeat request are refused in plain words. Result on the final build: 18 of 18 pass.

## Fixed

- The email to developers linked to an admin page they cannot open. It now opens their own leads.
- One lead whose enquiry record was missing made the broker's whole list fail. It is now skipped.
- An advertiser without a name was called "Verified Advertiser". It now says "Advertiser".
