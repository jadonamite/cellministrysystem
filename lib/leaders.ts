import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { COLLECTIONS, dbWired, scoped } from "./db";
import { getGroups, getLevels } from "./groups";
import { credentialFor } from "./levels";
import type { LeaderLogin } from "./types";

/**
 * Leader sign-ins, stored here and bound to one unit each. A cell leader uses a 4-digit PIN; anyone
 * leading a senior cell or higher uses a password, because they can see a whole branch.
 *
 * Server-only.
 */

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

async function hash(secret: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(secret, salt, 32);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

async function matches(secret: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const got = await scrypt(secret, Buffer.from(salt, "hex"), 32);
  const want = Buffer.from(key, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

export type LeaderRow = Omit<LeaderLogin, "secret" | "tenantId">;

export async function listLeaders(tenantId: string): Promise<LeaderRow[]> {
  if (!dbWired()) return [];
  try {
    const col = await scoped<LeaderLogin>(COLLECTIONS.logins, tenantId);
    const rows = await col.find({ archivedAt: null } as never);
    return rows
      .map((r) => ({ _id: r._id, unitId: r.unitId, name: r.name, phone: r.phone, credential: r.credential, createdAt: r.createdAt, archivedAt: r.archivedAt }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

/** Which credential the leader of this unit must use, from the unit's level. */
export async function credentialForUnit(tenantId: string, unitId: string): Promise<"pin" | "password"> {
  const [groups, levels] = await Promise.all([getGroups(tenantId), getLevels(tenantId)]);
  const unit = groups.find((g) => g._id === unitId);
  const level = levels.find((l) => l.rank === unit?.levelRank);
  return level ? credentialFor(levels, level.id) : "password";
}

export function checkSecret(credential: "pin" | "password", secret: string): string | null {
  if (credential === "pin") return /^\d{4}$/.test(secret) ? null : "A cell leader's PIN is 4 digits.";
  return secret.length >= 8 ? null : "The password needs at least 8 characters.";
}

export async function addLeader(
  tenantId: string,
  input: { unitId: string; name: string; phone: string; secret: string }
): Promise<{ ok: true; credential: "pin" | "password" } | { ok: false; error: string }> {
  if (!dbWired()) return { ok: false, error: "The database isn't connected yet." };
  const name = input.name.trim();
  if (name.length < 2) return { ok: false, error: "Enter the leader's name." };
  const phone = input.phone.replace(/[^\d+]/g, "");
  if (phone.length < 10) return { ok: false, error: "Enter the leader's phone number." };
  const credential = await credentialForUnit(tenantId, input.unitId);
  const bad = checkSecret(credential, input.secret);
  if (bad) return { ok: false, error: bad };

  const col = await scoped<LeaderLogin>(COLLECTIONS.logins, tenantId);
  const clash = await col.findOne({ unitId: input.unitId, archivedAt: null } as never);
  if (clash) return { ok: false, error: `${clash.name} already leads this unit. Remove them first.` };

  await col.insert({
    _id: randomUUID(),
    unitId: input.unitId,
    name,
    phone,
    secret: await hash(input.secret),
    credential,
    createdAt: new Date().toISOString(),
    archivedAt: null,
  });
  return { ok: true, credential };
}

export async function removeLeader(tenantId: string, id: string): Promise<void> {
  const col = await scoped<LeaderLogin>(COLLECTIONS.logins, tenantId);
  await col.update({ _id: id } as never, { archivedAt: new Date().toISOString() } as Partial<LeaderLogin>);
}

/** Check a sign-in. Returns the login when the secret matches. */
export async function verifyLeader(tenantId: string, id: string, secret: string): Promise<LeaderLogin | null> {
  if (!dbWired()) return null;
  const col = await scoped<LeaderLogin>(COLLECTIONS.logins, tenantId);
  const row = await col.findOne({ _id: id, archivedAt: null } as never);
  if (!row) return null;
  return (await matches(secret, row.secret)) ? row : null;
}
