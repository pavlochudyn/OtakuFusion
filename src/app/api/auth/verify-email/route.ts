import { verify } from '@/server/auth/verify';
export function POST(req: Request) {
  return verify(req, false);
}
