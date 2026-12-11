"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hostCodesMatch, normalizeCode } from "@/lib/codes";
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

  const hostCode = String(formData.get("hostCode") ?? "").trim();
  const expected = process.env.HOST_CODE;

  if (expected) {
    if (!hostCodesMatch(hostCode, expected)) {
      return {
        error: "That teacher passcode is not correct. It is not the room code.",
        title,
      };
    }
  } else if (process.env.NODE_ENV === "production") {
    return {
      error: "Room creation is disabled until HOST_CODE is set on the server.",
      title,
    };
  }

  const code = await insertRoom(title);

  redirect(`/rooms/${code}`);
}

export async function submitQuestion(formData: FormData) {
  const code = normalizeCode(String(formData.get("code") ?? ""));
  const body = readText(formData, "body", MAX_BODY);
  if (!code || !body) return;

  const room = await getRoomByCode(code);
  if (!room) return;

  await insertQuestion(room.id, body);

  revalidatePath(`/rooms/${code}`);
}

/**
 * Adds or removes this browser's vote, depending on the rendered button state.
 * Both database functions are idempotent, so a stale tab or a double click
 * cannot push the count in the wrong direction.
 */
export async function upvoteQuestion(formData: FormData) {
  const code = normalizeCode(String(formData.get("code") ?? ""));
  const questionId = Number(formData.get("questionId"));
  const intent = formData.get("intent");
  if (!code || !Number.isInteger(questionId)) return;

  const room = await getRoomByCode(code);
  if (!room) return;

  const voterToken = await ensureVoterToken();

  if (intent === "remove") {
    await removeVote(questionId, room.id, voterToken);
  } else {
    await addVote(questionId, room.id, voterToken);
  }

  revalidatePath(`/rooms/${code}`);
}
