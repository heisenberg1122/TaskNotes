# TaskNote

Personal tasks and notes in one native mobile application. Built with Expo SDK 58, React Native 0.88, TypeScript, Expo Router, TanStack Query, React Hook Form and Zod. Android and iOS targets only; no web application or administrator panel.

**AWS resources have not been created, accessed, configured or deployed.** Cloud adapters and the SAM template are prepared for a separate AWS developer. Cloud integration remains unverified until that developer deploys and tests it.

## Run locally

Use Node.js 24 LTS, npm, and an Android device with an Expo Go version that supports SDK 58, or a local Android development build. A physical phone is the easiest starting point. The phone and computer must be on the same network.

From the repository root in PowerShell:

```powershell
cd tasknote/mobile
npm ci
Copy-Item .env.example .env
npm start
```

Scan the Expo QR code on the phone. For an already configured Android emulator, use `npm run android`. Native Android tooling is only needed for an emulator/development build. Expo Go compatibility depends on the SDK installed on the device. The application has no active AWS dependency in mock mode.

1. Create an account with a name, email, and password of at least eight characters containing uppercase, lowercase and a number.
2. Enter development verification code **123456**; no email is sent locally.
3. Sign in. Create tasks and notes, convert a note to a task, set deadlines, and view the calendar.
4. Use Profile to change appearance or enable local reminders. Android may ask for notification permission.
5. Restart Expo/the app and sign in again if necessary. Records and preferences remain on the same installation.

Mock accounts are for development. Their salted password verifiers and sessions are kept in SecureStore, separate from production Cognito sessions. Tasks, notes, and non-sensitive preferences use AsyncStorage. Mock credentials must never be used for real accounts. Clearing app data/uninstalling loses local records. There is no mock-to-cloud data migration.

## Optional local HTTP API

The mobile mock adapter persists directly to AsyncStorage; it does **not** need this server. The server exercises the backend service/handler code independently using an in-memory repository.

```powershell
cd tasknote/backend
npm ci
npm run dev
```

In a second terminal:

```powershell
Invoke-RestMethod http://127.0.0.1:3001/tasks -Headers @{'x-local-user'='student-local'}
Invoke-RestMethod http://127.0.0.1:3001/tasks -Method Post -Headers @{'x-local-user'='student-local'} -ContentType 'application/json' -Body '{"title":"Read chapter 2"}'
```

The local server listens only on `127.0.0.1`, discards records on restart, refuses production execution, and accepts `x-local-user` solely as a test identity. The deployed handler never accepts that header. Stop it with Ctrl+C.

## Verify locally

```powershell
cd tasknote/backend
npm test
npm run build

cd ../mobile
npm run typecheck
npm test
npm run test:ui
npx expo install --check
npx expo export --platform android --dev --no-minify --max-workers 2
```

The Android export above checks a development JavaScript bundle; it does not create an APK or prove native runtime behavior. Do not distribute that development export. Production builds reject mock mode both in the Expo config and at runtime. See [testing results and device acceptance steps](docs/TESTING.md).

## What is implemented

- Validated registration, verification, login, password reset, secure session restoration, protected routes and logout.
- Dashboard derived from stored tasks and notes, with daily focus, overdue/upcoming work, completion progress, recent and pinned notes.
- Task CRUD, statuses, priorities, dates, reminders, search, views, filtering, sorting and note links.
- Note CRUD, categories, colors, pinning, search, sorting, conversion with an editable task draft and linking to existing tasks.
- Local monthly calendar with marked task dates and task navigation.
- Per-user light/dark/system preferences, local notification permissions, scheduling, cancellation and rescheduling.
- Local persistent mock repositories; Lambda HTTP API v2 handler, services, repository interfaces, DynamoDB SDK v3 adapter, paginated lists and ownership checks.
- Proposed SAM infrastructure, environment examples, API contracts, architecture, test plan and AWS handoff.

## Structure

```text
tasknote/
├── mobile/
│   ├── app/
│   │   ├── (auth)/       # Login, registration, verify, forgot/reset
│   │   ├── (tabs)/       # Home, Tasks, Notes, Calendar; center create action
│   │   ├── create.tsx    # Native sheet: add a task or a note
│   │   ├── profile.tsx   # Open from the top-right avatar
│   │   ├── task/         # New, details, edit/[id]
│   │   └── note/         # New, details, edit/[id]
│   ├── components/      # Native forms, cards, date/time controls
│   ├── services/        # Auth/data abstractions, mock/cloud adapters
│   ├── hooks/           # App/session/theme and TanStack Query
│   ├── types/
│   ├── assets/
│   ├── scripts/
│   ├── tests/
│   ├── app.json
│   ├── app.config.ts
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── handlers/{tasks,notes}/
│   ├── services/
│   ├── repositories/    # Memory and DynamoDB adapters
│   ├── utils/
│   ├── tests/
│   ├── local.ts
│   ├── build.mjs
│   ├── .env.example
│   └── package.json
├── infrastructure/{template.yaml,README.md}
├── docs/{API,ARCHITECTURE,AWS-HANDOFF,CHECKLIST,TESTING}.md
└── README.md
```

## Cloud preparation and limitations

The AWS developer supplies the four public configuration values in [AWS-HANDOFF.md](docs/AWS-HANDOFF.md), reviews/deploys the template, and completes the integration checklist. Switch `EXPO_PUBLIC_APP_MODE` to `cloud` only with valid configuration. Public values never include access keys, secrets or IAM credentials.

Cloud mode requires network access and Cognito email delivery. It has no offline write queue, MFA/custom challenge UI, rich-text editor or background synchronization. A cloud reminder is scheduled on a device only after that device loads the task; each device maintains its own notifications. Android delivery timing depends on OS battery/notification policies. Native device testing and deployment validation remain required.

The [test report](docs/TESTING.md) also records remaining moderate advisories in the mobile testing-tool dependency chain for release review.

Design and dependencies follow [Expo SDK documentation](https://docs.expo.dev/versions/latest/). The proposed authorization structure follows the [AWS SAM JWT authorizer example](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-controlling-access-to-apis-oauth2-authorizer.html).
