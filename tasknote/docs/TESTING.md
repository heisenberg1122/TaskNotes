# Local verification and acceptance

Verified locally on December 9, 2026 using Windows, Node 24 and npm 11. No AWS integration was exercised.

Results: **14 backend tests, 16 mobile service tests and 5 rendered/native-bridge tests passed (35 total)**. Both TypeScript checks, the Lambda build, Expo dependency validation and all 20 Expo Doctor checks passed. Android development and minified production JavaScript bundles were generated locally. The production bundle used explicit dummy configuration values under `example.invalid`; it did not contact or verify any AWS service. Native APK compilation/install was not performed.

The UI tests exercise protected deep links, form errors, registration/verification/login, task creation/completion, restored sessions, notes/pinning/conversion/unlinking, all five tabs and persisted theme selection. Native storage/notification modules are mocked. The localhost HTTP smoke test needs loopback networking; this environment required running that test outside its network-restricted sandbox.

## Automated checks

| Check                            | Purpose                                                                                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend `npm test`               | HTTP API CRUD/status, validation, ownership, linking/conversion, pagination, safe errors, mocked SDK and YAML structure                        |
| Backend `npm run build`          | Strict TypeScript and self-contained Lambda bundle                                                                                             |
| Mobile `npm test`                | Mock auth/session/reset, persistence adapters, isolation, forms, dashboard, local dates/calendar, notification scheduler and mocked cloud HTTP |
| Mobile `npm run typecheck`       | All native routes/forms/services compile                                                                                                       |
| Mobile `npm run test:ui`         | Rendered authentication/navigation checks with native storage/notification mocks                                                               |
| `npx expo install --check`       | SDK native dependency compatibility                                                                                                            |
| Android Expo export with `--dev` | Metro resolves and bundles native application code                                                                                             |

Persistence tests recreate repositories/auth services against a retained storage adapter; they verify serialization/rehydration, not real device disk behavior. Reminder tests use a mocked native adapter, not OS delivery. Cloud tests replace fetch/SDK calls and never contact Cognito/DynamoDB. SAM tests parse YAML and inspect declarations, not the AWS transform.

## Required Android device acceptance

Use a phone/emulator with Expo SDK 58 support. Test at approximately 320, 360 and 412 dp widths and with large system text. Android tooling/device was unavailable in the development environment, so these checks remain pending.

1. Register a local user, verify with 123456, reject a wrong password, sign in, force-close/reopen and restore the session. Open task/note deep links while logged out and verify they cannot show private data.
2. Create, open, edit, complete, reopen and delete a task. Test every status, priority, view, search/filter/sort option and confirmation cancellation.
3. Create independent notes of each color/category, edit content, pin/unpin, search/sort and delete.
4. Convert a note, edit its prefilled task draft, save, open the linked note and unlink it. Link an existing task through note details. Delete a linked note and verify its task survives.
5. Restart the app and verify tasks, notes and theme/notification preferences survive on the same installation. Sign in as a second user and verify isolation.
6. Compare dashboard counts/progress with stored records, including no tasks, all completed, today's, past and future deadlines.
7. Navigate months/leap-year February. Select marked/unmarked dates, open task details and verify dates near local midnight.
8. Deny notification permission and verify the explanation/recovery. Allow it, schedule a reminder a few minutes ahead, background the app and observe delivery. Tap it and verify task navigation.
9. Edit deadline/reminder, complete/reopen, delete, disable reminders and log out; inspect pending notifications and confirm cancellation/rescheduling. Test device restart and battery-saving behavior. OS timing is not guaranteed.
10. Test keyboard visibility, scrolling, safe areas, native date/time pickers, large text, dark mode and every bottom tab on a small Android display.
11. In cloud mode with absent configuration, show a configuration error. With deployed configuration (AWS developer only), test network failures and expired sessions without mock fallback.

Cloud acceptance is listed in AWS-HANDOFF.md. Do not report AWS integration or native Android delivery as tested until those checks are performed.

## Dependency review

Zod was updated to a patched v4 release. Expo's fingerprint tool uses an explicit patched minimatch override. Backend runtime dependency auditing reported no vulnerabilities. The mobile dependency tree still reports moderate advisories in the Jest/glob/minimatch testing-tool chain (including optional test peers pulled through Expo Router). No high or critical findings remained in the latest audit. These tools are not imported by application screens; the AWS/mobile developer should recheck and update compatible tooling before release. No forced framework downgrade was used to silence the audit.
