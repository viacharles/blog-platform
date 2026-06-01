import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { API_BASE_URL } from './api';
import { PublicArticle, PublicArticleSummary } from './public-blog.models';

@Injectable({ providedIn: 'root' })
export class PublicBlogService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  listPublished() {
    return this.http.get<PublicArticleSummary[]>(`${this.apiBaseUrl}/articles`);
  }

  getPublished(slug: string) {
    return this.http.get<PublicArticle>(`${this.apiBaseUrl}/articles/${slug}`);
  }
}
