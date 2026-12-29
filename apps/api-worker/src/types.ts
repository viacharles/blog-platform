export interface Env {
  DB: D1Database;
  IMAGES: R2Bucket;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  ADMIN_WEB_ORIGIN: string;
  PUBLIC_WEB_ORIGIN: string;
  PASSWORD_RESET_TOKEN_LIFETIME_MINUTES: string;
  SEED_ADMIN_EMAIL?: string;
  SEED_ADMIN_PASSWORD?: string;
}

export type ArticleStatus = 'Draft' | 'Published';

export interface ArticleRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_image_url: string | null;
  tags_json: string;
  status: ArticleStatus;
  content_json: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface ArticleTranslationRow {
  id: string;
  article_id: string;
  locale: string;
  slug: string;
  title: string;
  excerpt: string;
  tags_json: string;
  content_json: string;
  created_at: string;
  updated_at: string;
}

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface SessionUser {
  id: string;
  email: string;
}
