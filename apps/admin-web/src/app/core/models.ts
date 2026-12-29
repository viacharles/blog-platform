import { JSONContent } from '@tiptap/core';

export type ArticleStatus = 'Draft' | 'Published';

export interface CurrentUser {
  id: string;
  email: string;
}

export interface ArticleSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl?: string | null;
  tags: string[];
  status: ArticleStatus;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
}

export interface Article extends ArticleSummary {
  contentJson: JSONContent;
  translations?: ArticleTranslation[];
}

export interface ArticleTranslation {
  locale: string;
  slug: string;
  title: string;
  excerpt: string;
  tags: string[];
  contentJson?: JSONContent;
  updatedAt: string;
}

export interface ArticleUpsertRequest {
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl?: string | null;
  tags: string[];
  contentJson: JSONContent;
  status: ArticleStatus;
  translations?: ArticleTranslationInput[];
}

export interface ArticleTranslationInput {
  locale: string;
  slug: string;
  title: string;
  excerpt: string;
  tags: string[];
  contentJson: JSONContent;
}

export interface UploadResponse {
  url: string;
}

