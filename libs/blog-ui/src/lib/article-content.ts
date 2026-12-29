import { JSONContent } from '@tiptap/core';

export interface TocEntry {
  id: string;
  label: string;
  level: number;
}
interface JsonMark {
  type: string;
  attrs?: Record<string, unknown>;
}
interface RenderState {
  headingCounts: Map<string, number>;
  toc: TocEntry[];
}
export interface RenderedArticleContent {
  html: string;
  toc: TocEntry[];
}

export function renderArticleContent(
  document: JSONContent | null | undefined,
): RenderedArticleContent {
  const state: RenderState = { headingCounts: new Map<string, number>(), toc: [] };
  const html = renderNodes(document?.content ?? [], state).join('');
  return { html: html || '<p>這篇文章還沒有內容。</p>', toc: state.toc };
}

function renderNodes(nodes: JSONContent[], state: RenderState): string[] {
  return nodes.map((node) => renderNode(node, state)).filter((node) => node.length > 0);
}

function renderNode(node: JSONContent, state: RenderState): string {
  switch (node.type) {
    case 'paragraph': {
      const content = renderInlineNodes(node.content ?? [], state);
      return `<p>${content || '<br />'}</p>`;
    }
    case 'heading': {
      const level = normalizeHeadingLevel(node.attrs?.['level']);
      const content = renderInlineNodes(node.content ?? [], state);
      const plainText = extractPlainText(node).trim() || `section-${state.toc.length + 1}`;
      const id = createHeadingId(plainText, state);
      state.toc.push({ id, label: plainText, level });
      return `<h${level} id="${escapeHtml(id)}">${content}</h${level}>`;
    }
    case 'bulletList':
      return `<ul>${renderNodes(node.content ?? [], state).join('')}</ul>`;
    case 'orderedList':
      return `<ol>${renderNodes(node.content ?? [], state).join('')}</ol>`;
    case 'listItem':
      return `<li>${renderNodes(node.content ?? [], state).join('')}</li>`;
    case 'blockquote':
      return `<blockquote>${renderNodes(node.content ?? [], state).join('')}</blockquote>`;
    case 'collapsible': {
      const open = node.attrs?.['open'] ? ' open' : '';
      return `<details${open}>${renderNodes(node.content ?? [], state).join('')}</details>`;
    }
    case 'collapsibleSummary':
      return `<summary>${renderInlineNodes(node.content ?? [], state)}</summary>`;
    case 'table':
      return `<table>${renderNodes(node.content ?? [], state).join('')}</table>`;
    case 'tableRow':
      return `<tr>${renderNodes(node.content ?? [], state).join('')}</tr>`;
    case 'tableHeader':
      return `<th>${renderNodes(node.content ?? [], state).join('')}</th>`;
    case 'tableCell':
      return `<td>${renderNodes(node.content ?? [], state).join('')}</td>`;
    case 'image': {
      const src = escapeAttribute(String(node.attrs?.['src'] ?? ''));
      if (!src) return '';
      const alt = escapeAttribute(String(node.attrs?.['alt'] ?? ''));
      return `<figure class="article-figure"><img src="${src}" alt="${alt}" loading="lazy" /></figure>`;
    }
    case 'horizontalRule':
      return '<hr />';
    case 'codeBlock':
      return `<pre><code>${highlightCode(extractPlainText(node))}</code></pre>`;
    case 'hardBreak':
      return '<br />';
    case 'text':
      return applyMarks(escapeHtml(node.text ?? ''), node.marks ?? []);
    default:
      return renderNodes(node.content ?? [], state).join('');
  }
}

function renderInlineNodes(nodes: JSONContent[], state: RenderState): string {
  return nodes.map((node) => renderNode(node, state)).join('');
}

function applyMarks(content: string, marks: JsonMark[]): string {
  return marks.reduce((html, mark) => {
    switch (mark.type) {
      case 'bold':
        return `<strong>${html}</strong>`;
      case 'italic':
        return `<em>${html}</em>`;
      case 'code':
        return `<code>${html}</code>`;
      case 'link': {
        const href = escapeAttribute(String(mark.attrs?.['href'] ?? '#'));
        return `<a href="${href}" target="_blank" rel="noreferrer">${html}</a>`;
      }
      default:
        return html;
    }
  }, content);
}

function normalizeHeadingLevel(level: unknown): number {
  return level === 3 || level === 4 || level === 5 || level === 6 ? level : 2;
}

function createHeadingId(text: string, state: RenderState): string {
  const base = slugify(text) || `section-${state.toc.length + 1}`;
  const seenCount = state.headingCounts.get(base) ?? 0;
  state.headingCounts.set(base, seenCount + 1);
  return seenCount === 0 ? base : `${base}-${seenCount + 1}`;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s/]+/g, '-')
    .replace(/[^\p{Letter}\p{Number}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function extractPlainText(node: JSONContent): string {
  if (node.type === 'text') return node.text ?? '';
  return (node.content ?? []).map((child) => extractPlainText(child)).join('');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeAttribute(value: string): string {
  return escapeHtml(value);
}

function highlightCode(code: string): string {
  const tokenPattern =
    /(\/\/.*|\/\*[\s\S]*?\*\/|`(?:\\[\s\S]|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b(?:abstract|async|await|boolean|break|case|catch|class|const|continue|default|do|else|enum|export|extends|false|finally|for|from|function|if|implements|import|in|interface|let|new|null|number|of|private|protected|public|return|static|string|super|switch|this|throw|true|try|type|undefined|var|void|while|yield)\b|\b\d+(?:\.\d+)?\b|[{}()[\].,;:?]|[-+*/%=!<>|&]+)/g;
  let html = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(code)) !== null) {
    html += escapeHtml(code.slice(lastIndex, match.index));
    html += renderCodeToken(match[0]);
    lastIndex = match.index + match[0].length;
  }
  return html + escapeHtml(code.slice(lastIndex));
}

function renderCodeToken(token: string): string {
  const escaped = escapeHtml(token);
  if (token.startsWith('//') || token.startsWith('/*'))
    return `<span class="token-comment">${escaped}</span>`;
  if (token.startsWith('"') || token.startsWith("'") || token.startsWith('`'))
    return `<span class="token-string">${escaped}</span>`;
  if (/^\d/.test(token)) return `<span class="token-number">${escaped}</span>`;
  if (/^[{}()[\].,;:?]$/.test(token)) return `<span class="token-punctuation">${escaped}</span>`;
  if (/^[-+*/%=!<>|&]+$/.test(token)) return `<span class="token-operator">${escaped}</span>`;
  return `<span class="token-keyword">${escaped}</span>`;
}
