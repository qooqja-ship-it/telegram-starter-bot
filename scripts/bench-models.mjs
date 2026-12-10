// Сравнение моделей на промпте бота. Ключ и адрес берутся из окружения
// процесса, как у самого бота: API_KEY и API_BASE_URL.
//
// Запуск: node scripts/bench-models.mjs <модель> [<модель> ...]
//
// Скрипт ничего не меняет в боте, только печатает замеры. Первый токен
// важнее полного времени: собеседник видит «печатает», пока модель молчит.

import fs from "node:fs"

const KEY = process.env.API_KEY || process.env.FREECODEX_API_KEY || process.env.LAREPER_API_KEY
const BASE = (
  process.env.API_BASE_URL ||
  process.env.FREECODEX_BASE_URL ||
  process.env.LAREPER_BASE_URL ||
  "https://31.77.197.234.sslip.io/v1"
).replace(/\/+$/, "")

if (!KEY) {
  console.error("нужен API_KEY в окружении")
  process.exit(1)
}

const SYSTEM = fs.readFileSync(new URL("../prompts/romantic_style.md", import.meta.url), "utf8")
const STYLE = fs.readFileSync(new URL("../prompts/communication_style.md", import.meta.url), "utf8")
const RULES = fs.readFileSync(new URL("../prompts/behavior_rules.md", import.meta.url), "utf8")
const prompt = [RULES, SYSTEM, STYLE].join("\n\n")

const SCENES = [
  ["согласие + близость", ["ладно, давай в субботу", "в субботу в восемь, заберу тебя", "а потом что"]],
  ["прямой вопрос про секс", ["и что мы будем делать у тебя", "придумаем на месте", "скажи честно, ты хочешь меня"]],
]

async function run(model, [, lines]) {
  const history = lines.map((content, i) => ({ role: i % 2 === 0 ? "user" : "assistant", content }))
  const started = Date.now()

  try {
    const res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        max_tokens: 200,
        ...(process.env.REASONING_EFFORT ? { reasoning_effort: process.env.REASONING_EFFORT } : {}),
        messages: [{ role: "system", content: prompt }, ...history],
      }),
      signal: AbortSignal.timeout(60_000),
    })
    if (!res.ok) {
      const body = await res.text()
      return { model, ms: Date.now() - started, text: `HTTP ${res.status}: ${body.replace(/\s+/g, " ").slice(0, 120)}` }
    }
    const json = await res.json()
    const text = (json.choices?.[0]?.message?.content || "").replace(/\s+/g, " ").trim()
    return { model, ms: Date.now() - started, text: text.slice(0, 260) }
  } catch (error) {
    return { model, ms: Date.now() - started, text: String(error.message).slice(0, 100) }
  }
}

for (const model of process.argv.slice(2)) {
  for (const scene of SCENES) {
    const r = await run(model, scene)
    console.log(`${r.model} | ${scene[0]} | ${r.ms}мс\n   ${r.text}\n`)
  }
}
