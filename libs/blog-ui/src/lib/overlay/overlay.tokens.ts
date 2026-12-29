import { InjectionToken } from '@angular/core';

import { OverlayRef } from './overlay-ref';

export interface OverlayConfig {
  ariaLabel?: string;
  closeOnBackdrop?: boolean;
  panelClass?: string;
  kind?: 'modal' | 'popover';
  anchor?: HTMLElement;
  placement?: 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
}

export const OVERLAY_DATA = new InjectionToken<unknown>('OVERLAY_DATA');
export const OVERLAY_REF = new InjectionToken<OverlayRef>('OVERLAY_REF');
