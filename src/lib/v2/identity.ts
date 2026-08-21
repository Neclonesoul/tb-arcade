import type { PlayerIdentity } from './model';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const BLOCKED = ['ADMIN', 'OWNER', 'SUPPORT', 'TBARCADE', 'FUCK', 'SHIT'];

export type RandomBytes = (length: number) => Uint8Array;

function secureBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

function encode(bytes: Uint8Array, length: number): string {
  let value = '';
  for (let index = 0; index < length; index += 1) value += ALPHABET[bytes[index % bytes.length]! % ALPHABET.length];
  return value;
}

export function createIdentity(now: string = new Date().toISOString(), random: RandomBytes = secureBytes): PlayerIdentity {
  const internal = random(16);
  const publicBytes = random(6);
  const secret = random(32);
  const publicCode = encode(publicBytes, 6);
  return {
    internalId: `pl_${encode(internal, 26)}`,
    publicId: `${publicCode.slice(0, 3)}-${publicCode.slice(3)}`,
    credential: encode(secret, 48),
    alias: null,
    createdAt: now
  };
}

export interface AliasResult { valid: boolean; value: string; code?: 'FORMAT' | 'RESERVED' }

export function validateAlias(input: string): AliasResult {
  const value = input.trim().toUpperCase().replace(/\s+/g, ' ');
  if (!/^[A-Z0-9][A-Z0-9 _-]{1,10}[A-Z0-9]$/.test(value) || value.includes('@') || value.includes('HTTP')) {
    return { valid: false, value, code: 'FORMAT' };
  }
  const compact = value.replace(/[^A-Z0-9]/g, '');
  if (BLOCKED.some((word) => compact.includes(word))) return { valid: false, value, code: 'RESERVED' };
  return { valid: true, value };
}

const WORD_A = ['VOID', 'QUIET', 'NORTH', 'TINY', 'SOLAR', 'STATIC', 'AMBER', 'KZN'];
const WORD_B = ['FOX', 'ARC', 'ORBIT', 'SIGNAL', 'STACK', 'NOVA', 'LANE', 'PULSE'];

export function randomAlias(random: RandomBytes = secureBytes): string {
  const bytes = random(2);
  return `${WORD_A[bytes[0]! % WORD_A.length]}${WORD_B[bytes[1]! % WORD_B.length]}`.slice(0, 12);
}
