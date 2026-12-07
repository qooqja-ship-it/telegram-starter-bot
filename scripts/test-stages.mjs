// Сквозная проверка логики этапов без сети и без Telegram.
// Запуск: node scripts/test-stages.mjs
//
// Поднимает настоящую SQLite-базу во временной папке и проверяет то,
// что легко сломать: этапы не откатываются, напоминание не уходит
// на отказе, а согласие без даты не превращается в назначенную встречу.

import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bot-stages-"))
process.env.DATA_DIR = dir
process.env.TELEGRAM_BOT_TOKEN ||= "0:test"

const db = await import("../src/db.js")
const { parseRomanticReply } = await import("../src/replies.js")

const key = "biz:100"
db.addMessage(key, "user", "привет", "business")

// Новая переписка начинается с обычного общения.
assert.equal(db.getStage(key), 0)

// Флирт поднимает этап.
db.setStage(key, db.STAGE.FLIRT_MUTUAL, "business")
assert.equal(db.getStage(key), db.STAGE.FLIRT_MUTUAL)

// Отказ фиксируется, но приглашение после него снова разрешено.
db.setStage(key, db.STAGE.DECLINED, "business")
assert.equal(db.getStage(key), db.STAGE.DECLINED)
assert.ok(db.NUDGE_STAGES.includes(db.STAGE.DECLINED) === false)

// Назначенная встреча не откатывается обычной репликой.
db.setStage(key, db.STAGE.DATE_SET, "business")
db.setStage(key, db.STAGE.TALK, "business")
assert.equal(db.getStage(key), db.STAGE.DATE_SET)

// Близость тоже не откатывается.
db.setStage(key, db.STAGE.SEX_AGREED, "business")
db.setStage(key, db.STAGE.INVITED, "business")
assert.equal(db.getStage(key), db.STAGE.SEX_AGREED)

// Этапы напоминания включают встречу и близость.
for (const stage of [db.STAGE.FLIRT_MUTUAL, db.STAGE.INVITED, db.STAGE.DATE_SET, db.STAGE.SEX_AGREED]) {
  assert.ok(db.NUDGE_STAGES.includes(stage), `этап ${stage} должен попадать в напоминания`)
}

// Согласие без даты остаётся приглашением, а с датой становится встречей.
assert.equal(parseRomanticReply("[[action:accepted]]").action, "accepted")
assert.equal(parseRomanticReply("в субботу в 19:00, заберу тебя").action, "date_set")
assert.equal(parseRomanticReply("останешься у меня").action, "sex")

// Список чатов отдаёт этап: по нему владелец видит, где остановилось дело.
const row = db.listChats(5).find((item) => item.chat_key === key)
assert.equal(row.stage, db.STAGE.SEX_AGREED)

// На Windows база держит файл, пока процесс жив: чистим без падения.
try {
  fs.rmSync(dir, { recursive: true, force: true })
} catch {
  // временная папка останется, это не ошибка теста
}
console.log("ок, этапы и разбор согласованы")
