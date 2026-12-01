import { getSession } from "@/lib/auth";
import { readPeople, toLines, transcribe } from "@/lib/voice";
import { getGroups } from "@/lib/groups";

export const runtime = "nodejs";
const MAX_BYTES = 4 * 1024 * 1024;

// A signed-in leader's recording in, the people heard in it out as lines for the add-souls box.
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Sign in again, then try." }, { status: 401 });
  const key = process.env.GROQ_API_KEY;
  if (!key) return Response.json({ error: "Speaking isn't set up yet. Type the names instead." }, { status: 503 });

  let form: FormData;
  try { form = await request.formData(); } catch { return Response.json({ error: "Send the recording again." }, { status: 400 }); }
  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) return Response.json({ error: "Nothing was recorded. Hold the button while you speak." }, { status: 400 });
  if (audio.size > MAX_BYTES) return Response.json({ error: "That was too long. Keep it under a minute." }, { status: 413 });

  try {
    const places = [...new Set((await getGroups()).map((g) => g.name.split(/\s+/)[0]))];
    const heard = await transcribe(audio, key, places);
    if (!heard) return Response.json({ error: "Nothing was heard. Hold the button and speak a little louder." }, { status: 422 });
    const people = await readPeople(heard, key);
    if (people.length === 0) return Response.json({ error: "No names were heard. Say each name, then their number." }, { status: 422 });
    return Response.json({ heard, lines: toLines(people), count: people.length }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ error: "That couldn't be read just now. Try again, or type it in." }, { status: 503 });
  }
}
