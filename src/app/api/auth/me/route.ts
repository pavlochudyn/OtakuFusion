import { getUserFromRequest } from '@/lib/auth';
export async function GET() {
  return Response.json(
    { user: await getUserFromRequest() },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
