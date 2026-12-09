# Infrastructure deployment

`template.yaml` defines TaskNote's serverless backend: an email-based Cognito user pool and public mobile client, two on-demand DynamoDB tables (`TaskNoteTasks`, `TaskNoteNotes` with SSE enabled and PITR disabled for `dev`), a least-privilege Lambda execution role, one Node.js 22 Lambda (`index.handler`), an HTTP API v2 with Cognito JWT authorization (`aws.cognito.signin.user.admin`), CloudWatch log groups (7-day retention in `dev`), and CloudFormation outputs. See the [API contract](../docs/API.md) and [handoff checklist](../docs/AWS-HANDOFF.md).

## Deployed dev environment (`ap-southeast-2`)

- **Region:** `ap-southeast-2` (Sydney)
- **Stack name:** `tasknote-dev`
- **Parameters:** `AppName=tasknote`, `Environment=dev`, `TasksTableName=TaskNoteTasks`, `NotesTableName=TaskNoteNotes`, `LogRetentionDays=7`

## Redeploying updates

1. Build and test the backend bundle locally:
   ```powershell
   cd tasknote/backend
   npm ci
   npm test
   npm run build
   ```
2. Validate and deploy via AWS SAM using your authenticated non-root profile:
   ```powershell
   cd ../infrastructure
   sam validate --lint --template-file template.yaml --region ap-southeast-2
   sam deploy --template-file template.yaml `
     --stack-name tasknote-dev `
     --region ap-southeast-2 `
     --profile tasknote `
     --capabilities CAPABILITY_IAM `
     --resolve-s3 `
     --parameter-overrides AppName=tasknote Environment=dev TasksTableName=TaskNoteTasks NotesTableName=TaskNoteNotes LogRetentionDays=7 `
     --tags Project=TaskNote Environment=dev ManagedBy=SAM
   ```

## Cleanup

Because `TasksTable`, `NotesTable`, and `UserPool` have `DeletionPolicy: Retain`, deleting the CloudFormation stack removes the API Gateway, Lambda, IAM role, and log groups while preserving data until you explicitly remove the retained resources:

```powershell
aws cloudformation delete-stack --stack-name tasknote-dev --region ap-southeast-2 --profile tasknote
aws cloudformation wait stack-delete-complete --stack-name tasknote-dev --region ap-southeast-2 --profile tasknote
```

Then, only if you want to permanently destroy retained dev data, delete `TaskNoteTasks`, `TaskNoteNotes`, the Cognito User Pool, and the managed SAM S3 bucket.
