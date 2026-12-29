import { NgClass, NgComponentOutlet } from '@angular/common';
import { Component, HostListener, inject, signal } from '@angular/core';

import { OverlayEntry, OverlayService } from './overlay.service';

@Component({
  selector: 'blog-host-overlay',
  imports: [NgClass, NgComponentOutlet],
  templateUrl: './host-overlay.component.html',
  styleUrl: './host-overlay.component.scss',
})
export class HostOverlayComponent {
  readonly overlay = inject(OverlayService);
  private readonly positionVersion = signal(0);

  @HostListener('document:keydown.escape')
  closeTop() {
    this.overlay.closeTop();
  }

  @HostListener('window:resize')
  @HostListener('window:scroll')
  refreshPopoverPosition() {
    this.positionVersion.update((version) => version + 1);
  }

  popoverPosition(entry: OverlayEntry) {
    this.positionVersion();

    if (entry.config.kind !== 'popover' || !entry.config.anchor) {
      return { top: 0, left: 0, transform: '' };
    }

    const rect = entry.config.anchor.getBoundingClientRect();
    const placement = entry.config.placement ?? 'bottom-start';
    const isTop = placement.startsWith('top');
    const isEnd = placement.endsWith('end');

    return {
      top: isTop ? rect.top - 8 : rect.bottom + 8,
      left: isEnd ? rect.right : rect.left,
      transform: `${isTop ? 'translateY(-100%)' : ''}${isEnd ? ' translateX(-100%)' : ''}`.trim(),
    };
  }
}
