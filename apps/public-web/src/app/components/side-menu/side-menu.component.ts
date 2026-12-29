import { NgClass } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ArticleGroup } from '../../core/public-blog.models';

@Component({
  selector: 'app-side-menu',
  imports: [NgClass, RouterLink],
  templateUrl: './side-menu.component.html',
  styleUrl: './side-menu.component.scss'
})
export class SideMenuComponent {
  readonly groups = input.required<ArticleGroup[]>();
  readonly expandedGroups = input<Record<string, boolean>>({});
  readonly currentSlug = input<string | null>(null);
  readonly locale = input('zh-Hant');

  readonly groupToggled = output<string>();
  readonly linkClicked = output<void>();

  isExpanded(label: string) {
    return this.expandedGroups()[label] ?? false;
  }
}

