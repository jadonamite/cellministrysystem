import { randomUUID } from "crypto";
import { COLLECTIONS, dbWired, scoped } from "./db";

/**
 * What leaders report themselves, because no register captures it:
 *   - the weekly cell report: was the cell meeting held, which of the month's four meetings it was,
 *     how many came, and how many came to the Tuesday prayer meeting
 *   - each person's Foundation School progress: not started, in class 1 to 7, or graduated
 *
 * Server-only.
 */

export const MEETINGS = [
  { code: "prayer", label: "Prayer and planning" },
  { code: "bible", label: "Bible study" },
  { code: "outreach", label: "Outreach" },
  { code: "fellowship", label: "Fellowship" },
] as const;
export type MeetingCode = (typeof MEETINGS)[number]["code"];

export const FS_CLASSES = 7;

export interface CellReport {
  _id: string;
  tenantId: string;
  unitId: string;
  /** Monday of the reported week, yyyy-mm-dd, Lagos time */
  week: string;
  held: boolean;
  meeting: MeetingCode | null;
  attended: number;
  tuesday: number | null;
  filedBy: string;
  filedAt: string;
}

export interface FoundationDoc {
  _id: string;
  tenantId: string;
  personId: string;
  /** 0 = not started, 1-7 = in that class, 8 = graduated */
  stage: number;
  graduatedAt: string | null;
  updatedAt: string;
}

const LAGOS = "Africa/Lagos";

/** Today's date in Lagos as yyyy-mm-dd. */
export function lagosToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: LAGOS }).format(now);
}

const day = (iso: string) => new Date(`${iso}T12:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => iso(new Date(day(s).getTime() + n * 86_400_000));

/** Monday of the week holding `date` (weeks run Monday to Sunday). */
export function weekOf(date: string): string {
  const dow = day(date).getUTCDay(); // 0 Sunday
  return addDays(date, dow === 0 ? -6 : 1 - dow);
}

/** The most recent date (today included) falling on `weekday` (0 Sunday ... 6 Saturday). */
export function lastWeekday(weekday: number, today = lagosToday()): string {
  const dow = day(today).getUTCDay();
  return addDays(today, -((dow - weekday + 7) % 7));
}

export async function loadReports(tenantId: string, sinceWeek: string): Promise<CellReport[]> {
  if (!dbWired()) return [];
  try {
    const col = await scoped<CellReport>(COLLECTIONS.cellReports, tenantId);
    return await col.find({ week: { $gte: sinceWeek } } as never);
  } catch {
    return [];
  }
}

/** File (or correct) this week's report for a cell. One report per cell per week. */
export async function fileReport(
  tenantId: string,
  input: { unitId: string; week: string; held: boolean; meeting: MeetingCode | null; attended: number; tuesday: number | null; filedBy: string }
) {
  const col = await scoped<CellReport>(COLLECTIONS.cellReports, tenantId);
  const doc = { ...input, filedAt: new Date().toISOString() };
  const existing = await col.findOne({ unitId: input.unitId, week: input.week } as never);
  if (existing) await col.update({ _id: existing._id } as never, doc as Partial<CellReport>);
  else await col.insert({ _id: randomUUID(), ...doc });
}

export async function loadFoundation(tenantId: string): Promise<Map<string, FoundationDoc>> {
  if (!dbWired()) return new Map();
  try {
    const rows = await (await scoped<FoundationDoc>(COLLECTIONS.foundation, tenantId)).find();
    return new Map(rows.map((r) => [r.personId, r]));
  } catch {
    return new Map();
  }
}

export async function setFoundation(tenantId: string, personId: string, stage: number) {
  const col = await scoped<FoundationDoc>(COLLECTIONS.foundation, tenantId);
  const now = new Date().toISOString();
  const existing = await col.findOne({ personId } as never);
  const graduatedAt = stage > FS_CLASSES ? (existing?.graduatedAt ?? now) : null;
  if (existing) await col.update({ _id: existing._id } as never, { stage, graduatedAt, updatedAt: now } as Partial<FoundationDoc>);
  else await col.insert({ _id: randomUUID(), personId, stage, graduatedAt, updatedAt: now });
}

export function fsLabel(stage: number | undefined): string {
  if (!stage) return "Not started";
  if (stage > FS_CLASSES) return "Graduated";
  return `Class ${stage} of ${FS_CLASSES}`;
}
