import { RenderMode, ServerRoute } from '@angular/ssr';
import { environment } from '../environments/environment';

export const serverRoutes: ServerRoute[] = [
  {
    path: '',
    renderMode: RenderMode.Prerender
  },
  {
    path: ':locale/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      const locales = ['zh-Hant', 'en'];
      const responses = await Promise.all(locales.map(async (locale) => {
        const response = await fetch(`${environment.apiBaseUrl}/articles?locale=${locale}`);
        if (!response.ok) throw new Error(`Unable to load ${locale} article slugs: ${response.status}`);
        const articles = (await response.json()) as Array<{ slug: string }>;
        return articles.map(({ slug }) => ({ locale, slug }));
      }));
      return responses.flat();
    }
  },
  {
    // Keep prerendering old one-segment links while new URLs use /:locale/:slug.
    path: ':slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      const response = await fetch(`${environment.apiBaseUrl}/articles`);
      if (!response.ok) throw new Error(`Unable to load published article slugs: ${response.status}`);
      const articles = (await response.json()) as Array<{ slug: string }>;
      return articles.map(({ slug }) => ({ slug }));
    }
  }
];
