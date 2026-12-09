import type {
  APIGatewayProxyEventV2WithJWTAuthorizer as APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import { ZodError } from 'zod';
import { TaskNoteService } from '../services/tasknote';
import { ApiError } from '../utils/errors';
import { response } from '../utils/response';
import { idSchema, statusSchema, linkSchema, pageSchema } from '../utils/validation';
export function createHandler(service: TaskNoteService) {
  return async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyStructuredResultV2> => {
    const requestId = event.requestContext.requestId;
    try {
      // API Gateway's JWT authorizer must verify issuer/audience/access-token scope before invocation.
      const u = event.requestContext.authorizer?.jwt?.claims?.sub;
      if (typeof u !== 'string' || !u)
        throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.');
      const method = event.requestContext.http.method;
      const parts = event.rawPath.replace(/\/$/, '').split('/').filter(Boolean);
      const [kind, id, action] = parts;
      if (!['tasks', 'notes'].includes(kind) || parts.length > 3)
        throw new ApiError(404, 'NOT_FOUND', 'Route not found.');
      if (id) idSchema.parse(id);
      const body = () => {
        try {
          const raw = event.isBase64Encoded
            ? Buffer.from(event.body ?? '', 'base64').toString()
            : (event.body ?? '{}');
          if (Buffer.byteLength(raw) > 65536)
            throw new ApiError(413, 'TOO_LARGE', 'Request body is too large.');
          return JSON.parse(raw);
        } catch (e) {
          if (e instanceof ApiError) throw e;
          throw new ApiError(400, 'INVALID_JSON', 'Request body must be JSON.');
        }
      };
      let data: unknown;
      let status = 200;
      if (!id && method === 'GET') {
        const p = pageSchema.parse(event.queryStringParameters ?? {});
        data =
          kind === 'tasks'
            ? await service.repo.listTasks(u, p.limit, p.cursor)
            : await service.repo.listNotes(u, p.limit, p.cursor);
      } else if (!id && method === 'POST') {
        data =
          kind === 'tasks'
            ? await service.createTask(u, body())
            : await service.createNote(u, body());
        status = 201;
      } else if (id && !action && method === 'GET')
        data = kind === 'tasks' ? await service.task(u, id) : await service.note(u, id);
      else if (id && !action && method === 'PATCH')
        data =
          kind === 'tasks'
            ? await service.updateTask(u, id, body())
            : await service.updateNote(u, id, body());
      else if (id && !action && method === 'DELETE') {
        if (kind === 'tasks') await service.deleteTask(u, id);
        else await service.deleteNote(u, id);
        data = { deleted: true };
      } else if (kind === 'tasks' && id && action === 'status' && method === 'PATCH')
        data = await service.updateTask(u, id, statusSchema.parse(body()));
      else if (kind === 'tasks' && id && action === 'link-note' && method === 'PATCH')
        data = await service.updateTask(u, id, linkSchema.parse(body()));
      else if (kind === 'tasks' && id && action === 'link-note' && method === 'DELETE')
        data = await service.updateTask(u, id, { linkedNoteId: null });
      else if (kind === 'notes' && id && action === 'convert-to-task' && method === 'POST') {
        data = await service.convert(u, id, body());
        status = 201;
      } else throw new ApiError(404, 'NOT_FOUND', 'Route not found.');
      return response(status, data, requestId);
    } catch (e) {
      const error =
        e instanceof ZodError
          ? new ApiError(
              400,
              'VALIDATION_ERROR',
              e.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
            )
          : e instanceof ApiError
            ? e
            : new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong. Try again.');
      if (error.status === 500)
        console.error(
          JSON.stringify({ requestId, errorName: (e as Error)?.name ?? 'UnknownError' }),
        );
      return {
        statusCode: error.status,
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        body: JSON.stringify({ error: { code: error.code, message: error.message }, requestId }),
      };
    }
  };
}
