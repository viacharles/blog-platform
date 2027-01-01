import { Injectable } from '@angular/core';
import { JSONContent } from '@tiptap/core';

export interface EditorDraftSnapshot {
  key: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImageUrl: string;
  tags: string;
  content: JSONContent;
}

@Injectable({ providedIn: 'root' })
export class EditorDraftRecoveryService {
  private capture?: () => EditorDraftSnapshot;
  private draft: EditorDraftSnapshot | null = null;
  private skipNextNavigationWarning = false;

  registerCapture(capture: () => EditorDraftSnapshot) {
    this.capture = capture;
    return () => {
      this.capture = undefined;
    };
  }

  captureForSessionExpiry() {
    if (!this.capture) return;
    this.draft = this.capture();
    this.skipNextNavigationWarning = true;
  }

  consume(key: string) {
    if (!this.draft || this.draft.key !== key) return null;
    const draft = this.draft;
    this.draft = null;
    return draft;
  }

  consumeSkipNavigationWarning() {
    const shouldSkip = this.skipNextNavigationWarning;
    this.skipNextNavigationWarning = false;
    return shouldSkip;
  }
}
