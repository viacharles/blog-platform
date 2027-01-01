import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  signal,
} from '@angular/core';
import { Collapsible, CollapsibleSummary, OverlayRef, OverlayService } from '@blog/ui';
import { JSONContent, Editor } from '@tiptap/core';
import { Mark } from '@tiptap/pm/model';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { TableKit } from '@tiptap/extension-table';

import { ImageUploadService } from '../core/image-upload.service';
import { LinkDialogComponent, LinkDialogData, LinkDialogResult } from './link-dialog.component';
import { TableActionsComponent, TableActionsData } from './table-actions.component';
import { CollapsibleActionsComponent, CollapsibleActionsData } from './collapsible-actions.component';
import { EditorIconComponent } from './editor-icon.component';

const emptyDocument: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
    },
  ],
};

interface LinkEditContext {
  from: number;
  to: number;
  text: string;
  url: string;
}

@Component({
  selector: 'app-tiptap-editor',
  imports: [EditorIconComponent],
  templateUrl: './tiptap-editor.component.html',
  styleUrl: './tiptap-editor.component.scss',
})
export class TiptapEditorComponent implements AfterViewInit, OnChanges, OnDestroy {
  private static readonly maxImageDimension = 500;
  private static readonly outputMimeType = 'image/webp';
  private static readonly outputQuality = 0.85;

  private readonly imageUpload = inject(ImageUploadService);
  private readonly overlay = inject(OverlayService);
  private isApplyingInput = false;
  private pendingLinkContext?: LinkEditContext;
  private tableActionsOverlay?: OverlayRef;
  private collapsibleActionsOverlay?: OverlayRef;

  @Input() content: JSONContent = emptyDocument;
  @Output() contentChange = new EventEmitter<JSONContent>();
  @Output() uploadError = new EventEmitter<string>();
  @ViewChild('editorHost') private editorHost?: ElementRef<HTMLElement>;

  editor?: Editor;
  readonly selectionVersion = signal(0);

