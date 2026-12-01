import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Link codes for pages that open without signing in: a soul's invite (/i/...) and a follow-up
 * handed to a helper (/f/...). The code is the payload encrypted with AES-256-GCM, so it can't
 * be read or altered without the server secret and needs no database row to create.
 *
 * Server-only.
 */

export type InvitePayload = {
  k: "i";
  c: string; // contact id
  n: string; // first name
  e: string; // event name
  s?: string; // event start, ISO
  b?: string; // brought by
  o?: string; // cell, e.g. "Jadesola A · Kingsmen"
  t?: string; // tenant id
  x: number; // expires, ms since epoch
};

export type HandoffPayload = {
  k: "f";
  c: string; // contact id
  n: string; // full name
  p: string; // phone
  e: string; // event name
  b?: string;
  o?: string;
  l?: string; // last outcome, readable
  by: string; // who handed it over
  t?: string;
  x: number;
};

export type LinkPayload = InvitePayload | HandoffPayload;

const DAY = 24 * 60 * 60 * 1000;
export const INVITE_TTL = 30 * DAY;
export const HANDOFF_TTL = 3 * DAY;

function key(): Buffer {
  const secret = process.env.CALLCENTER_SESSION_SECRET;
  if (!secret) throw new Error("Missing configuration: CALLCENTER_SESSION_SECRET");
  return createHash("sha256").update(`cm-links:${secret}`).digest();
}

export function sealLink(payload: LinkPayload): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return Buffer.concat([iv, body, cipher.getAuthTag()]).toString("base64url");
}

/** The payload, or null when the code is malformed, tampered with, of the wrong kind or expired. */
export function openLink<K extends LinkPayload["k"]>(code: string, kind: K, now = Date.now()): Extract<LinkPayload, { k: K }> | null {
  try {
    if (!/^[A-Za-z0-9_-]{40,2000}$/.test(code)) return null;
    const raw = Buffer.from(code, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12), tag = raw.subarray(raw.length - 16), body = raw.subarray(12, raw.length - 16);
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    const p = JSON.parse(Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8")) as LinkPayload;
    if (p.k !== kind || typeof p.x !== "number" || p.x < now) return null;
    return p as Extract<LinkPayload, { k: K }>;
  } catch {
    return null;
  }
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name.trim();
}
