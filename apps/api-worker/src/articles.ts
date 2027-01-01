import type { ArticleRow, ArticleStatus, ArticleTranslationRow, Env } from './types';

export interface ArticleTranslationInput {
  locale: string;
  slug: string;
  title: string;
  excerpt?: string;
  tags?: string[];
  contentJson: unknown;
}

export interface ArticleUpsertRequest {
  slug: string;
  title: string;
  excerpt?: string;
  coverImageUrl?: string | null;
  tags?: string[];
  contentJson: unknown;
  status?: ArticleStatus;
  translations?: ArticleTranslationInput[];
}

const DEFAULT_LOCALE = 'zh-Hant';

function tagsFromJson(value: string): string[] {
  try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
}

function parseContent(value: string) {
  try { return JSON.parse(value); } catch { return { type: 'doc', content: [] }; }
}

function validateLocale(locale: string) {
  const normalized = locale.trim();
  if (!/^[a-z]{2,3}(?:-[A-Z][a-zA-Z]{1,7})?$/.test(normalized) || normalized.length > 20) throw new Error('Invalid locale.');
  return normalized;
}

function normalizeTranslation(input: ArticleTranslationInput) {
  const locale = validateLocale(input.locale);
  const slug = input.slug?.trim().toLowerCase();
  const title = input.title?.trim();
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 180) throw new Error('Invalid slug.');
  if (!title || title.length > 180) throw new Error('Invalid title.');
  if (typeof input.contentJson !== 'object' || input.contentJson === null) throw new Error('Invalid contentJson.');
  const tags = [...new Set((input.tags ?? []).map((tag) => String(tag).trim()).filter(Boolean))].slice(0, 20);
  return { locale, slug, title, excerpt: String(input.excerpt ?? '').trim().slice(0, 320), tags, contentJson: JSON.stringify(input.contentJson) };
}

function normalizeRequest(input: ArticleUpsertRequest) {
  const legacy = normalizeTranslation({ locale: DEFAULT_LOCALE, slug: input.slug, title: input.title, excerpt: input.excerpt, tags: input.tags, contentJson: input.contentJson });
  const translations = (input.translations?.length ? input.translations : [legacy]).map((translation) => normalizeTranslation({ ...translation, slug: legacy.slug, tags: legacy.tags }));
  if (!translations.some((translation) => translation.locale === DEFAULT_LOCALE)) translations.push(legacy);
  return { legacy, translations, coverImageUrl: input.coverImageUrl?.trim() || null, status: input.status === 'Published' ? 'Published' as const : 'Draft' as const };
}

function translationResponse(row: ArticleTranslationRow, includeContent: boolean) {
  const base = { locale: row.locale, slug: row.slug, title: row.title, excerpt: row.excerpt, tags: tagsFromJson(row.tags_json), updatedAt: row.updated_at };
  return includeContent ? { ...base, contentJson: parseContent(row.content_json) } : base;
}

function responseForLocale(row: ArticleRow, translation: ArticleTranslationRow | undefined, includeContent: boolean) {
  const source = translation ?? ({ locale: DEFAULT_LOCALE, slug: row.slug, title: row.title, excerpt: row.excerpt, tags_json: row.tags_json, content_json: row.content_json, updated_at: row.updated_at } as ArticleTranslationRow);
  const base = { id: row.id, locale: source.locale, slug: source.slug, title: source.title, excerpt: source.excerpt, coverImageUrl: row.cover_image_url, tags: tagsFromJson(source.tags_json), status: row.status, createdAt: row.created_at, updatedAt: row.updated_at, publishedAt: row.published_at };
  return includeContent ? { ...base, contentJson: parseContent(source.content_json) } : base;
}

async function translationsFor(env: Env, articleId: string) {
  const result = await env.DB.prepare('SELECT * FROM article_translations WHERE article_id = ? ORDER BY locale').bind(articleId).all<ArticleTranslationRow>();
  return result.results;
}

function adminResponse(row: ArticleRow, translations: ArticleTranslationRow[], includeContent: boolean) {
  return { ...responseForLocale(row, translations.find((item) => item.locale === DEFAULT_LOCALE), includeContent), translations: translations.map((item) => translationResponse(item, includeContent)) };
}

export async function listArticles(env: Env, publishedOnly: boolean, locale = DEFAULT_LOCALE) {
  const query = publishedOnly ? 'SELECT * FROM articles WHERE status = ? ORDER BY COALESCE(published_at, updated_at) DESC' : 'SELECT * FROM articles ORDER BY updated_at DESC';
  const result = publishedOnly ? await env.DB.prepare(query).bind('Published').all<ArticleRow>() : await env.DB.prepare(query).all<ArticleRow>();
  return Promise.all(result.results.map(async (row) => {
    const translations = await translationsFor(env, row.id);
    return responseForLocale(row, translations.find((item) => item.locale === locale) ?? translations.find((item) => item.locale === DEFAULT_LOCALE), false);
  }));
}

export async function listAdminArticles(env: Env) {
  const result = await env.DB.prepare('SELECT * FROM articles ORDER BY updated_at DESC').all<ArticleRow>();
  return Promise.all(result.results.map(async (row) => adminResponse(row, await translationsFor(env, row.id), false)));
}

