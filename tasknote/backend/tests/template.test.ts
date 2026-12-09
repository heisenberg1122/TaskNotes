import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDocument } from 'yaml';
test('SAM YAML parses locally and declares exactly the implemented authenticated routes', () => {
  const raw = readFileSync('../infrastructure/template.yaml', 'utf8');
  const doc = parseDocument(raw, {
    customTags: ['!Ref', '!Sub', '!GetAtt'].map((tag) => ({ tag, resolve: (s: string) => s })),
  });
  assert.equal(doc.errors.length, 0);
  const template = doc.toJS();
  assert.equal(template.Transform, 'AWS::Serverless-2016-10-31');
  const events = Object.values(template.Resources.ApiFunction.Properties.Events) as any[];
  assert.equal(events.length, 14);
  assert.ok(
    events.every((e) => e.Type === 'HttpApi' && e.Properties.PayloadFormatVersion === '2.0'),
  );
  assert.equal(template.Resources.Api.Properties.Auth.DefaultAuthorizer, 'CognitoJwt');
  assert.equal(template.Resources.UserPoolClient.Properties.GenerateSecret, false);
  const actions =
    template.Resources.FunctionRole.Properties.Policies[0].PolicyDocument.Statement.flatMap(
      (s: any) => s.Action,
    );
  assert.ok(!actions.includes('dynamodb:Scan'));
  assert.ok(!actions.includes('*'));
  assert.equal(template.Resources.TasksTable.Properties.KeySchema[0].AttributeName, 'userId');
});
