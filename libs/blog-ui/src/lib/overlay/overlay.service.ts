import { Injectable, Injector, Type, inject, signal } from '@angular/core';

import { OverlayRef } from './overlay-ref';
import { OVERLAY_DATA, OVERLAY_REF, OverlayConfig } from './overlay.tokens';

export interface OverlayOpenOptions<TData = unknown> {
  data?: TData;
  config?: OverlayConfig;
}

export interface OverlayEntry {
  id: string;
  component: Type<unknown>;
  injector: Injector;
  ref: OverlayRef<any>;
  config: Required<Pick<OverlayConfig, 'closeOnBackdrop'>> & Omit<OverlayConfig, 'closeOnBackdrop'>;
}

@Injectable({ providedIn: 'root' })
export class OverlayService {
  private readonly parentInjector = inject(Injector);
  private readonly entriesSignal = signal<OverlayEntry[]>([]);

  readonly entries = this.entriesSignal.asReadonly();

  open<TData = unknown, TResult = unknown>(
    component: Type<unknown>,
    options: OverlayOpenOptions<TData> = {},
  ): OverlayRef<TResult> {
    const id = this.createId();
    const ref = new OverlayRef<TResult>((result) => this.close(id, result));
    const injector = Injector.create({
      parent: this.parentInjector,
      providers: [
        { provide: OVERLAY_DATA, useValue: options.data },
        { provide: OVERLAY_REF, useValue: ref },
      ],
    });

    this.entriesSignal.update((entries) => [
      ...entries,
      {
        id,
        component,
        injector,
        ref,
        config: {
          closeOnBackdrop: options.config?.closeOnBackdrop ?? true,
          ariaLabel: options.config?.ariaLabel,
          panelClass: options.config?.panelClass,
          kind: options.config?.kind ?? 'modal',
          anchor: options.config?.anchor,
          placement: options.config?.placement ?? 'bottom-start',
        },
      },
    ]);

    return ref;
  }

  closeTop() {
    const top = this.entriesSignal().at(-1);
    top?.ref.close();
  }

  private close<TResult>(id: string, result?: TResult) {
    const entry = this.entriesSignal().find((candidate) => candidate.id === id);
    this.entriesSignal.update((entries) => entries.filter((candidate) => candidate.id !== id));
    entry?.ref.complete(result);
  }

  private createId() {
    return (
      globalThis.crypto?.randomUUID?.() ??
      `overlay-${Date.now()}-${Math.random().toString(16).slice(2)}`
    );
  }
}
