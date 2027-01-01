import { Routes } from '@angular/router';

import { PublicBlogPage } from './pages/public-blog.page';

export const routes: Routes = [
  {
    path: '',
    component: PublicBlogPage
  },
  {
    path: ':locale/:slug',
    component: PublicBlogPage
  },
  {
    // Legacy URL compatibility. New links always include the locale segment.
    path: ':slug',
    component: PublicBlogPage
  }
];
