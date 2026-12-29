import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { API_BASE_URL } from './api';
import { PublicArticle, PublicArticleSummary } from './public-blog.models';

@Injectable({ providedIn: 'root' })
export class PublicBlogService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  listPublished(locale = 'zh-Hant') {
    return this.http.get<PublicArticleSummary[]>(`${this.apiBaseUrl}/articles`, { params: { locale } });
  }

  getPublished(slug: string, locale = 'zh-Hant') {
    return this.http.get<PublicArticle>(`${this.apiBaseUrl}/articles/${slug}`, { params: { locale } });
  }
}