export async function getArticle(env: Env, id: string, publishedOnly = false) {
  const query = publishedOnly ? 'SELECT * FROM articles WHERE id = ? AND status = ?' : 'SELECT * FROM articles WHERE id = ?';
  const row = publishedOnly ? await env.DB.prepare(query).bind(id, 'Published').first<ArticleRow>() : await env.DB.prepare(query).bind(id).first<ArticleRow>();
  return row ? adminResponse(row, await translationsFor(env, id), true) : null;
}

export async function getPublishedBySlug(env: Env, slug: string, locale = DEFAULT_LOCALE) {
  const row = await env.DB.prepare('SELECT a.*, t.locale AS t_locale, t.slug AS t_slug, t.title AS t_title, t.excerpt AS t_excerpt, t.tags_json AS t_tags_json, t.content_json AS t_content_json, t.updated_at AS t_updated_at FROM article_translations t JOIN articles a ON a.id = t.article_id WHERE t.locale = ? AND t.slug = ? AND a.status = ?').bind(locale, slug.trim().toLowerCase(), 'Published').first<ArticleRow & { t_locale: string; t_slug: string; t_title: string; t_excerpt: string; t_tags_json: string; t_content_json: string; t_updated_at: string }>();
  if (!row) return null;
  return { id: row.id, locale: row.t_locale, slug: row.t_slug, title: row.t_title, excerpt: row.t_excerpt, coverImageUrl: row.cover_image_url, tags: tagsFromJson(row.t_tags_json), status: row.status, createdAt: row.created_at, updatedAt: row.t_updated_at, publishedAt: row.published_at, contentJson: parseContent(row.t_content_json) };
}

export async function createArticle(env: Env, input: ArticleUpsertRequest) {
  const data = normalizeRequest(input);
  if (await env.DB.prepare('SELECT id FROM articles WHERE slug = ?').bind(data.legacy.slug).first()) return { error: 'Slug is already in use.' };
  const now = new Date().toISOString(); const id = crypto.randomUUID(); const publishedAt = data.status === 'Published' ? now : null;
  const statements = [env.DB.prepare('INSERT INTO articles (id, slug, title, excerpt, cover_image_url, tags_json, status, content_json, created_at, updated_at, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, data.legacy.slug, data.legacy.title, data.legacy.excerpt, data.coverImageUrl, JSON.stringify(data.legacy.tags), data.status, data.legacy.contentJson, now, now, publishedAt)];
  for (const t of data.translations) statements.push(env.DB.prepare('INSERT INTO article_translations (id, article_id, locale, slug, title, excerpt, tags_json, content_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), id, t.locale, t.slug, t.title, t.excerpt, JSON.stringify(t.tags), t.contentJson, now, now));
  await env.DB.batch(statements); return { article: await getArticle(env, id) };
}

export async function updateArticle(env: Env, id: string, input: ArticleUpsertRequest) {
  const data = normalizeRequest(input); const current = await env.DB.prepare('SELECT * FROM articles WHERE id = ?').bind(id).first<ArticleRow>();
  if (!current) return { error: 'Article not found.' };
  if (await env.DB.prepare('SELECT id FROM articles WHERE slug = ? AND id != ?').bind(data.legacy.slug, id).first()) return { error: 'Slug is already in use.' };
  const now = new Date().toISOString(); const publishedAt = data.status === 'Published' ? current.published_at ?? now : null;
  const statements = [env.DB.prepare('UPDATE articles SET slug = ?, title = ?, excerpt = ?, cover_image_url = ?, tags_json = ?, status = ?, content_json = ?, updated_at = ?, published_at = ? WHERE id = ?').bind(data.legacy.slug, data.legacy.title, data.legacy.excerpt, data.coverImageUrl, JSON.stringify(data.legacy.tags), data.status, data.legacy.contentJson, now, publishedAt, id), env.DB.prepare('DELETE FROM article_translations WHERE article_id = ?').bind(id)];
  for (const t of data.translations) statements.push(env.DB.prepare('INSERT INTO article_translations (id, article_id, locale, slug, title, excerpt, tags_json, content_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), id, t.locale, t.slug, t.title, t.excerpt, JSON.stringify(t.tags), t.contentJson, current.created_at, now));
  await env.DB.batch(statements); return { article: await getArticle(env, id) };
}

export async function setPublished(env: Env, id: string, published: boolean) {
  const current = await env.DB.prepare('SELECT * FROM articles WHERE id = ?').bind(id).first<ArticleRow>(); if (!current) return null;
  const now = new Date().toISOString(); await env.DB.prepare('UPDATE articles SET status = ?, published_at = ?, updated_at = ? WHERE id = ?').bind(published ? 'Published' : 'Draft', published ? current.published_at ?? now : null, now, id).run(); return getArticle(env, id);
}

export async function deleteArticle(env: Env, id: string) { const result = await env.DB.prepare('DELETE FROM articles WHERE id = ?').bind(id).run(); return result.meta.changes > 0; }
