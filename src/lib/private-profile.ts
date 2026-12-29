import { redirect } from 'next/navigation';
import { getUserFromRequest } from './auth';
export async function requireProfile() {
  const user = await getUserFromRequest();
  if (!user) redirect('/auth/login?next=/profile');
  return user;
}
