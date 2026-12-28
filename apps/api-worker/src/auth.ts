import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { Env, SessionUser, UserRow } from './types';
import { hashPassword, randomToken, sha256, verifyPassword } from './security';

const SESSION_COOKIE = 'BlogAdminSession';
const SESSION_TTL_SECONDS = 8 * 60 * 60;

export async function seedAdminIfConfigured(env: Env): Promise<void> {
  if (!env.SEED_ADMIN_EMAIL || !env.SEED_ADMIN_PASSWORD) return;
  const existing = await env.DB.prepare('SELECT id FROM users LIMIT 1').first();
  if (existing) return;

  const email = env.SEED_ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await hashPassword(env.SEED_ADMIN_PASSWORD);
  await env.DB.prepare(
    'INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)'
  ).bind(crypto.randomUUID(), email, passwordHash, new Date().toISOString()).run();
}

export async function authenticate(env: Env, email: string, password: string): Promise<SessionUser | null> {
  await seedAdminIfConfigured(env);
  const user = await env.DB.prepare('SELECT id, email, password_hash, created_at FROM users WHERE email = ?')
    .bind(email.trim().toLowerCase())
    .first<UserRow>();
  if (!user || !(await verifyPassword(password, user.password_hash))) return null;

  const sessionId = randomToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString();
  await env.DB.prepare(
    'INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).bind(sessionId, user.id, expiresAt, now.toISOString()).run();

  return { id: user.id, email: user.email, sessionId } as SessionUser & { sessionId: string };
}

export async function getSessionUser<T extends { Bindings: Env }>(c: Context<T>): Promise<SessionUser | null> {
  const sessionId = getCookie(c, SESSION_COOKIE);
  if (!sessionId) return null;

  const row = await c.env.DB.prepare(
    `SELECT users.id, users.email
     FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE sessions.id = ? AND sessions.expires_at > ?`
  ).bind(sessionId, new Date().toISOString()).first<SessionUser>();
  return row ?? null;
}

export const requireAuth: MiddlewareHandler<{ Bindings: Env; Variables: { user: SessionUser } }> = async (c, next) => {
  const user = await getSessionUser(c);
  if (!user) return c.json({ error: 'Unauthorized.' }, 401);
  c.set('user', user);
  await next();
};

export function writeSessionCookie<T extends { Bindings: Env }>(c: Context<T>, sessionId: string): void {
  setCookie(c, SESSION_COOKIE, sessionId, {
    httpOnly: true,
    secure: c.req.url.startsWith('https://'),
    sameSite: c.req.url.startsWith('https://') ? 'None' : 'Lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS
  });
}

export async function clearSession<T extends { Bindings: Env }>(c: Context<T>): Promise<void> {
  const sessionId = getCookie(c, SESSION_COOKIE);
  if (sessionId) await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run();
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

export async function createPasswordResetToken(env: Env, userId: string): Promise<string> {
  const token = randomToken();
  const tokenHash = await sha256(token);
  const minutes = Math.max(5, Math.min(120, Number(env.PASSWORD_RESET_TOKEN_LIFETIME_MINUTES || 30)));
  const now = new Date();
  await env.DB.prepare('DELETE FROM password_reset_tokens WHERE user_id = ? OR expires_at <= ?')
    .bind(userId, now.toISOString()).run();
  await env.DB.prepare(
    'INSERT INTO password_reset_tokens (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).bind(tokenHash, userId, new Date(now.getTime() + minutes * 60_000).toISOString(), now.toISOString()).run();
  return token;
}

export async function consumePasswordResetToken(env: Env, token: string): Promise<string | null> {
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    'SELECT user_id FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?'
  ).bind(tokenHash, new Date().toISOString()).first<{ user_id: string }>();
  if (!row) return null;
  await env.DB.prepare('UPDATE password_reset_tokens SET used_at = ? WHERE token_hash = ?')
    .bind(new Date().toISOString(), tokenHash).run();
  return row.user_id;
}
