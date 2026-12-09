# AWS developer handoff

**Prepared source only. No AWS console, CLI, credentials, resources or deployments were used during application development.** This checklist is for the separately assigned AWS developer. Cloud behavior has not been validated against deployed services.

## Proposed services and settings

| Service               | Configuration                                                                        |
| --------------------- | ------------------------------------------------------------------------------------ |
| Cognito               | Email sign-in/verification/recovery, required name, case-insensitive email           |
| Public Cognito client | No secret, USER_PASSWORD_AUTH + REFRESH_TOKEN_AUTH, revocation enabled               |
| API Gateway HTTP API  | Payload 2.0, default JWT authorizer, all 14 explicit routes                          |
| Lambda                | Node.js 22, x86_64, 256 MB, 15 sec, bundled `index.handler`                          |
| DynamoDB              | On-demand, encrypted, point-in-time recovery; two tables                             |
| CloudWatch            | API access log and Lambda log groups, parameterized retention                        |
| IAM                   | GetItem/Query/PutItem/DeleteItem on the two tables; writes to the function log group |

The proposed password policy matches the mobile validator (8+, upper/lower/number, symbols optional). Configure working Cognito email delivery and check quotas/delivery in the target environment. MFA/custom authentication challenges and hosted OAuth are outside the current client UI. Do not enable incompatible challenge-only policies without extending the client.

Use a unique AppName/Environment and unique table names for each stack. Defaults are `TaskNoteTasks` (`userId` partition, `taskId` sort) and `TaskNoteNotes` (`userId` partition, `noteId` sort). Both keys are strings. Non-key fields are listed in [API.md](API.md) and the TypeScript interfaces. There is no Users table; Cognito owns accounts. UUIDs identify notes/tasks and Cognito `sub` owns partitions.

## Source and deployment artifact

- Router: `backend/handlers/router.ts`; entry: `backend/handlers/index.ts`.
- Task/note handler directories re-export the common handler; there is one deployed function.
- Run backend `npm ci`, `npm test`, and `npm run build` locally to create the self-contained `backend/dist/index.js` plus source map.
- SAM template: `infrastructure/template.yaml`, `CodeUri: ../backend/dist/`, `Handler: index.handler`.
- The AWS developer reviews the template, runtime support, SAM transform, IAM, parameter values and costs with their own approved deployment process. No deployment command was executed or embedded in automation here.
- Retain policies protect both tables and the user pool on stack deletion/replacement. The AWS developer must plan intentional cleanup and backups separately.

## JWT and IAM review

The HTTP API JWT issuer is the deployed pool URL and the audience is the public application client. The required `aws.cognito.signin.user.admin` scope prevents accepting Cognito ID tokens as API credentials. Confirm that password/refresh access tokens contain the required scope in the target pool. Every route inherits the authorizer, and Lambda invocation permissions must be restricted to API Gateway. Never expose a direct Lambda URL without the same authentication boundary.

The handler trusts only the gateway's verified JWT subject. Body/query/header user identities cannot select another partition. Lambda's role is shared by requests, so per-user isolation is enforced in the service/repository layer rather than IAM session tags. The role contains no table Scan, table management, Cognito administration or wildcard DynamoDB permissions. CloudWatch stream permissions are restricted to the explicit function log group.

## Values to return to the mobile developer

| Deployment output / setting                               | Mobile environment variable        |
| --------------------------------------------------------- | ---------------------------------- |
| ApiUrl (HTTPS, default stage base URL, no trailing route) | `EXPO_PUBLIC_API_URL`              |
| AwsRegion                                                 | `EXPO_PUBLIC_AWS_REGION`           |
| CognitoUserPoolId                                         | `EXPO_PUBLIC_COGNITO_USER_POOL_ID` |
| CognitoClientId (public; no secret)                       | `EXPO_PUBLIC_COGNITO_CLIENT_ID`    |
| Select cloud mode for the release                         | `EXPO_PUBLIC_APP_MODE=cloud`       |

Also return TasksTableName, NotesTableName, LambdaFunctionName, LambdaHandler, ApiLogGroup and FunctionLogGroup for diagnostics/handoff records. Lambda receives `TASKS_TABLE`, `NOTES_TABLE`, `NODE_ENV=production` from the template; AWS supplies its runtime region. No access key, account password, IAM role credentials or client secret belongs in Expo public variables or the repository.

Restart Metro after changing public environment values, and rebuild production apps after changing them. Run `npm run check:release` with environment values loaded into the shell; Expo's config additionally enforces release mode during production builds.

## Cloud integration acceptance checklist

- [ ] Review/validate the SAM transform and generated resources using the AWS developer's tooling.
- [ ] Confirm unique parameter names, resource retention, encryption, recovery, log retention and least-privilege permissions.
- [ ] Deploy using the AWS developer's authorized account/process and return every output above.
- [ ] Confirm public client has no secret and password + refresh flows match the mobile adapter.
- [ ] Register, receive email, verify, sign in, refresh, reset password, restore and globally sign out.
- [ ] Reject missing, malformed, expired, wrong-issuer, wrong-client and ID tokens on every API route.
- [ ] With two users, test list/get/update/delete, linking, conversion and cursors for isolation.
- [ ] Run all task/note CRUD, nullable-field clearing and completion/reopen scenarios against DynamoDB.
- [ ] Exercise pagination beyond 100 items; mobile lists must include later pages.
- [ ] Delete a linked note; task must still open, show removed-note state and allow unlinking.
- [ ] Verify logs have request IDs and contain no passwords, request bodies or JWTs.
- [ ] Test timeout/offline errors, refresh failure and retry behavior with no mock fallback.
- [ ] On Android, test email/password inputs, keyboard, small screens, dark mode, calendar and native date/time selectors.
- [ ] Verify local notifications on hardware (permission denial, edit due date, edit reminder, complete, reopen, delete, disable and logout).
- [ ] Run dependency/build checks and ensure release builds reject mock mode before distribution.

Cloud support is ready for integration work, not a claim of successful deployed integration.
