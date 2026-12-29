import { prisma } from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
export async function DELETE() {
  const user = await getUserFromRequest();
  if (!user) return new Response(null, { status: 401 });
  await prisma.user.delete({ where: { id: user.id } });
  return Response.json({ success: true });
}
