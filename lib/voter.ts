import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";

export const VOTER_COOKIE = "qa_voter";

const COOKIE_MAX_AGE = 60 * 60 * 8;
const TOKEN_PATTERN = /^[a-f0-9]{32}$/;

/** Reads the anonymous voter token. Safe to call while rendering. */
export async function readVoterToken(): Promise<string | null> {
  const token = (await cookies()).get(VOTER_COOKIE)?.value;
  return token && TOKEN_PATTERN.test(token) ? token : null;
}

/**
 * Returns the anonymous voter token, minting one on first use. Only call this
 * from a Server Action or Route Handler: cookies cannot be set while rendering.
 */
export async function ensureVoterToken(): Promise<string> {
  const existing = await readVoterToken();
  if (existing) return existing;

  const token = randomBytes(16).toString("hex");

  (await cookies()).set(VOTER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });

  return token;
}
