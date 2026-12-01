/**
 * Import e-register's structure into Cell Ministry, once. After this, Cell Ministry owns the tree and
 * e-register reads it from /api/structure.
 *
 *   npx tsx scripts/import-eregister-structure.ts <e-register url>           # dry run: prints the plan
 *   npx tsx scripts/import-eregister-structure.ts <e-register url> --apply   # writes the units
 *
 * Reads e-register's GET /api/hierarchy. Matches each node to a level here by name, and to an existing
 * unit by name and parent, so running it twice adds nothing. Needs MONGODB_URI (and MONGODB_DB) for
 * this app; the tenant is the only one registered, or TENANT_ID.
 */
import { randomUUID } from "crypto";
import { MongoClient } from "mongodb";

type Node = { _id: string; name: string; level: string; parentId: string | null; code?: string | null };

const LEVEL_NAME: Record<string, string> = {
  ZONE: "Zone",
  GROUP: "Group",
  CHAPTER: "Chapter",
  PCF: "PCF",
  TEAM: "Team",
  SENIOR_CELL: "Senior Cell",
  CELL: "Cell",
};

async function main() {
  const source = process.argv[2];
  const apply = process.argv.includes("--apply");
  if (!source?.startsWith("http")) throw new Error("Pass e-register's URL, for example https://e-register.example.com");
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing");

  const res = await fetch(`${source.replace(/\/$/, "")}/api/hierarchy`);
  if (!res.ok) throw new Error(`e-register answered ${res.status}`);
  const nodes = (await res.json()) as Node[];

  const client = await new MongoClient(process.env.MONGODB_URI).connect();
  const db = client.db(process.env.MONGODB_DB || "cellministry");
  const tenants = await db.collection("tenants").find({}).toArray();
  const tenantId = process.env.TENANT_ID ?? (tenants.length === 1 ? String(tenants[0]._id) : null);
  if (!tenantId) throw new Error("Set TENANT_ID: there isn't exactly one tenant");

  const levels = await db.collection("levels").find({ tenantId }).toArray();
  const levelId = (code: string) => levels.find((l) => l.name.toLowerCase() === (LEVEL_NAME[code] ?? code).toLowerCase())?.id as string | undefined;
  const units = db.collection("units");
  const existing = await units.find({ tenantId, archivedAt: null }).toArray();

  // e-register id -> unit id here; parents are placed before children
  const placed = new Map<string, string>();
  const byId = new Map(nodes.map((n) => [String(n._id), n]));
  const depth = (n: Node): number => (n.parentId && byId.get(String(n.parentId)) ? 1 + depth(byId.get(String(n.parentId))!) : 0);
  const sorted = [...nodes].sort((a, b) => depth(a) - depth(b));

  let created = 0, matched = 0;
  const problems: string[] = [];
  for (const n of sorted) {
    const lid = levelId(n.level);
    if (!lid) { problems.push(`${n.name}: no level called ${LEVEL_NAME[n.level] ?? n.level} here`); continue; }
    const parent = n.parentId ? placed.get(String(n.parentId)) ?? null : null;
    if (n.parentId && !parent) { problems.push(`${n.name}: its parent wasn't imported`); continue; }
    const hit = existing.find((u) => u.name.toLowerCase() === n.name.toLowerCase() && u.levelId === lid && (u.parentId ?? null) === parent);
    if (hit) {
      placed.set(String(n._id), String(hit._id));
      matched++;
      if (apply && !hit.sourceId) await units.updateOne({ _id: hit._id }, { $set: { sourceId: String(n._id), code: n.code ?? null } });
      continue;
    }
    const id = randomUUID();
    placed.set(String(n._id), id);
    created++;
    console.log(`${apply ? "add" : "would add"}  ${LEVEL_NAME[n.level] ?? n.level}  ${n.name}`);
    if (apply) {
      await units.insertOne({ _id: id as never, tenantId, name: n.name, levelId: lid, parentId: parent, kind: "cell", sourceId: String(n._id), code: n.code ?? null, createdAt: new Date().toISOString(), promotedAt: null, archivedAt: null });
    }
  }

  console.log(`\n${nodes.length} nodes in e-register: ${matched} already here, ${created} ${apply ? "added" : "to add"}.`);
  if (problems.length) console.log(`Skipped:\n  ${problems.join("\n  ")}`);
  if (!apply) console.log("Dry run. Add --apply to write.");
  await client.close();
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
