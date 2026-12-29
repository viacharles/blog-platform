import { Component, inject, signal } from '@angular/core';
import { FullscreenDialogLayoutComponent, OVERLAY_DATA, OVERLAY_REF, OverlayRef } from '@blog/ui';

import { SideMenuComponent } from '../components/side-menu/side-menu.component';
import { ArticleGroup } from '../core/public-blog.models';

export interface PublicSideMenuDialogData {
  groups: ArticleGroup[];
  currentSlug: string | null;
  locale: string;
  expandedGroups: Record<string, boolean>;
}

@Component({
  selector: 'app-public-side-menu-dialog',
  imports: [FullscreenDialogLayoutComponent, SideMenuComponent],
  templateUrl: './public-side-menu-dialog.component.html',
  styleUrl: './public-side-menu-dialog.component.scss'
})
export class PublicSideMenuDialogComponent {
  private readonly overlayRef = inject<OverlayRef>(OVERLAY_REF);
  private readonly data = inject(OVERLAY_DATA) as PublicSideMenuDialogData;

  readonly groups = this.data.groups;
  readonly currentSlug = this.data.currentSlug;
  readonly locale = this.data.locale;
  readonly expandedGroups = signal({ ...this.data.expandedGroups });

  toggleGroup(label: string) {
    this.expandedGroups.update((groups) => ({
      ...groups,
      [label]: !groups[label]
    }));
  }

  close() {
    this.overlayRef.close();
  }
}
