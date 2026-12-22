import { createHash, randomBytes } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import type { RequestHandler, Response } from 'express';
import type { DeviceSession, Prisma } from '@prisma/client';
import { db, authenticatedUser } from '../planner/repository';

export const digest = (s: string) => createHash('sha256').update(s).digest('hex');
export const secret = () => randomBytes(32).toString('base64url');
const day = 86400000;
const issuer = 'smart-note-api';
const audience = 'smart-note-client';
export const cookie = 'sna_refresh';
export const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict' as const,
  path: '/api/v1/auth',
};
export function signingConfig() {
  const key = process.env.AUTH_SIGNING_KEY;
  const ttl = Number(process.env.AUTH_ACCESS_SECONDS ?? 900);
  if (!key || !/^[a-f0-9]{64}$/i.test(key) || !Number.isInteger(ttl) || ttl < 1 || ttl > 3600)
    return;
  return { key: Buffer.from(key, 'hex'), ttl };
}
export const active = () => ({
  revokedAt: null,
  expiresAt: { gt: new Date() },
  idleUntil: { gt: new Date() },
});
export async function openSession(
  tx: Prisma.TransactionClient,
  userId: string,
  channel: 'web' | 'ios',
) {
  const refresh = secret();
  const session = await tx.deviceSession.create({
    data: {
      userId,
      channel,
      expiresAt: new Date(Date.now() + 30 * day),
      idleUntil: new Date(Date.now() + 7 * day),
      credentials: { create: { digest: digest(refresh) } },
    },
  });
  return { session, refresh };
}
export async function rotate(token: string, channel: string, expectedSession?: string) {
  return db.$transaction(async (tx) => {
    const hash = digest(token);
    const row = await tx.refreshCredential.findUnique({
      where: { digest: hash },
      include: { session: true },
    });
    if (
      !row ||
      row.session.channel !== channel ||
      (expectedSession && row.sessionId !== expectedSession)
    )
      return;
    const id = row.sessionId;
    // Serialize rotations per session. Commit reuse revocation even on rejection.
    const live = await tx.deviceSession.updateMany({
      where: { id, ...active() },
      data: { idleUntil: new Date(Date.now() + 7 * day) },
    });
    if (!live.count) return;
    const claimed = await tx.refreshCredential.updateMany({
      where: { digest: hash, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (!claimed.count) {
      await tx.deviceSession.update({ where: { id }, data: { revokedAt: new Date() } });
      return;
    }
    const refresh = secret();
    await tx.refreshCredential.create({ data: { digest: digest(refresh), sessionId: id } });
    return { session: row.session, refresh };
  });
}
export async function issue(
  res: Response,
  { session, refresh }: { session: DeviceSession; refresh: string },
) {
  const config = signingConfig()!;
  const accessToken = await new SignJWT({ sid: session.id })
    .setProtectedHeader({ alg: 'HS256', typ: 'at+jwt' })
    .setSubject(session.userId)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + config.ttl)
    .sign(config.key);
  const web = session.channel === 'web';
  if (web) res.cookie(cookie, refresh, cookieOptions);
  res.json({
    accessToken,
    userId: session.userId,
    sessionId: session.id,
    ...(web ? {} : { refreshToken: refresh }),
  });
}
export const authorize: RequestHandler = async (req, res, next) => {
  const config = signingConfig();
  const token = req.get('authorization')?.match(/^Bearer ([\w.-]+)$/)?.[1];
  if (!token || !config) return res.sendStatus(401);
  const verified = await jwtVerify(token, config.key, {
    algorithms: ['HS256'],
    typ: 'at+jwt',
    issuer,
    audience,
    requiredClaims: ['exp', 'iat', 'sub', 'sid'],
    maxTokenAge: config.ttl,
  }).catch(() => null);
  const { sid, sub } = verified?.payload ?? {};
  if (
    typeof sid !== 'string' ||
    typeof sub !== 'string' ||
    ![sid, sub].every((x) => /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(x))
  )
    return res.sendStatus(401);
  const session = await db.deviceSession.findFirst({
    where: { id: sid, userId: sub, ...active() },
  });
  if (!session) return res.sendStatus(401);
  res.locals.session = session;
  return authenticatedUser.run(sub, next);
};
