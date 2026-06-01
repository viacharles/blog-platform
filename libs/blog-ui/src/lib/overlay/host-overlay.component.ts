import { NgClass, NgComponentOutlet } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';

import { OverlayService } from './overlay.service';

@Component({
  selector: 'blog-host-overlay',
  imports: [NgClass, NgComponentOutlet],
  templateUrl: './host-overlay.component.html',
  styleUrl: './host-overlay.component.scss'
})
export class HostOverlayComponent {
  readonly overlay = inject(OverlayService);

  @HostListener('document:keydown.escape')
  closeTop() {
    this.overlay.closeTop();
  }
}

