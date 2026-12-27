import type { APIRoute } from 'astro';
import { docs, docPages } from '../components/links';

export const GET: APIRoute = ({ site }) => {
  const origin = (site?.toString() ?? 'https://satusehat-mcp.ignitrondev.space/').replace(/\/$/, '');
  const now = new Date().toISOString();

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${origin}/" />
    <xhtml:link rel="alternate" hreflang="id" href="${origin}/id/" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}/" />
  </url>
  <url>
    <loc>${origin}/id/</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${origin}/" />
    <xhtml:link rel="alternate" hreflang="id" href="${origin}/id/" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}/" />
  </url>
${docPages.flatMap(page => (['en','id'] as const).map(locale => `  <url>
    <loc>${origin}${docs(locale,page)}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${origin}${docs('en',page)}" />
    <xhtml:link rel="alternate" hreflang="id" href="${origin}${docs('id',page)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}${docs('en',page)}" />
  </url>`)).join('\n')}
  <url>
    <loc>${origin}/llms.txt</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${origin}/llms-full.txt</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>
</urlset>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
