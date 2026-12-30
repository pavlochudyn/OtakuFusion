import type { Instrumentation } from 'next';
export const onRequestError: Instrumentation.onRequestError = (
  err,
  request,
  context
) => {
  console.error(
    JSON.stringify({
      event: 'request_error',
      route: context.routePath,
      method: request.method,
      kind: err instanceof Error ? 'Error' : 'unknown',
    })
  );
};
