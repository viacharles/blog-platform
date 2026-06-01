import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { API_BASE_URL } from './api';
import { Article, ArticleSummary, ArticleUpsertRequest } from './models';

@Injectable({ providedIn: 'root' })
export class ArticleService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  list() {
    return this.http.get<ArticleSummary[]>(`${this.apiBaseUrl}/articles`);
  }

  get(id: string) {
    return this.http.get<Article>(`${this.apiBaseUrl}/articles/${id}`);
  }

  create(request: ArticleUpsertRequest) {
    return this.http.post<Article>(`${this.apiBaseUrl}/articles`, request);
  }

  update(id: string, request: ArticleUpsertRequest) {
    return this.http.put<Article>(`${this.apiBaseUrl}/articles/${id}`, request);
  }

  publish(id: string) {
    return this.http.post<Article>(`${this.apiBaseUrl}/articles/${id}/publish`, {});
  }

  unpublish(id: string) {
    return this.http.post<Article>(`${this.apiBaseUrl}/articles/${id}/unpublish`, {});
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.apiBaseUrl}/articles/${id}`);
  }
}

