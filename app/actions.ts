"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  getRoomByCode,
  incrementUpvotes,
  insertQuestion,
  insertRoom,
} from "@/lib/data";

const MAX_TITLE = 80;
const MAX_BODY = 280;

function readText(formData: FormData, field: string, max: number): string {
  return String(formData.get(field) ?? "")
    .trim()
    .slice(0, max);
}

export async function createRoom(formData: FormData) {
  const title = readText(formData, "title", MAX_TITLE);
  if (!title) return;

  const code = await insertRoom(title);

  revalidatePath("/");
  redirect(`/rooms/${code}`);
}

export async function submitQuestion(formData: FormData) {
  const code = readText(formData, "code", 12).toUpperCase();
  const body = readText(formData, "body", MAX_BODY);
  if (!code || !body) return;

  const room = await getRoomByCode(code);
  if (!room) return;

  await insertQuestion(room.id, body);

  revalidatePath(`/rooms/${code}`);
}

export async function upvoteQuestion(formData: FormData) {
  const code = readText(formData, "code", 12).toUpperCase();
  const questionId = Number(formData.get("questionId"));
  if (!code || !Number.isInteger(questionId)) return;

  const room = await getRoomByCode(code);
  if (!room) return;

  await incrementUpvotes(questionId, room.id);

  revalidatePath(`/rooms/${code}`);
}
