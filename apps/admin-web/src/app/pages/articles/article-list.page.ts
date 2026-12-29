import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { ArticleService } from '../../core/article.service';
import { AuthService } from '../../core/auth.service';
import { ArticleSummary } from '../../core/models';

@Component({
  selector: 'app-article-list-page',
  imports: [DatePipe, RouterLink],
  templateUrl: './article-list.page.html',
  styleUrl: './article-list.page.scss'
})
export class ArticleListPage implements OnInit {
  private readonly articlesApi = inject(ArticleService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly articles = signal<ArticleSummary[]>([]);
  readonly error = signal('');
  readonly isLoading = signal(true);
  readonly locale = signal('zh-Hant');

  ngOnInit() {
    this.locale.set(this.route.snapshot.paramMap.get('locale') || 'zh-Hant');
    this.load();
  }

  load() {
    this.isLoading.set(true);
    this.articlesApi.list().subscribe({
      next: (articles) => this.articles.set(articles),
      error: () => {
        this.error.set('文章列表載入失敗。');
        this.isLoading.set(false);
      },
      complete: () => this.isLoading.set(false)
    });
  }

  deleteArticle(article: ArticleSummary) {
    if (!confirm(`Delete "${article.title}"?`)) {
      return;
    }

    this.articlesApi.delete(article.id).subscribe({
      next: () => this.articles.update((items) => items.filter((item) => item.id !== article.id)),
      error: () => this.error.set('刪除文章失敗。')
    });
  }

  logout() {
    this.auth.logout().subscribe(() => {
      window.location.href = '/login';
    });
  }
}

