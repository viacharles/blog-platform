CREATE TABLE IF NOT EXISTS article_translations (
  id TEXT PRIMARY KEY NOT NULL,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  locale TEXT NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  content_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(article_id, locale),
  UNIQUE(locale, slug)
);

CREATE INDEX IF NOT EXISTS idx_article_translations_locale_slug
  ON article_translations(locale, slug);

INSERT OR IGNORE INTO article_translations (
  id, article_id, locale, slug, title, excerpt, tags_json, content_json, created_at, updated_at
)
SELECT
  'legacy-' || id, id, 'zh-Hant', slug, title, excerpt, tags_json, content_json, created_at, updated_at
FROM articles;
