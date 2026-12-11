import { randomInt, timingSafeEqual } from "node:crypto";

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

/** Constant-time comparison for the host passcode. */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * Host passcodes are matched case-insensitively with surrounding whitespace
 * ignored, so `6eb76e86`, `6EB76E86`, and ` 6EB76E86 ` all work.
 */
export function hostCodesMatch(input: string, expected: string): boolean {
  return timingSafeEqualStrings(
    input.trim().toLowerCase(),
    expected.trim().toLowerCase(),
  );
}
