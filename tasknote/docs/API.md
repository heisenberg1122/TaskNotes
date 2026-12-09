# TaskNote HTTP API

API Gateway HTTP API payload v2. Every deployed route requires the verified Cognito access token in `Authorization: Bearer <access token>`. The default JWT authorizer verifies issuer/client audience and requires `aws.cognito.signin.user.admin` scope, which is included by Cognito password authentication. ID tokens must be rejected. The handler reads only `requestContext.authorizer.jwt.claims.sub` for `userId`.

## Routes

| Method | Path                              | Body / result                         |
| ------ | --------------------------------- | ------------------------------------- |
| GET    | `/tasks`                          | Paginated task records                |
| GET    | `/tasks/{taskId}`                 | One task                              |
| POST   | `/tasks`                          | Create task; 201                      |
| PATCH  | `/tasks/{taskId}`                 | Partial editable task fields          |
| PATCH  | `/tasks/{taskId}/status`          | `{ "status": "COMPLETED" }`           |
| DELETE | `/tasks/{taskId}`                 | `{ "deleted": true }`                 |
| GET    | `/notes`                          | Paginated note records                |
| GET    | `/notes/{noteId}`                 | One note                              |
| POST   | `/notes`                          | Create note; 201                      |
| PATCH  | `/notes/{noteId}`                 | Partial editable note fields          |
| DELETE | `/notes/{noteId}`                 | `{ "deleted": true }`; tasks survive  |
| POST   | `/notes/{noteId}/convert-to-task` | Optional editable task overrides; 201 |
| PATCH  | `/tasks/{taskId}/link-note`       | `{ "linkedNoteId": "<note UUID>" }`   |
| DELETE | `/tasks/{taskId}/link-note`       | Remove link, keep note; returns task  |

Lists take only `limit` (integer 1–100, default 50) and opaque `cursor`. Results are `{ "items": [...], "nextCursor": "..." }`; absent cursor means the last page. Cursors are bound to an owner, validated on receipt, and must not be interpreted by callers. The mobile cloud adapter follows all pages and performs search/filter/sort locally. Ordering of API pages is by UUID sort key, not by date. This is suitable for small personal datasets.

## Editable records

Task creation example:

```json
{
  "title": "Review lecture notes",
  "description": "Focus on chapter two",
  "status": "PENDING",
  "priority": "MEDIUM",
  "dueDate": "2027-01-15"
}
```

`title` is required (trimmed, 1–160 characters). `description` defaults to empty, maximum 10,000. `status` is PENDING/IN_PROGRESS/COMPLETED (default PENDING); `priority` LOW/MEDIUM/HIGH (default MEDIUM). `dueDate` is an optional real YYYY-MM-DD calendar date, `reminderAt` an optional ISO timestamp with timezone, and `linkedNoteId` an optional UUID owned by the same user. `null` clears an optional field; omission on PATCH preserves it. The service assigns UUID, owner and ISO creation/update/completion timestamps. Reopening clears `completedAt`.

Note creation example:

```json
{
  "title": "Project ideas",
  "content": "Build a study planner",
  "category": "School",
  "color": "mint",
  "isPinned": true
}
```

`title` is required (1–160). `content` defaults to empty (maximum 30,000), `category` to Personal (1–40), `color` to sand (sand/blue/mint/rose/lavender), `isPinned` to false. Notes have no required task relationship. PATCH preserves omitted properties. Unknown fields and client-supplied ownership, identifiers and timestamps are rejected.

Conversion defaults title and description to the source note. Overrides let the mobile draft be edited before saving. Conversion always links the new task to its source note and retains the original. A repeated conversion request creates another task; creation requests are not idempotent.

Links are validated within the caller's partition. Deleted notes are soft references in cloud tasks: an old `linkedNoteId` may remain, and the mobile screen displays a removed-note state with an unlink action. Local deletion clears links in the same stored document. Neither behavior deletes tasks. A concurrent deletion after validation can also leave a soft reference.

## Envelopes and errors

Success: `{ "data": <result>, "requestId": "..." }`.

Error: `{ "error": { "code": "VALIDATION_ERROR", "message": "..." }, "requestId": "..." }`.

| Status | Meaning                                                |
| ------ | ------------------------------------------------------ |
| 200    | Read, update or delete success                         |
| 201    | Task/note created or converted                         |
| 400    | Invalid JSON, schema, UUID, date or cursor             |
| 401    | Missing/expired authentication                         |
| 404    | Missing route/record, including another owner's record |
| 409    | Conditional identifier collision                       |
| 413    | Request body exceeds 64 KiB                            |
| 500    | Generic internal error; use request ID for diagnostics |

Responses set `cache-control: no-store`. Internal logs contain request ID and error class, not bodies or tokens. API Gateway authorizer/throttling errors may use the gateway's own JSON envelope; the mobile adapter handles missing API error envelopes. Native requests require no browser CORS policy.

For local HTTP testing only, supply `x-local-user` to the localhost server instead of tokens. This mechanism is absent from the Lambda entry point.