  ngAfterViewInit() {
    this.editor = new Editor({
      element: this.editorHost?.nativeElement,
      extensions: [
        StarterKit.configure({
          link: false,
        }),
        Link.configure({
          openOnClick: false,
          HTMLAttributes: {
            target: '_blank',
            rel: 'noopener noreferrer',
          },
        }),
        Image.configure({
          allowBase64: false,
          inline: false,
        }),
        TableKit.configure({
          table: {
            resizable: true,
          },
        }),
        CollapsibleSummary,
        Collapsible,
      ],
      content: this.content,
      editorProps: {
        attributes: {
          class: 'editor-surface',
          spellcheck: 'true',
        },
        handlePaste: (_view, event) => this.handlePaste(event),
        handleClick: (_view, pos) => {
          const domNode = this.editor?.view.domAtPos(pos).node;
          const element = domNode instanceof Element ? domNode : domNode?.parentElement;
          const cell = element?.closest('td, th');
          if (cell instanceof HTMLElement) {
            this.openTableActions(cell);
          }
          const details = element?.closest('details');
          if (details instanceof HTMLElement) {
            this.openCollapsibleActions(details);
          }
          return false;
        },
      },
      onUpdate: ({ editor }) => {
        if (!this.isApplyingInput) {
          this.contentChange.emit(editor.getJSON());
        }
        this.selectionVersion.update((version) => version + 1);
      },
      onSelectionUpdate: () => {
        this.selectionVersion.update((version) => version + 1);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['content'] && this.content && this.editor) {
      if (this.isSameContent(this.content, this.editor.getJSON())) {
        return;
      }

      this.isApplyingInput = true;
      this.editor.commands.setContent(this.content);
      this.isApplyingInput = false;
    }
  }

  ngOnDestroy() {
    this.editor?.destroy();
  }

  setParagraph() {
    this.editor?.chain().focus().setParagraph().run();
  }

  toggleHeading() {
    this.editor?.chain().focus().toggleHeading({ level: 2 }).run();
  }

  toggleBold() {
    this.editor?.chain().focus().toggleBold().run();
  }

  toggleItalic() {
    this.editor?.chain().focus().toggleItalic().run();
  }

  toggleBulletList() {
    this.editor?.chain().focus().toggleBulletList().run();
  }

  toggleCodeBlock() {
    this.editor?.chain().focus().toggleCodeBlock().run();
  }

  insertTable() {
    this.editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  }

  insertCollapsible() {
    this.editor
      ?.chain()
      .focus()
      .insertContent({
        type: 'collapsible',
        attrs: { open: false },
        content: [
          {
            type: 'collapsibleSummary',
            content: [{ type: 'text', text: '點擊展開' }],
          },
          {
            type: 'paragraph',
          },
        ],
      })
      .run();
  }

  toggleCollapsibleOpen() {
    const open = this.editor?.getAttributes('collapsible')['open'] ?? false;
    this.editor?.chain().focus().updateAttributes('collapsible', { open: !open }).run();
  }

  isCollapsibleActive() {
    this.selectionVersion();
    return this.editor?.isActive('collapsible') ?? false;
  }

  openCollapsibleActionsFromToolbar() {
    const anchor = this.getCollapsibleAnchor();
    if (anchor) this.openCollapsibleActions(anchor);
  }

  unwrapCollapsible() {
    const context = this.getCollapsibleContext();
    if (!context || !this.editor) return;
    const transaction = this.editor.state.tr.replaceWith(
      context.pos,
      context.pos + context.node.nodeSize,
      context.node.content,
    );
    this.editor.view.dispatch(transaction);
    this.editor.commands.focus();
  }

  deleteCollapsible() {
    const context = this.getCollapsibleContext();
    if (!context || !this.editor) return;
    this.editor.chain().focus().deleteRange({ from: context.pos, to: context.pos + context.node.nodeSize }).run();
  }

  isCollapsibleOpen() {
    return this.editor?.getAttributes('collapsible')['open'] ?? false;
  }

  addRowAfter() {
    this.editor?.chain().focus().addRowAfter().run();
  }

  addColumnAfter() {
    this.editor?.chain().focus().addColumnAfter().run();
  }

  deleteRow() {
    this.editor?.chain().focus().deleteRow().run();
  }

  deleteColumn() {
    this.editor?.chain().focus().deleteColumn().run();
  }

  toggleHeaderRow() {
    this.editor?.chain().focus().toggleHeaderRow().run();
  }

  deleteTable() {
    this.editor?.chain().focus().deleteTable().run();
  }

  isTableActive() {
    this.selectionVersion();
    return this.editor?.isActive('table') ?? false;
  }

  private openTableActions(anchor: HTMLElement) {
    this.tableActionsOverlay?.close();

    const data: TableActionsData = {
      addRowAfter: () => this.addRowAfter(),
      addColumnAfter: () => this.addColumnAfter(),
      deleteRow: () => this.deleteRow(),
      deleteColumn: () => this.deleteColumn(),
      toggleHeaderRow: () => this.toggleHeaderRow(),
      deleteTable: () => this.deleteTable(),
    };

    this.tableActionsOverlay = this.overlay.open<TableActionsData>(TableActionsComponent, {
      data,
      config: {
        kind: 'popover',
        anchor,
        placement: 'top-end',
        closeOnBackdrop: true,
        ariaLabel: 'Table actions',
      },
    });
    this.tableActionsOverlay.afterClosed$.subscribe(() => {
      this.tableActionsOverlay = undefined;
    });
  }

  private openCollapsibleActions(anchor: HTMLElement) {
    this.collapsibleActionsOverlay?.close();
    const data: CollapsibleActionsData = {
      toggleOpen: () => this.toggleCollapsibleOpen(),
      unwrap: () => this.unwrapCollapsible(),
      deleteBlock: () => this.deleteCollapsible(),
    };
    this.collapsibleActionsOverlay = this.overlay.open<CollapsibleActionsData>(CollapsibleActionsComponent, {
      data,
      config: {
        kind: 'popover',
        anchor,
        placement: 'top-end',
        closeOnBackdrop: true,
        ariaLabel: 'Toggle block actions',
      },
    });
    this.collapsibleActionsOverlay.afterClosed$.subscribe(() => {
      this.collapsibleActionsOverlay = undefined;
    });
  }

  private getCollapsibleAnchor() {
    const node = this.editor?.view.domAtPos(this.editor.state.selection.from).node;
    const element = node instanceof Element ? node : node?.parentElement;
    const details = element?.closest('details');
    return details instanceof HTMLElement ? details : null;
  }

  private getCollapsibleContext() {
    if (!this.editor) return null;
    const { $from } = this.editor.state.selection;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      const node = $from.node(depth);
      if (node.type.name === 'collapsible') {
        return { node, pos: $from.before(depth) };
      }
    }
    return null;
  }

  openLinkDialog() {
    if (!this.editor) {
      return;
    }

    const context = this.getLinkEditContext();
    this.pendingLinkContext = context;

    const data: LinkDialogData = {
      url: context.url,
      text: context.text,
    };

    const ref = this.overlay.open<LinkDialogData, LinkDialogResult>(LinkDialogComponent, {
      data,
      config: {
        ariaLabel: 'Insert link',
        closeOnBackdrop: true,
        panelClass: 'fullscreen',
      },
    });

    ref.afterClosed$.subscribe((result) => {
      if (result) {
        this.insertLink(result, this.pendingLinkContext);
      }

      this.pendingLinkContext = undefined;
    });
  }

  private handlePaste(event: ClipboardEvent): boolean {
    const files = Array.from(event.clipboardData?.files ?? []).filter((file) =>
      file.type.startsWith('image/'),
    );
    if (files.length === 0) {
      return false;
    }

    event.preventDefault();

    void this.uploadPastedImages(files);

    return true;
  }

  private async uploadPastedImages(files: File[]) {
    for (const file of files) {
      try {
        const optimizedFile = await this.optimizeImage(file);
        this.imageUpload.upload(optimizedFile).subscribe({
          next: ({ url }) => {
            this.editor?.chain().focus().setImage({ src: url, alt: file.name }).run();
          },
          error: () =>
            this.uploadError.emit(
              '圖片上傳失敗，請確認格式是 PNG、JPEG 或 WebP，且檔案大小未超過限制。',
            ),
        });
      } catch {
        this.uploadError.emit('圖片處理失敗，請換一張圖片再試一次。');
      }
    }
  }

  private getLinkEditContext(): LinkEditContext {
    if (!this.editor) {
      return {
        from: 0,
        to: 0,
        text: '',
        url: '',
      };
    }

    const { from, to, empty } = this.editor.state.selection;
    if (!empty) {
      return {
        from,
        to,
        text: this.editor.state.doc.textBetween(from, to, ' ').trim(),
        url: this.editor.getAttributes('link')['href'] ?? '',
      };
    }

    return (
      this.getActiveLinkContext() ?? {
        from,
        to,
        text: '',
        url: this.editor.getAttributes('link')['href'] ?? '',
      }
    );
  }

  private getActiveLinkContext(): LinkEditContext | null {
    if (!this.editor?.isActive('link')) {
      return null;
    }

    const { state } = this.editor;
    const linkType = state.schema.marks['link'];
    const href = this.editor.getAttributes('link')['href'];
    const $from = state.selection.$from;
    const parent = $from.parent;
    const cursorOffset = $from.parentOffset;
    const linkedTextNodes: { start: number; end: number; mark: Mark }[] = [];

    parent.forEach((node, offset) => {
      const mark = linkType.isInSet(node.marks);
      if (node.isText && mark && mark.attrs['href'] === href) {
        linkedTextNodes.push({
          start: offset,
          end: offset + node.nodeSize,
          mark,
        });
      }
    });

    const activeNodeIndex = linkedTextNodes.findIndex(
      (node) => cursorOffset >= node.start && cursorOffset <= node.end,
    );
    if (activeNodeIndex === -1) {
      return null;
    }

    let startIndex = activeNodeIndex;
    let endIndex = activeNodeIndex;

    while (
      startIndex > 0 &&
      linkedTextNodes[startIndex - 1].end === linkedTextNodes[startIndex].start &&
      linkedTextNodes[startIndex - 1].mark.eq(linkedTextNodes[startIndex].mark)
    ) {
      startIndex -= 1;
    }

    while (
      endIndex < linkedTextNodes.length - 1 &&
      linkedTextNodes[endIndex].end === linkedTextNodes[endIndex + 1].start &&
      linkedTextNodes[endIndex].mark.eq(linkedTextNodes[endIndex + 1].mark)
    ) {
      endIndex += 1;
    }

    const from = $from.start() + linkedTextNodes[startIndex].start;
    const to = $from.start() + linkedTextNodes[endIndex].end;

    return {
      from,
      to,
      text: state.doc.textBetween(from, to, ' ').trim(),
      url: href ?? '',
    };
  }

  private insertLink(result: LinkDialogResult, context?: LinkEditContext) {
    if (!this.editor || !context) {
      return;
    }

    this.editor
      .chain()
      .focus()
      .insertContentAt(
        {
          from: context.from,
          to: context.to,
        },
        {
          type: 'text',
          text: result.text,
          marks: [
            {
              type: 'link',
              attrs: {
                href: result.url,
                target: '_blank',
                rel: 'noopener noreferrer',
              },
            },
          ],
        },
      )
      .run();
  }

  private async optimizeImage(file: File): Promise<File> {
    const image = await this.loadImage(file);
    const { width, height } = this.getScaledDimensions(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context is unavailable.');
    }

    context.drawImage(image, 0, 0, width, height);
    const blob = await this.canvasToBlob(
      canvas,
      TiptapEditorComponent.outputMimeType,
      TiptapEditorComponent.outputQuality,
    );
    const originalBaseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    return new File([blob], `${originalBaseName}.webp`, {
      type: TiptapEditorComponent.outputMimeType,
      lastModified: Date.now(),
    });
  }

  private loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new window.Image();
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Unable to decode pasted image.'));
      };
      image.src = objectUrl;
    });
  }

  private getScaledDimensions(width: number, height: number) {
    const scale = Math.min(1, TiptapEditorComponent.maxImageDimension / Math.max(width, height));

    return {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
    };
  }

  private canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
            return;
          }

          reject(new Error('Canvas export failed.'));
        },
        type,
        quality,
      );
    });
  }

  private isSameContent(left: JSONContent, right: JSONContent) {
    return JSON.stringify(left) === JSON.stringify(right);
  }
}
