import type { APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
export function response(
  statusCode: number,
  data: unknown,
  requestId: string,
): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-request-id': requestId,
    },
    body: JSON.stringify({ data, requestId }),
  };
}
