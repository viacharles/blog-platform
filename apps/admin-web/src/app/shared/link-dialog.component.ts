import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FullscreenDialogLayoutComponent, OVERLAY_DATA, OVERLAY_REF, OverlayRef } from '@blog/ui';

export interface LinkDialogData {
  url: string;
  text: string;
}

export interface LinkDialogResult {
  url: string;
  text: string;
}

@Component({
  selector: 'app-link-dialog',
  imports: [FullscreenDialogLayoutComponent, ReactiveFormsModule],
  templateUrl: './link-dialog.component.html',
  styleUrl: './link-dialog.component.scss'
})
export class LinkDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly overlayRef = inject<OverlayRef<LinkDialogResult>>(OVERLAY_REF);
  private readonly data = inject(OVERLAY_DATA) as LinkDialogData;

  readonly form = this.fb.nonNullable.group({
    url: [this.data.url, [Validators.required, Validators.maxLength(2048)]],
    text: [this.data.text, [Validators.required, Validators.maxLength(240)]]
  });

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.overlayRef.close({
      url: this.normalizeUrl(value.url),
      text: value.text.trim()
    });
  }

  cancel() {
    this.overlayRef.close();
  }

  private normalizeUrl(url: string) {
    const trimmed = url.trim();
    if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(trimmed)) {
      return trimmed;
    }

    return `https://${trimmed}`;
  }
}

