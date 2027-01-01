import { Component, inject } from '@angular/core';
import { OVERLAY_DATA, OVERLAY_REF, OverlayRef } from '@blog/ui';

import { EditorIconComponent } from './editor-icon.component';

export interface CollapsibleActionsData {
  toggleOpen: () => void;
  unwrap: () => void;
  deleteBlock: () => void;
}

@Component({
  selector: 'app-collapsible-actions',
  imports: [EditorIconComponent],
  templateUrl: './collapsible-actions.component.html',
  styleUrl: './collapsible-actions.component.scss',
})
export class CollapsibleActionsComponent {
  readonly data = inject(OVERLAY_DATA) as CollapsibleActionsData;
  private readonly overlayRef = inject(OVERLAY_REF) as OverlayRef;

  toggleOpen() {
    this.data.toggleOpen();
    this.overlayRef.close();
  }

  unwrap() {
    this.data.unwrap();
    this.overlayRef.close();
  }

  deleteBlock() {
    this.data.deleteBlock();
    this.overlayRef.close();
  }
}
