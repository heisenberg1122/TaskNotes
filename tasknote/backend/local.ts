import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import type { APIGatewayProxyEventV2WithJWTAuthorizer as APIGatewayProxyEventV2 } from 'aws-lambda';
import { MemoryRepository } from './repositories/memory';
import { TaskNoteService } from './services/tasknote';
import { createHandler } from './handlers/router';
if (process.env.NODE_ENV === 'production' || process.env.AWS_LAMBDA_FUNCTION_NAME)
  throw Error('Local harness cannot run in production.');
const handler = createHandler(new TaskNoteService(new MemoryRepository()));
const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > 65536) {
      res.writeHead(413);
      res.end();
      return;
    }
  }
  // Only this localhost harness accepts a development identity header.
  const u = req.headers['x-local-user'];
  const event = {
    version: '2.0',
    rawPath: url.pathname,
    body,
    isBase64Encoded: false,
    queryStringParameters: Object.fromEntries(url.searchParams),
    requestContext: {
      requestId: randomUUID(),
      http: { method: req.method },
      authorizer: { jwt: { claims: { sub: typeof u === 'string' ? u : '' }, scopes: [] } },
    },
  } as unknown as APIGatewayProxyEventV2;
  const r = await handler(event);
  res.writeHead(r.statusCode ?? 200, r.headers as Record<string, string>);
  res.end(r.body);
});
server.listen(Number(process.env.LOCAL_PORT ?? 3001), '127.0.0.1', () => {
  const address = server.address();
  console.log(
    `TaskNote mock API: http://127.0.0.1:${typeof address === 'object' && address ? address.port : 3001} (x-local-user header; memory only)`,
  );
});
