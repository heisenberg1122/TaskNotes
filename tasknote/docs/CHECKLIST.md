# Development checklist

`[x]` means implemented in source. Runtime/cloud acceptance is tracked separately below and in TESTING.md.

## Phase 1 — Foundation

- [x] Preserve empty repository; create requested tasknote/mobile/backend/infrastructure architecture.
- [x] Expo SDK-compatible packages, TypeScript, Router layouts and five native tabs.
- [x] Reusable theme, safe-area screens, forms, cards, loading/empty/error states and confirmations.

## Phase 2 — Screens and features

- [x] Login, registration, verification, forgot/reset, logout, protected stacks and session loading.
- [x] Dashboard with actual stored statistics, progress, deadlines and notes.
- [x] Task CRUD, complete/reopen, priorities, date/time selection, search/filter/sort and all requested views.
- [x] Note CRUD, category/color, pinning, search/sort and independent notes.
- [x] Editable note-to-task drafts, links/unlinks, linked-record navigation and graceful note deletion.
- [x] Local monthly calendar, selected day, marked dates and upcoming deadlines.
- [x] Profile, statistics, theme preferences and notification preferences.

## Phase 3 — Local operation

- [x] Development-only mock auth and SecureStore sessions/verifiers.
- [x] Per-user AsyncStorage persistence with serialized writes and validation.
- [x] Shared service contracts, TanStack Query caching and owner-scoped keys.
- [x] Optional local reminder permissions, scheduling, rescheduling and cancellation.

## Phase 4 — Backend

- [x] Fourteen Lambda-compatible v2 routes, services and repository abstraction.
- [x] JWT subject ownership, validation, UUIDs/timestamps, pagination and error envelopes.
- [x] AWS SDK v3 DynamoDB adapter and mock-repository HTTP harness.
- [x] Cloud Cognito/HTTP adapters, access tokens, refresh and fail-closed configuration.

## Phase 5 — AWS preparation

- [x] Proposed SAM template, environment examples, API and architecture docs.
- [x] AWS handoff values and integration acceptance checklist.
- [ ] AWS developer validates the template transform and deploys infrastructure separately.

## Phase 6 — Verification

- [x] Backend mock/SDK tests and mobile service/domain tests.
- [x] TypeScript checks and local Lambda bundle.
- [x] Android development JavaScript bundle.
- [x] Rendered route/authentication/task/note/theme tests, Expo Doctor and production Android JavaScript bundle with dummy cloud values.
- [ ] Native Android hardware/emulator acceptance, including real notification delivery.
- [ ] Cloud end-to-end integration after the AWS developer provides infrastructure.

See TESTING.md for exact commands, results and remaining manual scenarios.
