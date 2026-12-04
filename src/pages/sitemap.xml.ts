import type { APIRoute } from 'astro';
import { sitio } from '../config/sitio';

// Páginas públicas que Google debe conocer. Si se añade una página, va aquí.
const paginas = ['/', '/coaching', '/privacidad'];

export const GET: APIRoute = ({ site }) => {
  const origen = sitio.dominio.includes('.')
    ? `https://${sitio.dominio.replace(/^https?:\/\//, '')}`
    : (site?.origin ?? 'https://www.unkilomas.com');
  const urls = paginas
    .map((ruta) => `  <url><loc>${new URL(ruta, origen).href}</loc></url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
