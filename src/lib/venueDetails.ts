type Setting = (key: string, fallback?: string) => string;

function profile(value: string): string {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname === '/') return '';
    return url.href;
  } catch {
    return '';
  }
}

export function contactDetails(get: Setting) {
  const email = get('contact_email').trim();
  const phone = get('contact_phone').trim();
  const digits = phone.replace(/[^\d]/g, '');
  return {
    contact_email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !/^info@greenlifeexpo\.com$/i.test(email) ? email : '',
    contact_phone: /^[+()\d .-]+$/.test(phone) && digits.length >= 7 && digits.length <= 15 && digits !== '201234567890' ? phone : '',
    contact_address: get('contact_address').trim(),
    social_facebook: profile(get('social_facebook', get('facebook_url'))),
    social_instagram: profile(get('social_instagram', get('instagram_url'))),
    social_linkedin: profile(get('social_linkedin', get('linkedin_url'))),
  };
}

export function venueMap(get: Setting): string | null {
  const embed = get('map_embed_url').trim();
  if (embed) {
    try {
      const url = new URL(embed);
      if (url.protocol === 'https:' && ['www.google.com','maps.google.com','www.google.com.eg'].includes(url.hostname)
        && !url.port && !url.username && !url.password && /^\/maps(?:\/embed(?:\/|$)|\/?$)/.test(url.pathname)
        && !embed.includes('3453.123456789')) return url.href;
    } catch { /* Use coordinates only if the organizer supplied both. */ }
  }
  const latitude = get('map_latitude').trim(), longitude = get('map_longitude').trim();
  if (![latitude, longitude].every(n => /^-?\d+(?:\.\d+)?$/.test(n)) || Math.abs(Number(latitude)) > 90 || Math.abs(Number(longitude)) > 180) return null;
  const zoom = Number(get('map_zoom'));
  const query = new URLSearchParams({ q: latitude + ',' + longitude, z: String(Number.isInteger(zoom) && zoom > 0 && zoom <= 21 ? zoom : 15), output: 'embed' });
  return 'https://www.google.com/maps?' + query;
}

export interface IntakeControl { open?: boolean; dates?: string[]; policy_version?: string; privacy_notice_en?: string; privacy_notice_ar?: string }

export function intakeOpen(control?: IntakeControl): boolean {
  return control?.open === true && !!control.policy_version?.trim() && control.policy_version !== 'phase12-synthetic-v1'
    && !!control.privacy_notice_en?.trim() && !!control.privacy_notice_ar?.trim();
}

export function visitorOpen(control?: IntakeControl, datesRequired = false): boolean {
  return intakeOpen(control) && (!datesRequired || (Array.isArray(control?.dates) && control.dates.length > 0));
}
