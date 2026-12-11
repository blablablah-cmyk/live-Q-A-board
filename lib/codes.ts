import { randomInt } from "node:crypto";

/**
 * Readable code alphabet: no 0/O, 1/I/L, or U. New rooms use these codes;
 * older rooms with hex codes keep working because lookup is exact.
 */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export const CODE_LENGTH = 6;

export function generateCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

/**
 * Uppercases and strips separators so `"abc-123"` becomes `"ABC123"`.
 * Returns null when the result cannot be a room code.
 */
export function normalizeCode(input: string): string | null {
  const normalized = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return normalized.length === CODE_LENGTH ? normalized : null;
}
