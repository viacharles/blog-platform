import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { JSONContent } from '@tiptap/core';

import { ArticleService } from '../../core/article.service';
import { AuthService } from '../../core/auth.service';
import { Article, ArticleStatus, ArticleTranslationInput, ArticleUpsertRequest } from '../../core/models';
import { TiptapEditorComponent } from '../../shared/tiptap-editor.component';
import { ArticlePreviewComponent } from '../../shared/article-preview.component';

const blankContent: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
    },
  ],
};

@Component({
  selector: 'app-article-editor-page',
  imports: [ReactiveFormsModule, RouterLink, TiptapEditorComponent, ArticlePreviewComponent],
  templateUrl: './article-editor.page.html',
  styleUrl: './article-editor.page.scss',
})
export class ArticleEditorPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly articlesApi = inject(ArticleService);
  private readonly auth = inject(AuthService);

  readonly articleId = signal<string | null>(null);
  readonly content = signal<JSONContent>(blankContent);
  readonly status = signal<ArticleStatus>('Draft');
  readonly error = signal('');
  readonly notice = signal('');
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isPreviewOpen = signal(false);
  readonly locales = ['zh-Hant', 'en'];
  readonly activeLocale = signal('zh-Hant');
  private readonly translationDrafts = signal<Record<string, ArticleTranslationInput>>({});
  private readonly newArticleSlugSuffix = Date.now().toString();

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(180)]],
    slug: [
      '',
      [
        Validators.required,
        Validators.maxLength(180),
        Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      ],
    ],
    excerpt: ['', [Validators.maxLength(320)]],
    coverImageUrl: [''],
    tags: [''],
  });

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    this.activeLocale.set(this.route.snapshot.paramMap.get('locale') || 'zh-Hant');
    this.articleId.set(id);

    if (id) {
      this.loadArticle(id);
    }
  }

  saveDraft() {
    this.save('Draft');
  }

  publish() {
    this.save('Published');
  }

  unpublish() {
    const id = this.articleId();
    if (!id) {
      this.status.set('Draft');
      return;
    }

    this.isSaving.set(true);
    this.articlesApi.unpublish(id).subscribe({
      next: (article) => this.applyArticle(article, 'Article unpublished.'),
      error: () => {
        this.error.set('取消發布失敗。');
        this.isSaving.set(false);
      },
      complete: () => this.isSaving.set(false),
    });
  }

  onContentChange(content: JSONContent) {
    this.content.set(content);
  }

  onSlugInput(event: Event) {
    if (this.articleId()) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const baseSlug = input.value
      .replace(new RegExp(`-${this.newArticleSlugSuffix}$`), '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    this.form.controls.slug.setValue(baseSlug ? `${baseSlug}-${this.newArticleSlugSuffix}` : '', {
      emitEvent: false,
    });
  }

  togglePreview() {
    this.isPreviewOpen.update((isOpen) => !isOpen);
  }

  localeLabel(locale: string) {
    return locale === 'zh-Hant' ? '繁體中文' : 'English';
  }

  switchLocale(locale: string) {
    if (locale === this.activeLocale()) return;
    this.persistActiveDraft();
    this.activeLocale.set(locale);
    const draft = this.translationDrafts()[locale];
    this.applyDraft(draft);
    const segments = this.articleId()
      ? ['/', locale, 'articles', this.articleId()!, 'edit']
      : ['/', locale, 'articles', 'new'];
    void this.router.navigate(segments, { replaceUrl: true });
  }

  onUploadError(message: string) {
    this.error.set(message);
  }

  logout() {
    this.auth.logout().subscribe(() => {
      window.location.href = '/login';
    });
  }

  private loadArticle(id: string) {
    this.isLoading.set(true);
    this.articlesApi.get(id).subscribe({
      next: (article) => this.applyArticle(article),
      error: () => {
        this.error.set('文章載入失敗。');
        this.isLoading.set(false);
      },
      complete: () => this.isLoading.set(false),
    });
  }

  private save(status: ArticleStatus) {
    this.persistActiveDraft();
    if ((this.activeLocale() === 'zh-Hant' && this.form.invalid) || !this.translationDrafts()['zh-Hant']?.title || !this.translationDrafts()['zh-Hant']?.slug || this.isSaving()) {
      this.form.markAllAsTouched();
      this.error.set('請先完成繁體中文標題與 slug。Slug 只能使用小寫英數與連字號。');
      return;
    }

    this.error.set('');
    this.notice.set('');
    this.isSaving.set(true);

    const request = this.buildRequest(status);
    const id = this.articleId();
    const save$ = id ? this.articlesApi.update(id, request) : this.articlesApi.create(request);

    save$.subscribe({
      next: (article) => {
        this.applyArticle(article, status === 'Published' ? 'Article published.' : 'Draft saved.');
        if (!id) {
          void this.router.navigate(['/', this.activeLocale(), 'articles', article.id, 'edit'], { replaceUrl: true });
        }
      },
      error: () => {
        this.error.set('儲存文章失敗。請確認 API server 是否啟動。');
        this.isSaving.set(false);
      },
      complete: () => this.isSaving.set(false),
    });
  }

  private buildRequest(status: ArticleStatus): ArticleUpsertRequest {
    this.persistActiveDraft();
    const value = this.form.getRawValue();
    const drafts = Object.values(this.translationDrafts()).filter((draft) => draft.title.trim() && draft.slug.trim());
    const defaultDraft = this.translationDrafts()['zh-Hant'];
    if (!defaultDraft) throw new Error('繁體中文內容為必填。');
    return {
      title: defaultDraft.title,
      slug: defaultDraft.slug,
      excerpt: defaultDraft.excerpt,
      coverImageUrl: value.coverImageUrl.trim() || null,
      tags: defaultDraft.tags,
      contentJson: defaultDraft.contentJson,
      status,
      translations: drafts,
    };
  }

  private applyArticle(article: Article, notice = '') {
    this.articleId.set(article.id);
    this.status.set(article.status);
    const translations = article.translations?.length
      ? article.translations
      : [{ locale: 'zh-Hant', slug: article.slug, title: article.title, excerpt: article.excerpt, tags: article.tags, contentJson: article.contentJson, updatedAt: article.updatedAt }];
    this.translationDrafts.set(Object.fromEntries(translations.map((translation) => [translation.locale, {
      locale: translation.locale,
      title: translation.title,
      slug: translation.slug,
      excerpt: translation.excerpt,
      tags: translation.tags,
      contentJson: translation.contentJson ?? blankContent,
    }])));
    const locale = this.route.snapshot.paramMap.get('locale') || 'zh-Hant';
    this.activeLocale.set(locale);
    this.form.patchValue({ coverImageUrl: article.coverImageUrl ?? '' });
    this.applyDraft(this.translationDrafts()[locale] ?? this.translationDrafts()['zh-Hant']);
    this.notice.set(notice);
  }

  private persistActiveDraft() {
    const value = this.form.getRawValue();
    const locale = this.activeLocale();
    this.translationDrafts.update((drafts) => ({
      ...drafts,
      [locale]: {
        locale,
        title: value.title.trim(),
        slug: this.form.controls.slug.value.trim(),
        excerpt: value.excerpt.trim(),
        tags: value.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        contentJson: this.content(),
      },
    }));
  }

  private applyDraft(draft?: ArticleTranslationInput) {
    const value = draft ?? { locale: this.activeLocale(), title: '', slug: '', excerpt: '', tags: [], contentJson: blankContent };
    this.content.set(value.contentJson ?? blankContent);
    this.form.patchValue({ title: value.title, excerpt: value.excerpt, tags: value.tags.join(', ') });
  }
}
