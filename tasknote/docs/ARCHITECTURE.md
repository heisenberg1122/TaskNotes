# TaskNote architecture

## Mobile application

Expo Router provides an authentication stack and protected native tab/detail stacks. Until SecureStore restoration completes the app shows loading state. Signed-out sessions cannot mount task/note routes. Login/logout clear the TanStack Query cache; query keys include the user ID. Session expiry removes protected routes. Cloud errors never activate mock mode.

Forms use React Hook Form with Zod and native controls. Reusable components use the provided blue/amber palette, rounded cards, safe areas, keyboard avoidance, accessible labels and 44–50 point touch targets. Screens include loading skeletons, empty states, errors, destructive confirmations and refresh controls. Records are rendered from services; there are no seeded records or hardcoded dashboard statistics.

`AuthService` has development MockAuth and production CognitoAuth implementations. MockAuth is guarded by `__DEV__`; development accounts use salted verifiers in SecureStore. Cloud authentication talks directly to Cognito's public HTTPS JSON API using the public client ID, password and refresh authentication flows. It does not use IAM credentials or store production passwords. Access and refresh tokens are kept in SecureStore. Refresh requests are deduplicated and invalid refresh sessions are cleared. Network failures surface to the user.

`DataService` has LocalData and CloudData adapters. LocalData namespaces one AsyncStorage document by user, validates mutations, serializes writes, and checks note ownership inside that document. CloudData uses access-token Authorization, timeouts and paginated API reads. Form drafts are not stored until saved. Preferences are separate per-user AsyncStorage records.

Date-only deadlines remain YYYY-MM-DD strings. Daily filters and the calendar construct dates using device local year/month/day; ISO timestamps represent instants. Updating an existing due date moves its reminder by the same local calendar-day offset, retaining the selected local time where possible around daylight-saving changes. Reminder dates can also be chosen independently.

Expo Notifications are device-local. The scheduler reconciles task reminder values against scheduled notifications, deduplicates matching records, cancels stale/completed/deleted reminders, and schedules future pending/in-progress tasks only. A serialized reconciliation queue prevents duplicate native notifications from concurrent screen updates. Disabling notifications or logging out cancels that user's scheduled reminders. Notification taps verify current user and task availability before routing.

## Backend

`handlers/router.ts` maps the 14 explicit routes, validates request shape, extracts the verified JWT subject and returns consistent envelopes. `services/tasknote.ts` owns timestamps, status transitions and link ownership. The repository interface supports MemoryRepository for local tests and DynamoRepository for deployment.

DynamoDB operations always include the authenticated owner partition and record sort key. Listing uses Query (never Scan), limits and cursors. SDK v3 DocumentClient removes undefined properties. Conditional writes prevent accidental recreation after a concurrent delete; concurrent edits otherwise use last-writer-wins. The simple project does not implement version conflicts or transactional note conversion. Links are intentionally soft references so deletion/races cannot make tasks inaccessible.

`handlers/index.ts` constructs only the DynamoDB adapter and is bundled to `backend/dist/index.js`. The localhost entry point imports the mock repository and router but never imports this cloud entry point. No AWS request occurs in the local harness or mock tests. AWS SDK tests inject a mocked client.

## Infrastructure boundary

SAM proposes Cognito, a public app client, authenticated HTTP API, one Lambda, two DynamoDB tables, retained data, CloudWatch groups, and a table/log-scoped execution role. One function keeps the project small while retaining route/module separation. No Users table, cloud notification service, VM or container layer is required.

Deployment, cloud settings and credentials belong entirely to the assigned AWS developer. See [AWS-HANDOFF.md](AWS-HANDOFF.md). No infrastructure command is required for local development.
