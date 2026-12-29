import { Component, Input } from '@angular/core';
import { JSONContent } from '@tiptap/core';
import { renderArticleContent } from '@blog/ui';

@Component({
  selector: 'app-article-preview',
  templateUrl: './article-preview.component.html',
  styleUrl: './article-preview.component.scss',
})
export class ArticlePreviewComponent {
  @Input() title = '';
  @Input() excerpt = '';
  @Input() coverImageUrl = '';
  @Input() tags = '';
  @Input() content: JSONContent = { type: 'doc', content: [] };

  renderedHtml() {
    return renderArticleContent(this.content).html;
  }

  tagList() {
    return this.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
}
