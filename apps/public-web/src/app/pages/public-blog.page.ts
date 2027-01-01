import { DatePipe, NgClass } from '@angular/common';
import { Component, DestroyRef, HostListener, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { OverlayService } from '@blog/ui';

import { SideMenuComponent } from '../components/side-menu/side-menu.component';
import { renderArticleContent } from '../core/article-content';
import {
  ArticleGroup,
  PublicArticle,
  PublicArticleSummary,
  TocEntry,
} from '../core/public-blog.models';
import { PublicBlogService } from '../core/public-blog.service';
import {
  PublicSideMenuDialogComponent,
  PublicSideMenuDialogData,
} from './public-side-menu-dialog.component';

@Component({
  selector: 'app-public-blog-page',
  imports: [DatePipe, RouterLink, NgClass, SideMenuComponent],
  templateUrl: './public-blog.page.html',
  styleUrl: './public-blog.page.scss',
})
export class PublicBlogPage implements OnInit {
  private static readonly scrollTolerance = 8;
  private static readonly headerResetThreshold = 12;

  private readonly blog = inject(PublicBlogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly overlay = inject(OverlayService);

  readonly groups = signal<ArticleGroup[]>([]);
  readonly currentArticle = signal<PublicArticle | null>(null);
  readonly renderedHtml = signal('');
  readonly toc = signal<TocEntry[]>([]);
  readonly expandedGroups = signal<Record<string, boolean>>({});
  readonly isLoading = signal(true);
  readonly error = signal('');
  readonly isHeaderHidden = signal(false);
  readonly locale = signal('zh-Hant');
  readonly locales = ['zh-Hant', 'en', 'ja'];

  private lastScrollY = 0;

  ngOnInit() {
    this.lastScrollY = this.getScrollY();

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const locale = params.get('locale') || 'zh-Hant';
      this.locale.set(locale);
      this.load(params.get('slug'), locale);
    });
  }

  toggleGroup(label: string) {
    this.expandedGroups.update((groups) => ({
      ...groups,
      [label]: !groups[label],
    }));
  }

  isExpanded(label: string) {
    return this.expandedGroups()[label] ?? false;
  }

  localeLabel(locale: string) {
    return locale === 'zh-Hant' ? '中文 (ZH)' : locale === 'ja' ? '日本語 (JA)' : 'English (EN)';
  }

  switchLocale(event: Event) {
    const locale = (event.target as HTMLSelectElement).value;
    const slug = this.currentArticle()?.slug;
    this.locale.set(locale);
    void this.router.navigate(slug ? ['/', locale, slug] : ['/', locale]);
  }

  openSideMenu() {
    const data: PublicSideMenuDialogData = {
      groups: this.groups(),
      expandedGroups: this.expandedGroups(),
      currentSlug: this.currentArticle()?.slug ?? null,
      locale: this.locale(),
    };

    this.overlay.open(PublicSideMenuDialogComponent, {
      data,
      config: {
        ariaLabel: 'Article navigation',
        closeOnBackdrop: true,
        panelClass: 'fullscreen',
      },
    });
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    const currentScrollY = this.getScrollY();

    if (currentScrollY <= PublicBlogPage.headerResetThreshold) {
      this.isHeaderHidden.set(false);
      this.lastScrollY = currentScrollY;
      return;
    }

    const delta = currentScrollY - this.lastScrollY;

    if (delta >= PublicBlogPage.scrollTolerance) {
      this.isHeaderHidden.set(true);
      console.log('aa-window:scroll', this.isHeaderHidden());
    }

    if (delta <= -PublicBlogPage.scrollTolerance) {
      this.isHeaderHidden.set(false);
    }

    this.lastScrollY = currentScrollY;
  }

  private getScrollY() {
    return Math.max(0, window.scrollY, document.documentElement.scrollTop, document.body.scrollTop);
  }

  private load(requestedSlug: string | null, locale: string) {
    this.isLoading.set(true);
    this.error.set('');

    this.blog.listPublished(locale).subscribe({
      next: (articles) => this.handleArticleList(articles, requestedSlug, locale),
      error: () => {
        this.error.set('文章列表載入失敗，請稍後再試。');
        this.isLoading.set(false);
      },
    });
  }

  private handleArticleList(articles: PublicArticleSummary[], requestedSlug: string | null, locale: string) {
    if (articles.length === 0) {
      this.groups.set([]);
      this.currentArticle.set(null);
      this.renderedHtml.set('');
      this.toc.set([]);
      this.error.set('目前還沒有已發布文章。');
      this.isLoading.set(false);
      return;
    }

    const groups = this.buildGroups(articles);
    this.groups.set(groups);

    const fallbackSlug = articles[0].slug;
    const hasRequestedSlug =
      requestedSlug !== null && articles.some((article) => article.slug === requestedSlug);
    const targetSlug = hasRequestedSlug ? requestedSlug : fallbackSlug;

    if (!requestedSlug || requestedSlug !== targetSlug) {
      queueMicrotask(() => {
        void this.router.navigate(['/', locale, targetSlug], { replaceUrl: !requestedSlug });
      });
    }

    this.expandGroupForSlug(groups, targetSlug);
    this.loadArticle(targetSlug, locale);
  }

  private loadArticle(slug: string, locale: string) {
    this.blog.getPublished(slug, locale).subscribe({
      next: (article) => {
        const rendered = renderArticleContent(article.contentJson);
        this.currentArticle.set(article);
        this.renderedHtml.set(rendered.html);
        this.toc.set(rendered.toc);
        this.isLoading.set(false);
      },
      error: () => {
        this.error.set('文章內容載入失敗，請稍後再試。');
        this.currentArticle.set(null);
        this.renderedHtml.set('');
        this.toc.set([]);
        this.isLoading.set(false);
      },
    });
  }

  private buildGroups(articles: PublicArticleSummary[]): ArticleGroup[] {
    const grouped = new Map<string, PublicArticleSummary[]>();

    for (const article of articles) {
      const label = article.tags[0] || 'Uncategorized';
      grouped.set(label, [...(grouped.get(label) ?? []), article]);
    }

    return Array.from(grouped.entries())
      .map(([label, items]) => ({
        label,
        articles: [...items].sort((left, right) => {
          const leftDate = left.publishedAt ?? left.updatedAt;
          const rightDate = right.publishedAt ?? right.updatedAt;
          return rightDate.localeCompare(leftDate);
        }),
      }))
      .sort((left, right) => left.label.localeCompare(right.label));
  }

  private expandGroupForSlug(groups: ArticleGroup[], slug: string) {
    const nextState: Record<string, boolean> = {};

    for (const group of groups) {
      nextState[group.label] = group.articles.some((article) => article.slug === slug);
    }

    this.expandedGroups.set(nextState);
  }
}
