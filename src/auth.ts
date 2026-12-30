import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/prisma';
import { login } from '@/features/auth/lib/way-schema';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';

const secure =
  process.env.AUTH_URL?.startsWith('https://') ||
  (process.env.NODE_ENV === 'production' &&
    !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(
      process.env.AUTH_URL || ''
    ));
export const sessionCookieName =
  process.env.NODE_ENV === 'development' && !secure
    ? 'way.dev.session-token'
    : (secure ? '__Secure-' : '') + 'authjs.session-token';
const viewer = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  avatar: z.object({ large: z.string().url().nullable() }).nullable(),
});
const adapter = PrismaAdapter(prisma);
export const { handlers, auth } = NextAuth({
  trustHost: true,
  adapter: {
    ...adapter,
    async createUser(data) {
      const username = 'way_' + randomUUID().replaceAll('-', '').slice(0, 18);
      const created = await prisma.user.create({
        data: {
          username,
          name: data.name,
          image: data.image,
          avatar: data.image,
          email: data.email ?? null,
          emailVerified: data.email ? new Date() : null,
        },
      });
      // AniList has no email. Keep null in PostgreSQL and use an empty adapter value.
      return {
        id: created.id,
        name: created.name,
        image: created.image,
        emailVerified: created.emailVerified,
        email: created.email ?? '',
      };
    },
    async linkAccount({ provider, providerAccountId, type, userId }) {
      // Only identity is needed after sign-in. Do not retain OAuth access tokens.
      await prisma.$transaction(async (tx) => {
        await tx.account.create({
          data: { provider, providerAccountId, type, userId },
        });
        if (provider === 'anilist')
          await tx.user.update({
            where: { id: userId },
            data: { anilistId: providerAccountId },
          });
      });
    },
  },
  pages: { signIn: '/auth/login', error: '/auth/login' },
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 7 },
  useSecureCookies: secure,
  cookies: {
    sessionToken: {
      name: sessionCookieName,
      options: { httpOnly: true, secure, sameSite: 'lax', path: '/' },
    },
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    {
      id: 'anilist',
      name: 'AniList',
      type: 'oauth',
      clientId: process.env.ANILIST_CLIENT_ID,
      clientSecret: process.env.ANILIST_CLIENT_SECRET,
      authorization: {
        url: 'https://anilist.co/api/v2/oauth/authorize',
        params: { scope: '' },
      },
      token: 'https://anilist.co/api/v2/oauth/token',
      client: { token_endpoint_auth_method: 'client_secret_post' },
      checks: ['state'],
      userinfo: {
        url: 'https://graphql.anilist.co',
        async request({ tokens }: { tokens: { access_token?: string } }) {
          const r = await fetch('https://graphql.anilist.co', {
            method: 'POST',
            cache: 'no-store',
            signal: AbortSignal.timeout(8000),
            headers: {
              Authorization: 'Bearer ' + tokens.access_token,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              query: 'query { Viewer { id name avatar { large } } }',
            }),
          });
          if (!r.ok) throw Error('AniList profile unavailable');
          return viewer.parse((await r.json()).data?.Viewer);
        },
      },
      profile(raw) {
        const p = viewer.parse(raw);
        return {
          id: String(p.id),
          name: p.name,
          email: null,
          image: p.avatar?.large ?? null,
        };
      },
    },
    Credentials({
      credentials: { identifier: {}, password: { type: 'password' } },
      async authorize(raw) {
        const parsed = login.safeParse({
          identifier: raw.identifier,
          password: raw.password,
        });
        if (!parsed.success) return null;
        const { identifier, password } = parsed.data;
        const u = await prisma.user.findUnique({
          where: identifier.includes('@')
            ? { email: identifier }
            : { username: identifier },
        });
        const matches = await bcrypt.compare(
          password,
          u?.passwordHash ??
            '$2b$12$Bzcj6xgWB/mDDp2vUQlyzO4uUCvL/HqXLqH53.Q9e7g8u.8xeE7QS'
        );
        if (!u?.passwordHash || !matches) return null;
        if (bcrypt.getRounds(u.passwordHash) < 12)
          await prisma.user.updateMany({
            where: { id: u.id, passwordHash: u.passwordHash },
            data: { passwordHash: await bcrypt.hash(password, 12) },
          });
        return { id: u.id, name: u.username, email: u.email, image: u.avatar };
      },
    }),
  ],
  callbacks: {
    signIn({ account, profile }) {
      return account?.provider !== 'google' || profile?.email_verified === true;
    },
    async jwt({ token, user, account }) {
      const id = user?.id ?? token.sub;
      if (!id) return null;
      const row = await prisma.user.findUnique({
        where: { id },
        select: { sessionVersion: true, role: true, username: true },
      });
      if (!row || (!user && row.sessionVersion !== token.version)) return null;
      return {
        // Retain provider access only inside the encrypted session, never in session.user.
        aniAccess: account
          ? account.provider === 'anilist'
            ? account.access_token
            : undefined
          : token.aniAccess,
        aniOwner: account
          ? account.provider === 'anilist'
            ? account.providerAccountId
            : undefined
          : token.aniOwner,
        sub: id,
        version: row.sessionVersion,
        role: row.role,
        name: row.username,
      };
    },
    session({ session, token }) {
      return {
        ...session,
        user: { ...session.user, id: token.sub!, role: token.role },
      };
    },
  },
});
