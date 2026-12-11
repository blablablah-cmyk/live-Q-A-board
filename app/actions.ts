"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { normalizeCode } from "@/lib/codes";
import {
  addVote,
  getRoomByCode,
  insertQuestion,
  insertRoom,
  removeVote,
} from "@/lib/data";
import { ensureVoterToken } from "@/lib/voter";

const MAX_TITLE = 80;
const MAX_BODY = 280;

export type FormState = {
  error?: string;
  /** Echoed back so the form is not empty after a failed submission. */
  title?: string;
  code?: string;
};

/** Result shape for actions that surface failures inline. */
export type ActionResult = {
  error?: string;
};

function readText(formData: FormData, field: string, max: number): string {
  return String(formData.get(field) ?? "")
    .trim()
    .slice(0, max);
}

export async function joinRoom(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const rawCode = String(formData.get("code") ?? "");
  const code = normalizeCode(rawCode);
  if (!code) {
    return { error: "Room codes are 6 letters or numbers.", code: rawCode };
  }

  const room = await getRoomByCode(code);
  if (!room) return { error: `No room with code ${code}.`, code };

  redirect(`/rooms/${code}`);
}

export async function createRoom(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const title = readText(formData, "title", MAX_TITLE);
  if (!title) return { error: "Add a room title." };

  const code = await insertRoom(title);

  redirect(`/rooms/${code}`);
}

export async function submitQuestion(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const code = normalizeCode(String(formData.get("code") ?? ""));
  const body = readText(formData, "body", MAX_BODY);
  if (!code) return { error: "This room code is not valid. Reload the page." };
  if (!body) return { error: "Write a question before posting." };

  try {
    const room = await getRoomByCode(code);
    if (!room) return { error: "This room no longer exists." };

    await insertQuestion(room.id, body);
  } catch (error) {
    console.error("submitQuestion failed", error);
    return { error: "Could not post your question. Please try again." };
  }

  // Revalidate only after a successful insert: a retry must not duplicate it.
  revalidatePath(`/rooms/${code}`);
  return {};
}

/**
 * Adds or removes this browser's vote, depending on the rendered button state.
 * Both database functions are idempotent, so a stale tab or a double click
 * cannot push the count in the wrong direction.
 */
export async function upvoteQuestion(formData: FormData): Promise<ActionResult> {
  const code = normalizeCode(String(formData.get("code") ?? ""));
  const questionId = Number(formData.get("questionId"));
  const intent = formData.get("intent");
  if (!code || !Number.isInteger(questionId)) {
    return { error: "Could not update your vote. Reload the page and try again." };
  }

  try {
    const room = await getRoomByCode(code);
    if (!room) return { error: "This room no longer exists." };

    const voterToken = await ensureVoterToken();

    if (intent === "remove") {
      await removeVote(questionId, room.id, voterToken);
    } else {
      await addVote(questionId, room.id, voterToken);
    }
  } catch (error) {
    console.error("upvoteQuestion failed", error);
    return { error: "Could not save your vote. Please try again." };
  }

  revalidatePath(`/rooms/${code}`);
  return {};
}
