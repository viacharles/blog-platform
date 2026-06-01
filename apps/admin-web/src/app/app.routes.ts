import { Routes } from '@angular/router';

import { authGuard } from './core/auth.guard';
import { LoginPage } from './pages/login/login.page';
import { ArticleListPage } from './pages/articles/article-list.page';
import { ArticleEditorPage } from './pages/editor/article-editor.page';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPage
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
        component: ArticleEditorPage
      },
      {
        path: 'articles/:id/edit',
        component: ArticleEditorPage
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
