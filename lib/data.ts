import { generateCode } from "./codes";
import { getSupabase } from "./supabase";

export type Room = { id: number; code: string; title: string };
export type Question = { id: number; body: string; upvotes: number };

/**
 * These functions are uncached on purpose: the board should always read
 * fresh data. Rendering components call connection() before invoking them.
 */

export async function getRoomByCode(code: string): Promise<Room | null> {
  const { data, error } = await getSupabase()
    .from("rooms")
    .select("id, code, title")
    .eq("code", code)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function listQuestions(roomId: number): Promise<Question[]> {
  const { data, error } = await getSupabase()
    .from("questions")
    .select("id, body, upvotes")
    .eq("room_id", roomId)
    .order("upvotes", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

/** Returns the generated room code. Retries on a unique-code collision. */
export async function insertRoom(title: string): Promise<string> {
  const supabase = getSupabase();

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const { error } = await supabase.from("rooms").insert({ code, title });

    if (!error) return code;
    if (error.code !== "23505") throw new Error(error.message);
  }

  throw new Error("Could not allocate a unique room code. Please try again.");
}

export async function insertQuestion(roomId: number, body: string): Promise<void> {
  const { error } = await getSupabase()
    .from("questions")
    .insert({ room_id: roomId, body });

  if (error) throw new Error(error.message);
}

/** Question ids this browser session has already upvoted in the room. */
export async function listVotedQuestionIds(
  roomId: number,
  voterToken: string | null,
): Promise<Set<number>> {
  if (!voterToken) return new Set();

  const { data, error } = await getSupabase()
    .from("votes")
    .select("question_id")
    .eq("room_id", roomId)
    .eq("voter_token", voterToken);

  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((row) => row.question_id));
}

/** Adds a vote once per voter. Returns the new count (null for a wrong room). */
export async function addVote(
  questionId: number,
  roomId: number,
  voterToken: string,
): Promise<number | null> {
  const { data, error } = await getSupabase().rpc("add_vote", {
    qid: questionId,
    rid: roomId,
    voter: voterToken,
  });

  if (error) throw new Error(error.message);
  return typeof data === "number" ? data : null;
}

/** Removes this voter's vote if present. Returns the new count. */
export async function removeVote(
  questionId: number,
  roomId: number,
  voterToken: string,
): Promise<number | null> {
  const { data, error } = await getSupabase().rpc("remove_vote", {
    qid: questionId,
    rid: roomId,
    voter: voterToken,
  });

  if (error) throw new Error(error.message);
  return typeof data === "number" ? data : null;
}
