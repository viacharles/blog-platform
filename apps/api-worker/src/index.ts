import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getCookie } from 'hono/cookie';
import type { Env } from './types';
import { authenticate, clearSession, consumePasswordResetToken, createPasswordResetToken, getSessionUser, requireAuth, seedAdminIfConfigured, writeSessionCookie } from './auth';
import { hashPassword, isValidEmail } from './security';
import { createArticle, deleteArticle, getArticle, getPublishedBySlug, listAdminArticles, listArticles, setPublished, updateArticle } from './articles';
import { sendPasswordResetEmail } from './email';

const app = new Hono<{ Bindings: Env; Variables: { user: { id: string; email: string } } }>();

app.use('/api/*', async (c, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.req.method)) {
    const origin = c.req.header('Origin');
    const allowed = [c.env.ADMIN_WEB_ORIGIN, c.env.PUBLIC_WEB_ORIGIN].filter(Boolean);
    if (origin && !allowed.includes(origin)) return c.json({ error: 'Origin not allowed.' }, 403);
  }
  await next();
});

app.use('*', async (c, next) => {
  const allowed = [c.env.ADMIN_WEB_ORIGIN, c.env.PUBLIC_WEB_ORIGIN].filter(Boolean);
  return cors({ origin: (origin) => allowed.includes(origin) ? origin : '', credentials: true })(c, next);
});

app.get('/health', (c) => c.json({ ok: true }));

const api = new Hono<{ Bindings: Env; Variables: { user: { id: string; email: string } } }>();

api.post('/auth/login', async (c) => {
  const body = await c.req.json<{ email?: string; password?: string }>().catch(() => ({} as { email?: string; password?: string }));
  if (!isValidEmail(body.email) || typeof body.password !== 'string' || body.password.length < 8) {
    return c.json({ error: 'Invalid email or password.' }, 400);
  }
  const user = await authenticate(c.env, body.email, body.password);
  if (!user) return c.json({ error: 'Invalid email or password.' }, 401);
  const sessionId = (user as typeof user & { sessionId: string }).sessionId;
  writeSessionCookie(c, sessionId);
  return c.json({ id: user.id, email: user.email });
});

api.post('/auth/logout', requireAuth, async (c) => {
  await clearSession(c);
  return c.body(null, 204);
});

api.get('/auth/me', requireAuth, (c) => c.json(c.get('user')));

api.post('/auth/forgot-password', async (c) => {
  const body = await c.req.json<{ email?: string }>().catch(() => ({} as { email?: string }));
  if (isValidEmail(body.email)) {
    const user = await c.env.DB.prepare('SELECT id, email FROM users WHERE email = ?').bind(body.email.trim().toLowerCase()).first<{ id: string; email: string }>();
    if (user) {
      const token = await createPasswordResetToken(c.env, user.id);
      try {
        await sendPasswordResetEmail(c.env, user.email, token);
      } catch (error) {
        console.error('Unable to send password reset email', error);
      }
    }
  }
  return c.json({ message: 'If the account exists, a password reset email will be sent.' });
});

api.post('/auth/reset-password', async (c) => {
  const body = await c.req.json<{ token?: string; newPassword?: string }>().catch(() => ({} as { token?: string; newPassword?: string }));
  if (typeof body.token !== 'string' || typeof body.newPassword !== 'string' || body.newPassword.length < 8 || body.newPassword.length > 200) {
    return c.json({ error: 'Invalid reset request.' }, 400);
  }
  const userId = await consumePasswordResetToken(c.env, body.token);
  if (!userId) return c.json({ error: 'The reset link is invalid or expired.' }, 400);
  const passwordHash = await hashPassword(body.newPassword);
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(passwordHash, userId),
    c.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId)
  ]);
  return c.json({ message: 'Password reset successfully.' });
});

api.use('/articles', requireAuth);
api.use('/articles/*', requireAuth);
api.get('/articles', async (c) => c.json(await listAdminArticles(c.env)));
api.get('/articles/:id', async (c) => {
  const article = await getArticle(c.env, c.req.param('id'));
  return article ? c.json(article) : c.json({ error: 'Article not found.' }, 404);
});
api.post('/articles', async (c) => {
  try {
    const result = await createArticle(c.env, await c.req.json());
    return result.article ? c.json(result.article, 201) : c.json({ error: result.error }, 409);
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : 'Invalid article.' }, 400);
  }
});
api.put('/articles/:id', async (c) => {
  try {
    const result = await updateArticle(c.env, c.req.param('id'), await c.req.json());
    if (result.article) return c.json(result.article);
    return result.error === 'Article not found.' ? c.json({ error: result.error }, 404) : c.json({ error: result.error }, 409);
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : 'Invalid article.' }, 400);
  }
});
api.post('/articles/:id/publish', async (c) => {
  const article = await setPublished(c.env, c.req.param('id'), true);
  return article ? c.json(article) : c.json({ error: 'Article not found.' }, 404);
});
api.post('/articles/:id/unpublish', async (c) => {
  const article = await setPublished(c.env, c.req.param('id'), false);
  return article ? c.json(article) : c.json({ error: 'Article not found.' }, 404);
});
api.delete('/articles/:id', async (c) => {
  return await deleteArticle(c.env, c.req.param('id')) ? c.body(null, 204) : c.json({ error: 'Article not found.' }, 404);
});

api.get('/public/articles', async (c) => c.json(await listArticles(c.env, true, c.req.query('locale') || 'zh-Hant')));
api.get('/public/articles/:slug', async (c) => {
  const article = await getPublishedBySlug(c.env, c.req.param('slug'), c.req.query('locale') || 'zh-Hant');
  return article ? c.json(article) : c.json({ error: 'Article not found.' }, 404);
});

api.post('/uploads/images', requireAuth, async (c) => {
  const form = await c.req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return c.json({ error: 'File is required.' }, 400);
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) return c.json({ error: 'Uploaded file exceeds the 5 MB limit.' }, 400);
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return c.json({ error: 'Only image/png, image/jpeg, and image/webp are allowed.' }, 400);
  const key = `uploads/${crypto.randomUUID()}`;
  await c.env.IMAGES.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
  return c.json({ url: new URL(`/uploads/${key}`, c.req.url).toString() });
});

app.route('/api', api);

app.get('/uploads/*', async (c) => {
  const key = c.req.path.replace(/^\/uploads\//, 'uploads/');
  const object = await c.env.IMAGES.get(key);
  if (!object) return c.notFound();
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('cache-control', 'public, max-age=31536000, immutable');
  return new Response(object.body, { headers });
});

export default {
  fetch: async (request: Request, env: Env, executionContext: ExecutionContext) => {
    await seedAdminIfConfigured(env);
    return app.fetch(request, env, executionContext);
  }
};
