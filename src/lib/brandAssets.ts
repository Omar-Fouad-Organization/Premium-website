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

export function faviconMime(value: string): string | undefined {
  try {
    const extension = new URL(value, 'https://public.invalid').pathname.split('.').pop()?.toLowerCase();
    return ({png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',ico:'image/x-icon'} as Record<string,string>)[extension || ''];
  } catch { return undefined; }
}
