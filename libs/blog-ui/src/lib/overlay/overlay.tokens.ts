import { InjectionToken } from '@angular/core';

import { OverlayRef } from './overlay-ref';

export interface OverlayConfig {
  ariaLabel?: string;
  closeOnBackdrop?: boolean;
  panelClass?: string;
}

export const OVERLAY_DATA = new InjectionToken<unknown>('OVERLAY_DATA');
export const OVERLAY_REF = new InjectionToken<OverlayRef>('OVERLAY_REF');

