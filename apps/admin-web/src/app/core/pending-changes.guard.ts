import { CanDeactivateFn } from '@angular/router';

import { ArticleEditorPage } from '../pages/editor/article-editor.page';

export const pendingChangesGuard: CanDeactivateFn<ArticleEditorPage> = (component) =>
  component.canDeactivate();
