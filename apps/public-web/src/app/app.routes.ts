import { Routes } from '@angular/router';

import { PublicBlogPage } from './pages/public-blog.page';

export const routes: Routes = [
  {
    path: '',
    component: PublicBlogPage
  },
  {
    path: ':slug',
    component: PublicBlogPage
  },
  {
    path: ':locale/:slug',
    component: PublicBlogPage
  }
];
