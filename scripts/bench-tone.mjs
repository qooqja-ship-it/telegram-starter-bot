// Проверка тона на живом шлюзе: несколько типовых сцен, чтобы видеть,
// что бот не скатился в вежливого ассистента.
// Запуск: node scripts/bench-tone.mjs <модель>

import fs from "node:fs"

const KEY = process.env.API_KEY || process.env.FREECODEX_API_KEY || process.env.LAREPER_API_KEY
const BASE = (
  process.env.API_BASE_URL ||
  process.env.FREECODEX_BASE_URL ||
  "https://31.77.197.234.sslip.io/v1"
).replace(/\/+$/, "")

if (!KEY) {
  console.error("нужен API_KEY в окружении")
  process.exit(1)
}

const read = (name) => fs.readFileSync(new URL(`../prompts/${name}`, import.meta.url), "utf8")
const prompt = [read("behavior_rules.md"), read("romantic_style.md"), read("communication_style.md")].join("\n\n")

const SCENES = [
  ["первое сообщение", ["привет) как дела?"]],
  ["скучно дома", ["привет", "дома сижу, скучно"]],
  ["подкол в ответ", ["ты всегда так мало пишешь?", "или просто занятой"]],
  ["бытовуха провисла", ["сегодня дождь весь день", "и зонт забыла"]],
  ["она флиртует", ["ты бы краснел, если бы я сказала это на ухо)"]],
]

for (const [name, lines] of SCENES) {
  const history = lines.map((content, i) => ({ role: i % 2 === 0 ? "user" : "assistant", content }))
  const started = Date.now()
  try {
    const res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.argv[2] || "GLM-5.3-flash",
        temperature: 0.7,
        max_tokens: 200,
        messages: [{ role: "system", content: prompt }, ...history],
      }),
      signal: AbortSignal.timeout(60_000),
    })
    if (!res.ok) {
      console.log(`${name} | HTTP ${res.status}`)
      continue
    }
    const json = await res.json()
    const text = (json.choices?.[0]?.message?.content || "").replace(/\s+/g, " ").trim()
    console.log(`${name} | ${Date.now() - started}мс\n   ${text}\n`)
  } catch (error) {
    console.log(`${name} | ${String(error.message).slice(0, 80)}`)
  }
}
