import { PATTERNS, THEMES } from "../worker/game.js";

export function aiAvailable() {
  return process.env.ORBITPLAY_AI === "1" && Boolean(process.env.OPENAI_BASE_URL && process.env.OPENAI_API_KEY);
}
export async function chooseDirector(count) {
  if (!aiAvailable()) return null;
  const base = process.env.OPENAI_BASE_URL.replace(/\/$/, "").replace(/\/v1$/, "");
  const response = await fetch(base + "/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: "Sei il regista di un gioco arcade spaziale. Rispondi solo con un oggetto JSON con pattern (incrocio, onda, orbita) e theme (viola, aurora, tramonto)." },
        { role: "user", content: `Scegli una variante per ${count} giocatori.` }
      ],
      response_format: { type: "json_object" }, max_tokens: 80
    })
  });
  if (!response.ok) return null;
  const result = await response.json();
  const data = JSON.parse(result.choices?.[0]?.message?.content || "{}");
  return PATTERNS.includes(data.pattern) && THEMES.includes(data.theme) ? data : null;
}
