import { RenderMode, ServerRoute } from '@angular/ssr';
import { environment } from '../environments/environment';

export const serverRoutes: ServerRoute[] = [
  {
    path: '',
    renderMode: RenderMode.Prerender
  },
  {
    path: ':slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      const response = await fetch(`${environment.apiBaseUrl}/articles`);
      if (!response.ok) {
        throw new Error(`Unable to load published article slugs: ${response.status}`);
      }

      const articles = (await response.json()) as Array<{ slug: string }>;
      return articles.map(({ slug }) => ({ slug }));
    }
  }
];
