import type { APIRoute } from 'astro';
import { SITE } from '@/config'; import { games } from '@/games/registry';
export const GET: APIRoute = () => {
  const paths = ['/', '/about/', '/offline/', '/challenge/', '/weekly/', '/player/', '/achievements/', '/downloads/', '/whats-new/', ...games.map((game) => `/games/${game.id}/`)];
  const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>${SITE.url}${path}</loc></url>`).join('')}</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
