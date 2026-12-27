import type { Locale } from '../i18n/translations';
export const github = 'https://github.com/ignitrondev/mcp-satusehat';
export const npm = 'https://www.npmjs.com/package/@ignitrondev/mcp-satusehat';
export const remote = 'https://satusehat-mcp.ignitrondev.space/mcp';

export const docPages = ['', 'architecture', 'business-flows', 'catalog'] as const;
export type DocPage = (typeof docPages)[number];
export const home = (locale: Locale) => (locale === 'id' ? '/id/' : '/');
export const docs = (locale: Locale, page: DocPage = '') => home(locale) + 'docs/' + (page ? page + '/' : '');
