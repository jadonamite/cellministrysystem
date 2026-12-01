/**
 * Adding souls by voice: Whisper turns the recording into text, then a small model reads the
 * names, numbers and places out of it. Both run on Groq. Nothing is stored; the leader sees the
 * lines in the form and saves them as usual.
 *
 * Server-only.
 */

const GROQ = "https://api.groq.com/openai/v1";

export function voiceEnabled(): boolean {
  return Boolean(process.env.GROQ_API_KEY);
}

export type SpokenPerson = { name: string; phone: string | null; location: string | null };

const SYSTEM = `You read a church cell leader's spoken notes about new people they met, from Akure, Nigeria.
Return JSON: {"people":[{"name":string,"phone":string|null,"location":string|null}]}.
- name: the person's name as said, in title case.
- phone: the phone number copied exactly as it appears in the text, words or digits, without changing, adding or removing anything. null if no number was said.
- location: hostel, street or area if one was said, else null.
Only include people actually mentioned.`;

export async function transcribe(audio: Blob, key: string, places: string[] = [], fetcher: typeof fetch = fetch): Promise<string> {
  const form = new FormData();
  const ext = /mp4|m4a|aac/.test(audio.type) ? "m4a" : /ogg/.test(audio.type) ? "ogg" : /wav/.test(audio.type) ? "wav" : /mpeg|mp3/.test(audio.type) ? "mp3" : "webm";
  form.append("file", audio, `speech.${ext}`);
  form.append("model", "whisper-large-v3-turbo");
  form.append("temperature", "0");
  // Whisper spells local names better when it has seen them; the zone's own cell names are the best hint.
  const hint = ["Southgate", "FUTA", ...places].slice(0, 40).join(", ");
  form.append("prompt", `Names and Nigerian phone numbers of new church members, Akure. Zero eight zero three, hostel. ${hint}.`);
  const res = await fetcher(`${GROQ}/audio/transcriptions`, { method: "POST", headers: { authorization: `Bearer ${key}` }, body: form });
  if (!res.ok) throw new Error(`transcription ${res.status}`);
  return String(((await res.json()) as { text?: string }).text ?? "").trim();
}

export async function readPeople(text: string, key: string, fetcher: typeof fetch = fetch): Promise<SpokenPerson[]> {
  const res = await fetcher(`${GROQ}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: SYSTEM }, { role: "user", content: text }],
    }),
  });
  if (!res.ok) throw new Error(`reading ${res.status}`);
  const content = ((await res.json()) as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content;
  return cleanPeople(JSON.parse(typeof content === "string" ? content : "{}"));
}

/** Keeps only values the form accepts; a number that isn't 11 digits is dropped rather than guessed. */
export function cleanPeople(raw: unknown): SpokenPerson[] {
  const list = (raw && typeof raw === "object" ? (raw as { people?: unknown }).people : null) ?? [];
  if (!Array.isArray(list)) return [];
  return list.slice(0, 30).flatMap((p) => {
    const o = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    const name = typeof o.name === "string" ? o.name.replace(/[\n,]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) : "";
    if (name.length < 2) return [];
    const digits = typeof o.phone === "string" ? spokenDigits(o.phone).replace(/^234/, "0") : "";
    const phone = /^0\d{10}$/.test(digits) ? digits : null;
    const location = typeof o.location === "string" && o.location.trim() ? o.location.replace(/[\n,]/g, " ").trim().slice(0, 80) : null;
    return [{ name, phone, location }];
  });
}

const WORDS: Record<string, string> = {
  zero: "0", oh: "0", o: "0", nought: "0", one: "1", two: "2", three: "3", four: "4", five: "5",
  six: "6", seven: "7", eight: "8", nine: "9",
};

/** "zero eight double three, 1 2 3" -> "0833123". Digits pass through; anything else is ignored. */
export function spokenDigits(said: string): string {
  const parts = said.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ");
  let out = "";
  let repeat = 1;
  for (const w of parts) {
    if (w === "double") { repeat = 2; continue; }
    if (w === "triple") { repeat = 3; continue; }
    const d = /^\d+$/.test(w) ? w : WORDS[w];
    if (!d) { repeat = 1; continue; }
    out += d.length === 1 ? d.repeat(repeat) : d;
    repeat = 1;
  }
  return out;
}

/** One line per person in the add-souls box: "Name, 080..., Place". */
export function toLines(people: SpokenPerson[]): string {
  return people.map((p) => [p.name, p.phone ?? "number not heard", p.location].filter(Boolean).join(", ")).join("\n");
}
