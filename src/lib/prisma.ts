import { PrismaClient } from '@prisma/client';
const cache = globalThis as typeof globalThis & { wayDB?: PrismaClient };
export const prisma = (cache.wayDB ??= new PrismaClient());
