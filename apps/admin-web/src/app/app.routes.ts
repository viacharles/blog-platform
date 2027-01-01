import { Routes } from '@angular/router';

import { authGuard } from './core/auth.guard';
import { LoginPage } from './pages/login/login.page';
import { ArticleListPage } from './pages/articles/article-list.page';
import { ArticleEditorPage } from './pages/editor/article-editor.page';
import { ForgotPasswordPage } from './pages/forgot-password/forgot-password.page';
import { ResetPasswordPage } from './pages/reset-password/reset-password.page';
import { pendingChangesGuard } from './core/pending-changes.guard';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPage
  },
  {
    path: 'forgot-password',
    component: ForgotPasswordPage
  },
  {
    path: 'reset-password',
    component: ResetPasswordPage
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'articles'
      },
      {
        path: 'articles',
        component: ArticleListPage
      },
      {
        path: 'articles/new',
        component: ArticleEditorPage,
        canDeactivate: [pendingChangesGuard]
      },
      {
        path: 'articles/:id/edit',
        component: ArticleEditorPage,
        canDeactivate: [pendingChangesGuard]
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
