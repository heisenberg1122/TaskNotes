# Infrastructure proposal

`template.yaml` is source for review by the assigned AWS developer. No AWS configuration or deployment has been performed.

The template proposes an email-based Cognito pool/public client, two DynamoDB tables, a scoped Lambda execution role, one Node.js Lambda, an HTTP API with JWT authorization, log groups and outputs. Each route uses HTTP API payload 2.0. See the [API contract](../docs/API.md) and [handoff checklist](../docs/AWS-HANDOFF.md).

Before the AWS developer packages the template, build `backend/dist/index.js` using backend `npm run build`. `CodeUri` resolves relative to this template. This build only bundles source locally and does not contact AWS.

Parameters: AppName, Environment, TasksTableName, NotesTableName, LogRetentionDays. Table names must differ between stacks. Template outputs include all four public mobile configuration values, table names and function/log identifiers.

Local `npm test` parses the YAML and checks the proposed routes/security settings. That does not validate the CloudFormation/SAM transform, region support, IAM provisioning, quotas, log delivery or live JWT behavior. Those checks remain the AWS developer's responsibility. Reference: [SAM JWT authorizers](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-controlling-access-to-apis-oauth2-authorizer.html).
