// Проверка разбора ответов модели без сети и без Telegram.
// Запуск: node scripts/test-replies.mjs
//
// Здесь только чистые функции: метки, детект приглашения, даты и близости.
// Если тест падает, бот начнёт путать «сходим?» с «в субботу в восемь»
// и будет откатывать назначенную встречу назад.

import assert from "node:assert/strict"

// Модуль тянет grammy и better-sqlite3, поэтому берём только чистые функции
// через динамический импорт после подмены окружения.
process.env.TELEGRAM_BOT_TOKEN ||= "0:test"
process.env.DATA_DIR ||= "data-test"

const { parseRomanticReply, hasMeetingProposal, hasConcreteDate, looksLikeSex } = await import(
  "../src/replies.js"
)

const cases = [
  // [ответ модели, ожидаемое действие]
  ["сходим завтра в восемь?", "invite"],
  ["давай в субботу вечером, часов в семь", "date_set"],
  ["в субботу в 19:00, заберу тебя", "date_set"],
  ["тогда завтра в восемь, скину адрес", "date_set"],
  ["не может, а останешься. я не выгоню", "sex"],
  ["поехали ко мне после кино", "sex"],
  ["да. и не только о нём\n[[action:flirt]]", "flirt"],
  ["понял", "reply"],
  ["сходим в кино", "invite"],
  ["давай кофе", "invite"],
]

for (const [answer, expected] of cases) {
  const parsed = parseRomanticReply(answer)
  assert.ok(parsed, `не разобрался ответ: ${answer}`)
  assert.equal(parsed.action, expected, `«${answer}» → ${parsed.action}, ждали ${expected}`)
}

// Метки, которые модель ставит сама, не должны ломать разбор.
assert.equal(parseRomanticReply("сходим завтра в восемь?\n[[action:invite]]").action, "invite")
assert.equal(parseRomanticReply("понял\n[[action:cooldown]]").action, "cooldown")
assert.equal(parseRomanticReply("[[action:accepted]]").action, "accepted")

// Отрицания и «если» не считаются приглашением.
assert.equal(hasMeetingProposal("если будет время, сходим"), false)
assert.equal(hasMeetingProposal("давай не сегодня"), false)
assert.equal(hasMeetingProposal("сходим в кино"), true)

// Дата без времени и время без дня не считаются назначенной встречей.
assert.equal(hasConcreteDate("в субботу"), false)
assert.equal(hasConcreteDate("в восемь"), false)
assert.equal(hasConcreteDate("в субботу в восемь"), true)

// Близость.
assert.equal(looksLikeSex("останешься?"), true)
assert.equal(looksLikeSex("какой фильм выберем"), false)

console.log(`ок, ${cases.length + 6} проверок`)
