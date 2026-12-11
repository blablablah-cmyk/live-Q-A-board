import assert from "node:assert/strict";
import test from "node:test";
import {
  CODE_LENGTH,
  generateCode,
  hostCodesMatch,
  normalizeCode,
  timingSafeEqualStrings,
} from "../lib/codes.ts";

test("normalizeCode accepts what people type", () => {
  assert.equal(normalizeCode("abc123"), "ABC123");
  assert.equal(normalizeCode("  abc-123  "), "ABC123");
  assert.equal(normalizeCode("a1-b2-c3"), "A1B2C3");
  assert.equal(normalizeCode("ABC 123"), "ABC123");
});

test("normalizeCode keeps legacy hex codes usable", () => {
  assert.equal(normalizeCode("0f1e2d"), "0F1E2D");
  assert.equal(normalizeCode("deadbe"), "DEADBE");
});

test("normalizeCode rejects anything that is not six characters", () => {
  assert.equal(normalizeCode(""), null);
  assert.equal(normalizeCode("   "), null);
  assert.equal(normalizeCode("abc12"), null);
  assert.equal(normalizeCode("abc1234"), null);
  assert.equal(normalizeCode("---"), null);
});

test("generateCode only uses the safe alphabet", () => {
  for (let i = 0; i < 1000; i++) {
    const code = generateCode();
    assert.equal(code.length, CODE_LENGTH);
    assert.match(code, /^[23456789ABCDEFGHJKMNPQRSTVWXYZ]{6}$/);
  }
});

test("generateCode avoids look-alike characters", () => {
  for (let i = 0; i < 500; i++) {
    assert.doesNotMatch(generateCode(), /[01ILOU]/);
  }
});

test("generateCode rarely collides", () => {
  const seen = new Set();
  for (let i = 0; i < 2000; i++) seen.add(generateCode());
  assert.ok(seen.size > 1950, `expected mostly unique codes, got ${seen.size}`);
});

test("timingSafeEqualStrings compares exactly", () => {
  assert.equal(timingSafeEqualStrings("teach-42", "teach-42"), true);
  assert.equal(timingSafeEqualStrings("teach-42", "teach-43"), false);
  assert.equal(timingSafeEqualStrings("teach-42", "teach-42 "), false);
  assert.equal(timingSafeEqualStrings("", ""), true);
  assert.equal(timingSafeEqualStrings("a", "ab"), false);
});

test("hostCodesMatch ignores case and surrounding whitespace", () => {
  assert.equal(hostCodesMatch("6EB76E86", "6EB76E86"), true);
  assert.equal(hostCodesMatch("6eb76e86", "6EB76E86"), true);
  assert.equal(hostCodesMatch("  6Eb76E86  ", "6EB76E86"), true);
  assert.equal(hostCodesMatch("6eb76e87", "6EB76E86"), false);
  assert.equal(hostCodesMatch("", "6EB76E86"), false);
  assert.equal(hostCodesMatch("6EB76E8", "6EB76E86"), false);
});
