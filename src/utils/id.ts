export function randomHex(length = 4): string {
  const chars = 'ABCDEF0123456789';
  let out = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(length);
    crypto.getRandomValues(buf);
    for (let i = 0; i < length; i++) {
      out += chars[buf[i] % chars.length];
    }
    return out;
  }
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function generateJobId(existingIds: Set<string>, now = new Date()): string {
  const year = now.getFullYear();
  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = `CC-JOB-${year}-${randomHex(4)}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `CC-JOB-${year}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

export function generateApplicationId(existingIds: Set<string>, now = new Date()): string {
  const year = now.getFullYear();
  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = `CC-APP-${year}-${randomHex(4)}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `CC-APP-${year}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

export function generateEntityId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${randomHex(4)}`;
}
