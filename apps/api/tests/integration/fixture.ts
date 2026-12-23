import { randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';
import { db } from '../../src/modules/planner/repository';
import { openSession } from '../../src/modules/auth/session';

const key = randomBytes(32);
process.env.AUTH_SIGNING_KEY = key.toString('hex');
export const ownerId = crypto.randomUUID();
export function isolated() {
  const url = new URL(process.env.DATABASE_URL!);
  if (url.hostname !== '127.0.0.1' || url.pathname !== '/sna_auth_test' || url.search)
    throw Error('Requires isolated test database');
}
export async function bearer(account = ownerId) {
  isolated();
  const identity = { id: account, issuer: 'fixture', subject: account, audience: 'fixture' };
  await db.identity.upsert({ where: { id: account }, create: identity, update: {} });
  const { session } = await db.$transaction((tx) => openSession(tx, account, 'ios'));
  return (
    'Bearer ' +
    (await new SignJWT({ sid: session.id })
      .setSubject(account)
      .setIssuer('smart-note-api')
      .setAudience('smart-note-client')
      .setProtectedHeader({ typ: 'at+jwt', alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(key))
  );
}
