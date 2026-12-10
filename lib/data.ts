import { randomBytes } from "node:crypto";
import { getSupabase } from "./supabase";

export type Room = { id: number; code: string; title: string };
export type Question = { id: number; body: string; upvotes: number };
export type RoomSummary = { code: string; title: string };

/**
 * These functions are uncached on purpose: the board should always read
 * fresh data. Rendering components call connection() before invoking them.
 */

export async function listRecentRooms(): Promise<RoomSummary[]> {
  const { data, error } = await getSupabase()
    .from("rooms")
    .select("code, title")
    .order("created_at", { ascending: false })
    .limit(8);

  if (error) throw new Error(error.message);
  return data ?? [];
}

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
    const code = randomBytes(3).toString("hex").toUpperCase();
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

export async function incrementUpvotes(
  questionId: number,
  roomId: number,
): Promise<void> {
  const { error } = await getSupabase().rpc("increment_upvotes", {
    qid: questionId,
    rid: roomId,
  });

  if (error) throw new Error(error.message);
}
