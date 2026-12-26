# Property25 — Front-end security review

26 December 2026. Tested on a local production build with invented fixture data. Nothing here was tested on the live site, committed or deployed.

A defensive review of the source and of the local build. No attack was made on any live system.

## Result

**Three data leaks were found and closed** (F-02, F-03 and F-04 in the [issue register](PROPERTY25_COMPLETE_ISSUE_REGISTER.md)). They remain on the live site until this is deployed. No secret was found in tracked files.

| Area | Finding |
|---|---|
| Secrets | none in tracked files or in public environment names |
| Sign-in | server session in an HttpOnly cookie; no token in browser storage |
| Access rules | checked on the server; 7 cross-role attempts and 1 foreign enquiry were refused |
| Form posts from other sites | 238 changing routes reviewed. Browser routes check the origin. The exceptions are signed webhooks, mobile token routes, policy reports and one calculator without data |
| Admin routes | every one checks the account |
| Browser storage | listing ids, filters and flags; no names, phones or addresses |
| HTML and scripts from users | structured data is escaped; no unescaped user text found |
| Redirects | only to paths inside the site |
| Uploads | refused by content, not by name: unit tests cover SVG, HTML and disguised programs. Real storage was not available |
| Private photos | refused without sign-in, original and resized |
| Error messages | plain text; no stack traces |
| Console | no leftover debug logging |
| Headers | frame, type, referrer and permission headers present; strict transport only in production |

## Dependencies

`npm audit` for production packages on 26 December 2026: 9 advisories: 6 high, 3 moderate

| Package | Exposure here | Advice |
|---|---|---|
| `@grpc/grpc-js` (through Firebase) | the affected Firestore part is not used | `npm audit fix` |
| `mongodb` | affects a sign-in method that is not used | `npm audit fix` |
| `postcss` inside Next | used only while building | solved by Next 16 |
| `zod` | crafted input can use much memory; request sizes are limited | plan the upgrade |

No package was changed, because upgrades need their own test round.

## Recommended

1. Deploy, to close the leaks.
2. Run `npm audit fix` on a branch and repeat the tests.
3. Turn on the content policy (`CSP_ENFORCE=true`) after watching its reports.
