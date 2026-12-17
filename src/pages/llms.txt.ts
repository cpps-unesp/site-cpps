// Índice do site para assistentes de IA (formato https://llmstxt.org): o que é
// o site, as seções do menu principal e as notícias publicadas. Só repete
// títulos e endereços que já estão nas páginas. Ver docs/agentes-no-site.md.
export const prerender = false;

import type { APIRoute } from 'astro';
import { getMenuPrincipal, type ItemMenu } from '../utils/aparencia';
import { getNoticiasDaHome, getNoticiaUrl } from '../utils/noticias';
import { getTranslations } from '../utils/i18n';

const BASE = 'https://cpps.franca.unesp.br';
const limpo = (s: string) => s.replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();
const absoluto = (url: string) =>
  (/^https?:\/\//.test(url) ? url : new URL(url, BASE).toString())
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
const comBarraFinal = (caminho: string) => (caminho.endsWith('/') ? caminho : `${caminho}/`);

function linhasMenu(itens: ItemMenu[], nivel = 0): string[] {
  // Itens que só abrem um submenu (url "#" ou vazia) entram sem link.
  return itens.flatMap((item) => [
    `${'  '.repeat(nivel)}- ${/^#?$/.test(item.url) ? limpo(item.label) : `[${limpo(item.label)}](${absoluto(item.url)})`}`,
    ...linhasMenu(item.children, nivel + 1),
  ]);
}

export const GET: APIRoute = async ({ cookies, locals }) => {
  // No modo de edição o EmDash devolve também títulos de rascunhos: nada de cache compartilhado.
  const logado = Boolean(locals.user) || cookies.get('emdash-edit-mode')?.value === 'true';
  const t = getTranslations('pt');
  const [menu, noticias] = await Promise.all([
    getMenuPrincipal('pt', false),
    getNoticiasDaHome('pt'),
  ]);
  const emPt = noticias.filter((n) => n.lang === 'pt');

  const partes = [
    '# CPPS, Centro de Pesquisa Política e Social (Unesp Franca)',
    '',
    `> ${t.descricao}.`,
    '',
    'Site em português (/pt/), inglês (/en/) e espanhol (/es/); os caminhos são traduzidos em cada idioma (o seletor de idioma de cada página leva à versão correspondente).',
    `- Busca no conteúdo publicado no EmDash (JSON): ${BASE}/_emdash/api/search?q=TERMO&locale=pt`,
    `- Mapa completo do site: ${BASE}/sitemap.xml`,
    '',
    '## Seções',
    ...linhasMenu(menu),
    '',
    '## Notícias',
    ...emPt.map(
      (n) =>
        `- [${limpo(n.title)}](${absoluto(comBarraFinal(getNoticiaUrl(n.slug, 'pt')))})${Number.isNaN(n.date.getTime()) ? '' : `: ${n.date.toISOString().slice(0, 10)}`}`
    ),
    '',
  ];

  return new Response(partes.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': logado ? 'private, no-store' : 'public, max-age=3600',
    },
  });
};
