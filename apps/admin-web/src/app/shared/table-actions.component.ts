import { Component, inject } from '@angular/core';
import { OVERLAY_DATA, OVERLAY_REF, OverlayRef } from '@blog/ui';
import { EditorIconComponent } from './editor-icon.component';

export interface TableActionsData {
  addRowAfter: () => void;
  addColumnAfter: () => void;
  deleteRow: () => void;
  deleteColumn: () => void;
  toggleHeaderRow: () => void;
  deleteTable: () => void;
}

@Component({
  selector: 'app-table-actions',
  imports: [EditorIconComponent],
  templateUrl: './table-actions.component.html',
  styleUrl: './table-actions.component.scss',
})
export class TableActionsComponent {
  readonly data = inject(OVERLAY_DATA) as TableActionsData;
  private readonly overlayRef = inject(OVERLAY_REF) as OverlayRef;

  close() {
    this.overlayRef.close();
  }
}
