import { Component, inject } from '@angular/core';

import { OverlayRef } from '../overlay/overlay-ref';
import { OVERLAY_REF } from '../overlay/overlay.tokens';

@Component({
  selector: 'blog-fullscreen-dialog-layout',
  templateUrl: './fullscreen-dialog-layout.component.html',
  styleUrl: './fullscreen-dialog-layout.component.scss'
})
export class FullscreenDialogLayoutComponent {
  private readonly overlayRef = inject<OverlayRef>(OVERLAY_REF);

  close() {
    this.overlayRef.close();
  }
}

