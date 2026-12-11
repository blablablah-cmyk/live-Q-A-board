/**
 * End-to-end regression suite for the live board.
 *
 *   npm run build && npm start -- -p 3100
 *   npm run test:e2e
 *
 * Runs against E2E_BASE_URL (default http://127.0.0.1:3100) and a real
 * Supabase project. Rooms created by the run are deleted afterwards.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = (process.env.E2E_BASE_URL ?? "http://127.0.0.1:3100").replace(
  /\/$/,
  "",
);
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY;

const runId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const ROOM_TITLE = `TEST room ${runId}`;
const LEGACY_TITLE = `TEST legacy ${runId}`;
const Q1 = `First question ${runId}`;
const Q2 = `Second question ${runId}`;
const createdRooms = [];

const log = (message) => console.log(`• ${message}`);

function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;

  const root = path.join(os.homedir(), ".cache", "ms-playwright");
  if (fs.existsSync(root)) {
    const dirs = fs
      .readdirSync(root)
      .filter((dir) => dir.startsWith("chromium-") && !dir.includes("headless"))
      .sort()
      .reverse();

    for (const dir of dirs) {
      for (const relative of ["chrome-linux64/chrome", "chrome-linux/chrome"]) {
        const candidate = path.join(root, dir, relative);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }

  throw new Error(
    "No Chromium found. Run `npx playwright install chromium` or set CHROMIUM_PATH.",
  );
}

async function supabase(pathAndQuery, init = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, {
    ...init,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Supabase ${pathAndQuery} → ${response.status} ${text}`);
  }
  return text ? JSON.parse(text) : null;
}

async function deleteRoom(code) {
  await supabase(`rooms?code=eq.${code}`, {
    method: "DELETE",
    headers: { Prefer: "return=minimal" },
  });
}

async function seedLegacyRoom() {
  const candidates = ["A1B2C3", "B0C1D2"];
  for (const code of candidates) {
    const existing = await supabase(`rooms?code=eq.${code}&select=code`);
    if (existing.length > 0) continue;

    await supabase("rooms", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ code, title: LEGACY_TITLE }),
    });
    return code;
  }

  throw new Error("Could not seed the legacy hex room");
}

function voteButton(page, body) {
  return page
    .locator("li", { hasText: body })
    .locator("button[aria-pressed]")
    .first();
}

async function waitForVote(page, body, pressed, count, timeout = 20000) {
  await page.waitForFunction(
    ({ body, pressed, count }) => {
      const item = Array.from(document.querySelectorAll("li")).find((element) =>
        element.textContent?.includes(body),
      );
      const button = item?.querySelector("button[aria-pressed]");
      if (!button) return false;
      const value = Number((button.textContent ?? "").replace(/[^0-9]/g, ""));
      return (
        button.getAttribute("aria-pressed") === String(pressed) &&
        value === count
      );
    },
    { body, pressed, count },
    { timeout },
  );
}

async function waitForQuestion(page, body, pending, timeout = 20000) {
  await page.waitForFunction(
    ({ body, pending }) => {
      const item = Array.from(document.querySelectorAll("li")).find((element) =>
        element.textContent?.includes(body),
      );
      if (!item) return false;
      const isPending = (item.textContent ?? "").includes("Sending");
      return isPending === pending;
    },
    { body, pending },
    { timeout },
  );
}

function composer(page) {
  return page
    .locator("form")
    .filter({ has: page.locator("textarea[name=body]") });
}

function composerButton(page) {
  return composer(page).locator("button[type=submit]");
}

async function seedRoom(title) {
  const alphabet = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = Array.from(
      { length: 6 },
      () => alphabet[Math.floor(Math.random() * alphabet.length)],
    ).join("");

    const existing = await supabase(`rooms?code=eq.${code}&select=code`);
    if (existing.length > 0) continue;

    await supabase("rooms", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ code, title }),
    });
    return code;
  }

  throw new Error("Could not seed a room");
}


async function main() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error(
      "Set SUPABASE_URL and SUPABASE_SECRET_KEY (run with --env-file=.env.local).",
    );
  }

  const browser = await chromium.launch({
    executablePath: findChromium(),
    args: ["--no-sandbox"],
  });

  try {
    const host = await browser.newContext();
    const page = await host.newPage();
    page.on("pageerror", (error) => console.log("PAGEERROR", error.message));

    // ---- home page: join is primary, create is tucked away ----
    await page.goto(BASE, { waitUntil: "networkidle" });
    assert.equal(await page.title(), "Classroom Q&A");
    assert.equal(await page.getByText("Recent rooms").count(), 0);
    assert.ok(await page.getByRole("button", { name: "Join room" }).isVisible());
    assert.equal(
      await page.getByRole("button", { name: "Create room" }).isVisible(),
      false,
      "create form should be collapsed",
    );
    log("home shows join, hides create and the old room list");

    // ---- join with an unknown code ----
    await page.fill("#room-code", "ZZZ999");
    await page.getByRole("button", { name: "Join room" }).click();
    const joinError = page
      .getByRole("alert")
      .filter({ hasText: "No room with code ZZZ999" });
    await joinError.waitFor();
    log("unknown code shows an inline error");

    // ---- create: anyone can open a room, no passcode ----
    await page.getByText("Create a room", { exact: true }).click();
    await page.fill("#room-title", ROOM_TITLE);
    await Promise.all([
      page.waitForURL(/\/rooms\/[A-Z0-9]{6}$/),
      page.getByRole("button", { name: "Create room" }).click(),
    ]);

    const code = page.url().split("/").pop();
    createdRooms.push(code);
    assert.match(code, /^[23456789ABCDEFGHJKMNPQRSTVWXYZ]{6}$/);
    await page.getByRole("heading", { name: ROOM_TITLE }).waitFor();
    const roomUrl = `${BASE}/rooms/${code}`;
    log(`room ${code} created without a passcode`);

    // ---- questions ----
    await page.fill("textarea[name=body]", Q1);
    await page.getByRole("button", { name: "Post question" }).click();
    await page.locator("li", { hasText: Q1 }).waitFor();
    await page.fill("textarea[name=body]", Q2);
    await page.getByRole("button", { name: "Post question" }).click();
    await page.locator("li", { hasText: Q2 }).waitFor();
    log("questions appear immediately after posting");

    // ---- posting shows pending feedback and an optimistic row ----
    const slowAction = async (route) => {
      if (route.request().method() === "POST") {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
      await route.continue();
    };
    await page.route(roomUrl, slowAction);

    const Q3 = `Third question ${runId}`;
    await page.fill("textarea[name=body]", Q3);
    await composerButton(page).click();

    const posting = page.getByRole("button", { name: "Posting…" });
    await posting.waitFor({ timeout: 5000 });
    assert.equal(await posting.isDisabled(), true);
    assert.equal(await composer(page).getAttribute("aria-busy"), "true");
    assert.equal(
      await page.getByRole("status").innerText(),
      "Posting your question…",
    );

    const optimisticRow = page.locator("li", { hasText: Q3 });
    await optimisticRow.waitFor({ timeout: 5000 });
    assert.match(await optimisticRow.innerText(), /Sending/);
    assert.equal(await optimisticRow.getAttribute("aria-busy"), "true");
    assert.equal(
      await optimisticRow.locator("button[aria-pressed]").count(),
      0,
      "a pending question has no vote button",
    );
    log("posting shows Posting…, aria-busy, and an optimistic Sending row");

    await composerButton(page).filter({ hasText: "Post question" }).waitFor({
      timeout: 15000,
    });
    await waitForQuestion(page, Q3, false);
    assert.equal(await page.inputValue("textarea[name=body]"), "");
    assert.equal(
      await page.getByRole("status").innerText(),
      "Question posted.",
    );
    assert.equal(await page.locator("li", { hasText: Q3 }).count(), 1);
    log("the optimistic row becomes a real question and the composer clears");

    // ---- voting flips optimistically too ----
    await voteButton(page, Q3).click();
    await page.waitForFunction((body) => {
      const item = Array.from(document.querySelectorAll("li")).find((element) =>
        element.textContent?.includes(body),
      );
      const button = item?.querySelector("button[aria-pressed]");
      return (
        button?.getAttribute("aria-pressed") === "true" &&
        (button.textContent ?? "").includes("1")
      );
    }, Q3);

    // A second click while the first vote is in flight must not undo it.
    await voteButton(page, Q3).click({ force: true }).catch(() => {});
    await waitForVote(page, Q3, true, 1);
    log("a vote flips instantly and a double click cannot undo it");

    // ---- a double click cannot queue a second post ----
    const Q4 = `Fourth question ${runId}`;
    await page.fill("textarea[name=body]", Q4);
    await composerButton(page).click();
    await page.waitForTimeout(300);
    assert.equal(await composerButton(page).isDisabled(), true);
    await composerButton(page).click({ force: true }).catch(() => {});
    await composerButton(page).filter({ hasText: "Post question" }).waitFor({
      timeout: 15000,
    });
    await waitForQuestion(page, Q4, false);
    assert.equal(
      await page.locator("li", { hasText: Q4 }).count(),
      1,
      "one click produces exactly one question",
    );
    log("the disabled composer blocks duplicate posts");

    await page.unroute(roomUrl, slowAction);

    // ---- a poll during a slow post leaves the optimistic row in place ----
    const slowPoll = async (route) => {
      if (route.request().method() === "POST") {
        await new Promise((resolve) => setTimeout(resolve, 6500));
      }
      await route.continue();
    };
    await page.route(roomUrl, slowPoll);

    const Q5 = `Slow question ${runId}`;
    await page.fill("textarea[name=body]", Q5);
    await composerButton(page).click();
    await waitForQuestion(page, Q5, true);

    // LiveRefresh fires every 5s; the optimistic row must survive it.
    await page.waitForTimeout(5500);
    await waitForQuestion(page, Q5, true, 2000);
    assert.equal(await page.locator("li", { hasText: Q5 }).count(), 1);

    await waitForQuestion(page, Q5, false, 20000);
    assert.equal(await page.locator("li", { hasText: Q5 }).count(), 1);
    log("an optimistic question survives a polling refresh");

    await page.unroute(roomUrl, slowPoll);

    // ---- vote add / remove / add ----
    await waitForVote(page, Q1, false, 0);
    await voteButton(page, Q1).click();
    await waitForVote(page, Q1, true, 1);
    await voteButton(page, Q1).click();
    await waitForVote(page, Q1, false, 0);
    await voteButton(page, Q1).click();
    await waitForVote(page, Q1, true, 1);
    log("upvote toggles 0 → 1 → 0 → 1");

    // ---- state survives a reload ----
    await page.reload({ waitUntil: "networkidle" });
    await waitForVote(page, Q1, true, 1);
    log("vote state persists across reload");

    // ---- cookie is anonymous and httpOnly ----
    const voterCookie = (await host.cookies(BASE)).find(
      (cookie) => cookie.name === "qa_voter",
    );
    assert.ok(voterCookie, "voter cookie should be set");
    assert.equal(voterCookie.httpOnly, true);
    assert.equal(voterCookie.sameSite, "Lax");
    if (BASE.startsWith("https")) {
      assert.equal(voterCookie.secure, true);
    }
    assert.match(voterCookie.value, /^[a-f0-9]{32}$/);
    log(
      `voter cookie is httpOnly, lax, and ${voterCookie.secure ? "secure" : "http (local)"}`,
    );

    // ---- same cookie in a second tab, max one vote ----
    const secondTab = await host.newPage();
    await secondTab.goto(roomUrl, { waitUntil: "networkidle" });
    await waitForVote(secondTab, Q1, true, 1);
    await waitForVote(secondTab, Q2, false, 0);
    log("second tab in the same session sees the same vote");

    // ---- a second browser is a second voter ----
    const guest = await browser.newContext();
    const guestPage = await guest.newPage();
    await guestPage.goto(roomUrl, { waitUntil: "networkidle" });
    await waitForVote(guestPage, Q1, false, 1);
    await voteButton(guestPage, Q1).click();
    await waitForVote(guestPage, Q1, true, 2);
    log("a fresh session can vote once, count 1 → 2");

    // ---- polling delivers the other viewer's vote ----
    await waitForVote(secondTab, Q1, true, 2);
    log("second tab picked up the other vote via polling");

    // ---- votes are independent per question, ordering follows count ----
    await voteButton(page, Q2).click();
    await waitForVote(page, Q2, true, 1);
    await waitForVote(page, Q1, true, 2);
    await page.waitForFunction((first) => {
      const heading = document.querySelector("ol li p");
      return heading?.textContent?.trim() === first;
    }, Q1);
    log("per-question votes are independent and ordering follows count");

    // ---- unvoting leaves the other viewer's vote intact ----
    await voteButton(page, Q1).click();
    await waitForVote(page, Q1, false, 1);
    await guestPage.reload({ waitUntil: "networkidle" });
    await waitForVote(guestPage, Q1, true, 1);
    log("unvote only removes your own vote");

    // ---- legacy hex room is still joinable ----
    const legacyCode = await seedLegacyRoom();
    createdRooms.push(legacyCode);
    await page.goto(BASE, { waitUntil: "networkidle" });
    const typed = `${legacyCode.slice(0, 3)}-${legacyCode.slice(3)}`.toLowerCase();
    await page.fill("#room-code", typed);
    await Promise.all([
      page.waitForURL(new RegExp(`/rooms/${legacyCode}$`)),
      page.getByRole("button", { name: "Join room" }).click(),
    ]);
    await page.getByRole("heading", { name: LEGACY_TITLE }).waitFor();
    log(`legacy code "${typed}" joins through normalization`);

    // ---- unknown room still renders the not-found UI ----
    await page.goto(`${BASE}/rooms/ZZZZZZ`);
    assert.match(
      await page.locator("body").innerText(),
      /404|could not be found/i,
    );
    log("unknown room URL renders the not-found UI");

    // ---- a failed post reverts the optimistic row and keeps the text ----
    const errorCode = await seedRoom(`Error room ${runId}`);
    createdRooms.push(errorCode);
    await page.goto(`${BASE}/rooms/${errorCode}`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: `Error room ${runId}` }).waitFor();

    // Remove the room behind the page, so the next submit fails server-side.
    await deleteRoom(errorCode);
    const doomed = `Doomed question ${runId}`;
    await page.fill("textarea[name=body]", doomed);
    await composerButton(page).click();

    await page
      .getByRole("alert")
      .filter({ hasText: /no longer exists|Could not post/ })
      .waitFor();
    await page.waitForFunction((body) => {
      return !Array.from(document.querySelectorAll("li")).some((element) =>
        element.textContent?.includes(body),
      );
    }, doomed);
    assert.equal(await page.inputValue("textarea[name=body]"), doomed);
    log("a failed post reverts the optimistic row and preserves the text");

    // ---- counters agree with the votes table ----
    const [room] = await supabase(
      `rooms?code=eq.${code}&select=id`,
    );
    const questions = await supabase(
      `questions?room_id=eq.${room.id}&select=id,upvotes`,
    );
    const votes = await supabase(
      `votes?room_id=eq.${room.id}&select=question_id`,
    );
    for (const question of questions) {
      const expected = votes.filter(
        (vote) => vote.question_id === question.id,
      ).length;
      assert.equal(
        question.upvotes,
        expected,
        `question ${question.id} counter (${question.upvotes}) != votes (${expected})`,
      );
    }
    log("upvote counters match the votes table");

    console.log("\nE2E PASS");
  } finally {
    for (const code of createdRooms) {
      try {
        await deleteRoom(code);
      } catch (error) {
        console.warn(`cleanup failed for ${code}:`, error.message);
      }
    }
    await browser.close();
  }
}

main().catch((error) => {
  console.error("E2E FAIL", error);
  process.exit(1);
});
