import { JSONContent } from '@tiptap/core';

export interface PublicArticleSummary {
  id: string;
  locale?: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl?: string | null;
  tags: string[];
  status: 'Draft' | 'Published';
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
}

export interface PublicArticle extends PublicArticleSummary {
  contentJson: JSONContent;
}

export interface ArticleGroup {
  label: string;
  articles: PublicArticleSummary[];
}

export interface TocEntry {
  id: string;
  label: string;
  level: number;
}
