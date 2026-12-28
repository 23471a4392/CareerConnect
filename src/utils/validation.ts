export interface ValidationErrors {
  [field: string]: string;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidOptionalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface ScannableUrlResult {
  scannable: boolean;
  isLan: boolean;
  reason?: string;
  normalizedUrl?: string;
}

/**
 * Checks whether an application URL can actually open when scanned by a mobile camera QR reader.
 * Excludes empty values, malformed URLs, loopback addresses (localhost / 127.0.0.1),
 * and placeholder domains (.example, example.com, etc.).
 */
export function getScannableApplyUrlStatus(rawUrl: string): ScannableUrlResult {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return {
      scannable: false,
      isLan: false,
      reason: 'No public apply link provided. Add a real https:// link to enable the QR code.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      scannable: false,
      isLan: false,
      reason: 'Invalid URL format. Link must start with http:// or https://.',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      scannable: false,
      isLan: false,
      reason: 'Only http:// and https:// links can be used in the poster QR code.',
    };
  }

  const host = parsed.hostname.toLowerCase();

  // Loopback / local-only addresses fail when scanned on a phone
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)
  ) {
    return {
      scannable: false,
      isLan: false,
      reason: 'Localhost / 127.0.0.1 links do not open on phones. Enter a live https:// apply link (or a Wi-Fi IP link like http://192.168.x.x:5173/jobs/...) to show a QR code.',
    };
  }

  // RFC 2606 / placeholder domains do not resolve to a real page
  if (
    host.endsWith('.example') ||
    host.endsWith('.test') ||
    host.endsWith('.invalid') ||
    host === 'example.com' ||
    host.endsWith('.example.com') ||
    host === 'example.org' ||
    host.endsWith('.example.org') ||
    host === 'example.net' ||
    host.endsWith('.example.net')
  ) {
    return {
      scannable: false,
      isLan: false,
      reason: 'Placeholder demo domains (.example / example.com) do not open a real page.',
    };
  }

  const isLan =
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host);

  return {
    scannable: true,
    isLan,
    normalizedUrl: parsed.toString(),
  };
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include both letters and numbers.';
  }
  return null;
}

export function hasErrors(errors: ValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}
