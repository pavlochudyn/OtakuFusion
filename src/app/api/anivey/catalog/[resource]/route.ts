import { readWebCatalog } from '@/lib/api/web-catalog';
import { ApiError } from '@/lib/errors/ApiError';
import { z } from 'zod';
export async function GET(
  req: Request,
  { params }: { params: Promise<{ resource: string }> }
) {
  const { resource } = await params;
  const query = new URL(req.url).searchParams;
  if (
    !['browse', 'search', 'schedule', 'title'].includes(resource) ||
    query.size > 6 ||
    query.toString().length > 1500 ||
    new Set(query.keys()).size !== query.size
  )
    return Response.json({ error: 'invalid_parameters' }, { status: 400 });
  try {
    const result = await readWebCatalog(resource, query);
    return Response.json(result, {
      headers: {
        'Cache-Control':
          resource === 'search' || ('degraded' in result && result.degraded)
            ? 'private, no-store'
            : 'private, max-age=60',
      },
    });
  } catch (e) {
    const status =
      e instanceof ApiError ? e.status : e instanceof z.ZodError ? 502 : 503;
    return Response.json(
      {
        error:
          status === 400
            ? 'invalid_parameters'
            : status === 404
              ? 'not_found'
              : status === 409
                ? 'ambiguous_mapping'
                : 'catalog_unavailable',
      },
      { status, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
