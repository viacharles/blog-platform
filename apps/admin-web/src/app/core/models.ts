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
}

export interface ArticleUpsertRequest {
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl?: string | null;
  tags: string[];
  contentJson: JSONContent;
  status: ArticleStatus;
}

export interface UploadResponse {
  url: string;
}

