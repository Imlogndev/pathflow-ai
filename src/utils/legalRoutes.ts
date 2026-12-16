export type LegalPageSlug = 'privacy' | 'terms' | 'delete-account';

export function getLegalSlugFromPath(pathname: string): LegalPageSlug | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/privacy') return 'privacy';
  if (clean === '/terms') return 'terms';
  if (clean === '/delete-account') return 'delete-account';
  return null;
}
