import { Component, Input } from '@angular/core';

export type EditorIconName =
  | 'paragraph'
  | 'heading'
  | 'bold'
  | 'italic'
  | 'list'
  | 'code'
  | 'link'
  | 'table'
  | 'toggle'
  | 'row-add'
  | 'column-add'
  | 'row-remove'
  | 'column-remove'
  | 'header'
  | 'trash'
  | 'more';

@Component({
  selector: 'app-editor-icon',
  template: `
    <svg class="editor-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      @switch (name) {
        @case ('paragraph') {
          <path d="M5 6h14M5 12h14M5 18h9M9 4v16" />
        }
        @case ('heading') {
          <path d="M4 5v14M4 12h8M12 5v14M16 8h4l-4 4h4M16 19h4" />
        }
        @case ('bold') {
          <path d="M7 5h6a3 3 0 0 1 0 6H7V5Zm0 6h7a4 4 0 0 1 0 8H7v-8ZM7 5v14" />
        }
        @case ('italic') {
          <path d="M10 5h8M6 19h8M14 5 10 19" />
        }
        @case ('list') {
          <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
        }
        @case ('code') {
          <path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 4l-4 16" />
        }
        @case ('link') {
          <path
            d="M10 13a5 5 0 0 0 7.07.07l2-2a5 5 0 0 0-7.07-7.07l-1.15 1.15M14 11a5 5 0 0 0-7.07-.07l-2 2A5 5 0 0 0 12 20l1.15-1.15"
          />
        }
        @case ('table') {
          <rect x="4" y="5" width="16" height="14" rx="1" />
          <path d="M4 10h16M4 15h16M10 5v14M15 5v14" />
        }
        @case ('toggle') {
          <path d="m7 9 5 5 5-5M4 5h16M4 19h16" />
        }
        @case ('row-add') {
          <path d="M4 6h12M4 12h12M4 18h12M19 15v6M16 18h6" />
        }
        @case ('column-add') {
          <path d="M6 4v12M12 4v12M18 4v12M18 18v6M15 21h6" />
        }
        @case ('row-remove') {
          <path d="M4 6h12M4 12h12M4 18h12M17 18h5" />
        }
        @case ('column-remove') {
          <path d="M6 4v12M12 4v12M18 4v12M16 21h5" />
        }
        @case ('header') {
          <path d="M4 5h16v4H4zM4 12h16M4 18h16" />
        }
        @case ('trash') {
          <path d="M4 7h16M10 11v5M14 11v5M6 7l1 13h10l1-13M9 7V4h6v3" />
        }
        @case ('more') {
          <path d="M5 12h.01M12 12h.01M19 12h.01" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    .editor-icon {
      width: 18px;
      height: 18px;
      fill: none;
      stroke: currentColor;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 1.8;
    }
  `,
})
export class EditorIconComponent {
  @Input({ required: true }) name!: EditorIconName;
}
