import { describe, expect, it } from 'vitest';
import { generateSalt, hashPassword, sha256Hex, verifyPassword } from '../utils/crypto';

describe('crypto utilities', () => {
  it('matches known SHA-256 test vectors', () => {
    expect(sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('produces unique hex salts of requested byte length', () => {
    const a = generateSalt(12);
    const b = generateSalt(12);
    expect(a).toMatch(/^[0-9a-f]{24}$/);
    expect(b).toMatch(/^[0-9a-f]{24}$/);
    expect(a).not.toBe(b);
  });

  it('hashes and verifies salted passwords accurately', () => {
    const salt = generateSalt(12);
    const hash = hashPassword('Career@2026', salt);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(verifyPassword('Career@2026', salt, hash)).toBe(true);
    expect(verifyPassword('career@2026', salt, hash)).toBe(false);
    expect(verifyPassword('Career@2026', generateSalt(12), hash)).toBe(false);
    expect(verifyPassword('Career@2026', salt, 'short')).toBe(false);
  });
});
