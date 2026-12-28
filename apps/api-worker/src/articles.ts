import type { ArticleRow, ArticleStatus, Env } from './types';

export interface ArticleUpsertRequest {
  slug: string;
  title: string;
  excerpt?: string;
  coverImageUrl?: string | null;
  tags?: string[];
  contentJson: unknown;
  status?: ArticleStatus;
}

function tagsFromRow(row: ArticleRow): string[] {
  try {
    const value = JSON.parse(row.tags_json);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function toResponse(row: ArticleRow, includeContent: boolean) {
  const base = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    coverImageUrl: row.cover_image_url,
    tags: tagsFromRow(row),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at
  };
  return includeContent ? { ...base, contentJson: JSON.parse(row.content_json) } : base;
}

function normalizeRequest(input: ArticleUpsertRequest) {
  const slug = input.slug?.trim().toLowerCase();
  const title = input.title?.trim();
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 180) throw new Error('Invalid slug.');
  if (!title || title.length > 180) throw new Error('Invalid title.');
  if (typeof input.contentJson !== 'object' || input.contentJson === null) throw new Error('Invalid contentJson.');
  const tags = [...new Set((input.tags ?? []).map((tag) => String(tag).trim()).filter(Boolean))].slice(0, 20);
  const status: ArticleStatus = input.status === 'Published' ? 'Published' : 'Draft';
  return {
    slug,
    title,
    excerpt: String(input.excerpt ?? '').trim().slice(0, 320),
    coverImageUrl: input.coverImageUrl?.trim() || null,
    tags,
    contentJson: JSON.stringify(input.contentJson),
    status
  };
}

export async function listArticles(env: Env, publishedOnly: boolean) {
  const query = publishedOnly
    ? 'SELECT * FROM articles WHERE status = ? ORDER BY COALESCE(published_at, updated_at) DESC'
    : 'SELECT * FROM articles ORDER BY updated_at DESC';
  const result = publishedOnly
    ? await env.DB.prepare(query).bind('Published').all<ArticleRow>()
    : await env.DB.prepare(query).all<ArticleRow>();
  return result.results.map((row) => toResponse(row, false));
}

export async function getArticle(env: Env, id: string, publishedOnly = false) {
  const query = publishedOnly
    ? 'SELECT * FROM articles WHERE id = ? AND status = ?'
    : 'SELECT * FROM articles WHERE id = ?';
  const row = publishedOnly
    ? await env.DB.prepare(query).bind(id, 'Published').first<ArticleRow>()
    : await env.DB.prepare(query).bind(id).first<ArticleRow>();
  return row ? toResponse(row, true) : null;
}

export async function getPublishedBySlug(env: Env, slug: string) {
  const row = await env.DB.prepare(
    'SELECT * FROM articles WHERE slug = ? AND status = ?'
  ).bind(slug.trim().toLowerCase(), 'Published').first<ArticleRow>();
  return row ? toResponse(row, true) : null;
}

export async function createArticle(env: Env, input: ArticleUpsertRequest) {
  const data = normalizeRequest(input);
  const duplicate = await env.DB.prepare('SELECT id FROM articles WHERE slug = ?').bind(data.slug).first();
  if (duplicate) return { error: 'Slug is already in use.' };
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const publishedAt = data.status === 'Published' ? now : null;
  await env.DB.prepare(
    `INSERT INTO articles (id, slug, title, excerpt, cover_image_url, tags_json, status, content_json, created_at, updated_at, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, data.slug, data.title, data.excerpt, data.coverImageUrl, JSON.stringify(data.tags), data.status, data.contentJson, now, now, publishedAt).run();
  return { article: await getArticle(env, id) };
}

export async function updateArticle(env: Env, id: string, input: ArticleUpsertRequest) {
  const data = normalizeRequest(input);
  const current = await env.DB.prepare('SELECT * FROM articles WHERE id = ?').bind(id).first<ArticleRow>();
  if (!current) return { error: 'Article not found.' };
  const duplicate = await env.DB.prepare('SELECT id FROM articles WHERE slug = ? AND id != ?').bind(data.slug, id).first();
  if (duplicate) return { error: 'Slug is already in use.' };
  const now = new Date().toISOString();
  const publishedAt = data.status === 'Published' ? current.published_at ?? now : null;
  await env.DB.prepare(
    `UPDATE articles SET slug = ?, title = ?, excerpt = ?, cover_image_url = ?, tags_json = ?, status = ?, content_json = ?, updated_at = ?, published_at = ? WHERE id = ?`
  ).bind(data.slug, data.title, data.excerpt, data.coverImageUrl, JSON.stringify(data.tags), data.status, data.contentJson, now, publishedAt, id).run();
  return { article: await getArticle(env, id) };
}

export async function setPublished(env: Env, id: string, published: boolean) {
  const current = await env.DB.prepare('SELECT * FROM articles WHERE id = ?').bind(id).first<ArticleRow>();
  if (!current) return null;
  const now = new Date().toISOString();
  await env.DB.prepare('UPDATE articles SET status = ?, published_at = ?, updated_at = ? WHERE id = ?')
    .bind(published ? 'Published' : 'Draft', published ? current.published_at ?? now : null, now, id).run();
  return getArticle(env, id);
}

export async function deleteArticle(env: Env, id: string) {
  const result = await env.DB.prepare('DELETE FROM articles WHERE id = ?').bind(id).run();
  return result.meta.changes > 0;
}
