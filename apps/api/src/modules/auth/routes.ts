import { Router, type Request, type RequestHandler } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { db, scope } from '../planner/repository';
import {
  authorize,
  active,
  issue,
  openSession,
  rotate,
  secret,
  signingConfig,
  cookie,
  cookieOptions,
  digest,
} from './session';

const issuer = 'https://appleid.apple.com';
const keys = createRemoteJWKSet(new URL(issuer + '/auth/keys'));
function appleAudience(env: string) {
  return (
    env === 'production'
      ? process.env.APPLE_PRODUCTION_AUDIENCE
      : process.env.APPLE_DEVELOPMENT_AUDIENCE
  )?.trim();
}
function localBrowser(req: Request) {
  const origin = process.env.AUTH_WEB_ORIGIN;
  const address = req.socket.remoteAddress?.replace(/^::ffff:/, '');
  const url = new URL(process.env.DATABASE_URL!);
  return (
    ['127.0.0.1', '::1'].includes(address ?? '') &&
    url.hostname === '127.0.0.1' &&
    url.pathname === '/sna_auth_test' &&
    !url.search &&
    origin &&
    /^https?:\/\/localhost:\d+$/.test(origin) &&
    req.get('origin') === origin &&
    req.get('x-sna-web') === '1'
  );
}
export function authRouter(env: string): Router {
  const router = Router();
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!signingConfig()) return res.sendStatus(503);
    return next();
  });
  const limit = rateLimit({
    windowMs: 60000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
  });
  router.post('/nonce', limit, async (_req, res) => {
    const audience = appleAudience(env);
    if (!audience) return res.sendStatus(503);
    const nonce = secret();
    await db.loginNonce.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    await db.loginNonce.create({
      data: { digest: digest(nonce), audience, expiresAt: new Date(Date.now() + 300000) },
    });
    return res.json({ nonce });
  });
  router.post('/apple', limit, async (req, res) => {
    const audience = appleAudience(env);
    if (!audience) return res.sendStatus(503);
    const replace = z.uuid().optional().safeParse(req.body?.replaceSessionId);
    if (!replace.success) return res.sendStatus(400);
    const token = z.string().max(8192).safeParse(req.body?.identityToken);
    if (!token.success) return res.sendStatus(401);
    const verified = await jwtVerify(token.data, keys, {
      algorithms: ['RS256'],
      issuer,
      audience,
      requiredClaims: ['sub', 'nonce', 'exp', 'iat'],
      maxTokenAge: '5m',
    }).catch(() => null);
    const p = verified?.payload;
    if (
      !p ||
      p.aud !== audience ||
      typeof p.sub !== 'string' ||
      !p.sub ||
      typeof p.nonce !== 'string'
    )
      return res.sendStatus(401);
    const identity = { issuer, audience, subject: p.sub };
    const email =
      typeof p.email === 'string' && (p.email_verified === true || p.email_verified === 'true')
        ? p.email
        : undefined;
    const hash = digest(p.nonce);
    const result = await db.$transaction(async (tx) => {
      const used = await tx.loginNonce.deleteMany({
        where: { digest: hash, audience, expiresAt: { gt: new Date() } },
      });
      if (!used.count) return;
      // Recovery may only replace a session owned by the freshly verified Apple subject.
      if (replace.data) {
        const previous = await tx.deviceSession.findFirst({
          where: { id: replace.data, channel: 'ios', user: identity },
        });
        if (!previous) return;
        await tx.deviceSession.update({
          where: { id: previous.id },
          data: { revokedAt: new Date() },
        });
      }
      const user = await tx.identity.upsert({
        where: { issuer_audience_subject: identity },
        create: { ...identity, verifiedEmail: email },
        update: { verifiedEmail: email, subject: identity.subject },
      });
      return openSession(tx, user.id, 'ios');
    });
    if (!result) return res.sendStatus(401);
    return issue(res, result);
  });
  if ((env === 'development' || env === 'test') && process.env.APPLE_ONLY_TEST !== '1') {
    router.post('/development', limit, async (req, res) => {
      if (!localBrowser(req)) return res.sendStatus(403);
      const input = z
        .object({ account: z.enum(['alpha', 'beta']), code: z.string().regex(/^[a-f0-9]{64}$/) })
        .safeParse(req.body);
      if (!input.success) return res.sendStatus(401);
      const { account, code } = input.data;
      if (digest(code) !== process.env['AUTH_TEST_' + account.toUpperCase() + '_SHA256'])
        return res.sendStatus(401);
      const identity = { issuer: 'local-synthetic', audience: 'localhost', subject: account };
      const result = await db.$transaction(async (tx) => {
        const user = await tx.identity.upsert({
          where: { issuer_audience_subject: identity },
          create: identity,
          update: { subject: account },
        });
        await tx.deviceSession.updateMany({
          where: { userId: user.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        return openSession(tx, user.id, 'web');
      });
      return issue(res, result);
    });
  }
  router.post('/refresh', async (req, res) => {
    const web = req.get('x-sna-web') === '1';
    if (web && !localBrowser(req)) return res.sendStatus(403);
    if (web && !z.uuid().safeParse(req.body?.sessionId).success) return res.sendStatus(401);
    const token = web
      ? req.headers.cookie
          ?.split(/; */)
          .find((v) => v.startsWith(cookie + '='))
          ?.slice(cookie.length + 1)
      : req.body?.refreshToken;
    if (typeof token !== 'string' || !/^[-\w]{43}$/.test(token)) return res.sendStatus(401);
    const result = await rotate(token, web ? 'web' : 'ios', web ? req.body.sessionId : undefined);
    if (!result) return res.sendStatus(401);
    return issue(res, result);
  });
  router.use(authorize);
  router.get('/sessions', async (_req, res) => {
    res.json(
      await db.deviceSession.findMany({
        where: { userId: scope.ownerId, ...active() },
        select: { id: true, createdAt: true, channel: true, expiresAt: true, idleUntil: true },
      }),
    );
  });
  router.delete('/sessions/:id', async (req, res) => {
    const id = z.uuid().safeParse(req.params.id);
    if (!id.success) return res.sendStatus(400);
    const changed = await db.deviceSession.updateMany({
      where: { id: id.data, userId: scope.ownerId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return res.sendStatus(changed.count ? 204 : 404);
  });
  const logout =
    (all: boolean): RequestHandler =>
    async (_req, res) => {
      await db.deviceSession.updateMany({
        where: {
          userId: scope.ownerId,
          revokedAt: null,
          ...(all ? {} : { id: res.locals.session.id }),
        },
        data: { revokedAt: new Date() },
      });
      if (res.locals.session.channel === 'web') res.clearCookie(cookie, cookieOptions);
      return res.sendStatus(204);
    };
  router.post('/logout', logout(false));
  router.post('/logout-all', logout(true));
  return router;
}
