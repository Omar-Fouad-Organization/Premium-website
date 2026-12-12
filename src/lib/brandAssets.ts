export const bundledBrandLogo = '/images/green_life_expo_logo_variations_20251225134629_1.webp';

export function publicBrandImage(value: string, fallback = bundledBrandLogo): string {
  if (!value || /[\x00-\x20\x7f\\]/.test(value) || value.startsWith('//')) return fallback;
  if (value.startsWith('/')) return value;
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? value : fallback; }
  catch { return fallback; }
}

export function isBundledLogoSheet(value: string): boolean {
  try { return new URL(value, 'https://public.invalid').pathname === bundledBrandLogo; }
  catch { return false; }
}

export function configuredBrandImage(value: string): string {
  const source = publicBrandImage(value, '');
  if (!source || isBundledLogoSheet(source)) return '';
  const path = new URL(source, 'https://public.invalid').pathname;
  return /^\/(?:favicon\.ico|images\/green-life-logo-sheet-\d+\.webp)$/i.test(path) ? '' : source;
}

export function faviconMime(value: string): string | undefined {
  try {
    const extension = new URL(value, 'https://public.invalid').pathname.split('.').pop()?.toLowerCase();
    return ({png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',ico:'image/x-icon'} as Record<string,string>)[extension || ''];
  } catch { return undefined; }
}

// Only locally uploaded public logos use the bounded, read-only rendition endpoint.
export function publicLogoSources(value: string, origin = typeof window === 'undefined' ? '' : window.location.origin): string | undefined {
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      if (!origin || url.origin !== origin || url.search || url.hash) return undefined;
      value = url.pathname;
    } catch { return undefined; }
  }
  if (!/^\/storage\/premium_logos\/[A-Za-z0-9][A-Za-z0-9._-]{0,150}\.(png|jpe?g|webp)$/i.test(value) || value.includes('..')) return undefined;
  const name = value.slice('/storage/premium_logos/'.length);
  return [480,768,1200,1600].map(width => '/api/public-logos/'+name+'/'+width+'.webp '+width+'w').join(', ');
}
