// Usage: npm run user:role -- <username> <USER|MODERATOR|ADMIN>
import nextEnv from '@next/env';
import { PrismaClient } from '@prisma/client';
nextEnv.loadEnvConfig(process.cwd(), true);
const [username, role] = process.argv.slice(2);
if (!username || !['USER', 'MODERATOR', 'ADMIN'].includes(role)) {
  console.error(
    'Usage: npm run user:role -- <username> <USER|MODERATOR|ADMIN>'
  );
  process.exit(1);
}
const db = new PrismaClient();
const { count } = await db.user.updateMany({
  where: { username },
  data: { role },
});
console.log(count ? username + ' is now ' + role : 'No such user');
if (!count) process.exitCode = 1;
await db.$disconnect();
