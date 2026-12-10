# Telegram starter bot

[![Deploy to FadeHost](https://fadehost.com/deploy-button.svg)](https://laplace.fadehost.com/register?intent=bot&repo=https://github.com/FadeHost/telegram-starter-bot)

A small Telegram bot to deploy in one click and then make your own: `/start`,
`/help`, `/ping`, `/id`, an inline button and an echo. Node.js and
[grammY](https://grammy.dev). Runs in polling mode by default, so it needs no
web address; switch to webhook mode when you have one.

## Run it on FadeHost

1. In Telegram, talk to [@BotFather](https://t.me/BotFather), send `/newbot`,
   and copy the token.
2. In the FadeHost panel, Apps, Host something, choose Telegram bot and this
   template, paste the token, deploy.
3. Send `/start` to your bot.

The free tier (256 MB) runs it comfortably. Paid tiers add an always-on web
address, which webhook mode can use.

## Run it anywhere else

```bash
npm install
TELEGRAM_BOT_TOKEN=123456789:AAF... npm start
```

## Webhook mode

Telegram pushes updates to your app instead of the app asking. Set:

| Variable | Value |
| --- | --- |
| `TELEGRAM_MODE` | `webhook` |
| `WEBHOOK_URL` | the app's public https address, e.g. `https://my-bot.fadehost.app` |
| `WEBHOOK_SECRET` | any random string (recommended); Telegram sends it with every update and the bot refuses updates without it |
| `PORT` | the port to listen on (set for you on FadeHost) |

Telegram only delivers webhooks to ports 443, 80, 88 and 8443 over https with
a valid certificate. A FadeHost web address on 443 meets that as it is.

## Make it yours

Everything the bot does is in `src/commands.js`. Add a command:

```js
bot.command("weather", (ctx) => ctx.reply("Sunny."))
```

Rules that keep bots healthy: answer callback queries (`ctx.answerCallbackQuery`)
so buttons stop spinning, keep long work off the update handler, and never log
the token.

## Environment

See `.env.example`.

### Романтический режим Telegram Business

`ROMANTIC=1` включает романтический промпт в личных чатах, к которым подключён
бот. Выбери нужные чаты в настройках Telegram Business. Укажи свой
`OWNER_TELEGRAM_ID` и отправь боту `/start` в личке для получения уведомлений
и работы команд управления.

Бот не поддерживает беседу, а ведёт её к встрече: сначала знакомство, потом
приглашение с днём и временем, потом разговор о том, что будет после встречи.
Промпты лежат в `prompts/`, цензуры в них нет: взрослые люди, 18+, о сексе
говорится прямо.

### Когда бот зовёт на встречу

По умолчанию — после недели знакомства (`INVITE_AFTER_DAYS=7`). Раньше срока
приглашение отбраковывается, и бот отвечает обычным текстом. Срок считается от
первого её сообщения в чате.

Исключение: если она сама подтолкнула — «скучно», «сижу одна», «делать нечего» —
звать можно уже через `INVITE_EARLY_DAYS` дней (по умолчанию 2). В первый день
рано в любом случае.

Срок — ориентир, а не дедлайн: после него бот не обязан звать немедленно, а
если разговор идёт вяло, может подождать дольше.

Владелец получает уведомление с последними репликами, когда:

- она согласилась на встречу (`accepted`);
- названы день и время (`date_set`);
- договорились о близости (`sex`);
- она отказала (`declined`);
- она попросила больше не писать (`stop`).

Уведомления о результате идут всегда, без кулдауна. Обычные «важные слова»
(суд, деньги, документы) работают отдельно и с кулдауном.

Если владелец отвечает в Business-чате сам, бот перестаёт дожимать встречу:
этап сбрасывается на обычное общение, но назначенная встреча и договорённость
о близости сохраняются. Вернуть бота в чат: `/on ID_чата`. Список чатов с
этапами: `/chats id`.

Бот может отправить одно сообщение после взаимного флирта, приглашения или
назначенной встречи, оставшейся без ответа. Последним должен был писать бот или
владелец. После отказа бот не молчит: он позовёт снова с другим вариантом.
По умолчанию проверка идёт каждую минуту после 12 часов тишины. Тихие часы
действуют с 23:00 до 09:00 по Москве. Если к их окончанию прошло 24 часа с
последнего входящего, Telegram уже не разрешит отправку.
`NUDGE_AFTER_HOURS=0` отключает функцию. Интервал между отправленными
напоминаниями в одном чате задаёт `NUDGE_COOLDOWN_HOURS` (по умолчанию 48 часов).
Настройки романтического стиля и сообщения после паузы видны в `/status`.

### Этапы переписки

Состояние хранится в базе на каждый чат и подсказывает модели, что делать дальше:

| Этап | Значение |
| --- | --- |
| 0 | обычное общение |
| 1 | лёгкий флирт |
| 2 | взаимный флирт, пора звать |
| 3 | приглашение отправлено, ответа нет |
| 4 | отказ, приглашение можно повторить |
| 5 | встреча назначена |
| 6 | договорились о близости |

Этапы 5 и 6 обычной репликой не откатываются.

### Проверки

```bash
npm test
```

`scripts/test-replies.mjs` проверяет разбор ответов модели, `scripts/test-stages.mjs`
— переходы этапов на настоящей SQLite. Оба теста идут без сети и без Telegram.

### Поставщик API

Ответы генерирует OpenAI-совместимый шлюз, `/chat/completions`. По умолчанию —
`https://31.77.197.234.sslip.io/v1`. Ключ задаётся `API_KEY`, адрес — `API_BASE_URL`.

Старые имена `FREECODEX_*` и `LAREPER_*` тоже читаются: они остались от прошлых
поставщиков, чтобы настройки на хосте не отвалились молча. Приоритет у
`API_KEY`, `API_BASE_URL`, `PRIMARY_MODEL`.

`REASONING_EFFORT` по умолчанию пустой, и поле не отправляется: не всякий шлюз
его понимает, а лишний параметр — лишний повод для 400. Если нужно, задай
`low`, `high`, `xhigh` или `max`.

### Выбор модели

Модель задаётся переменными `PRIMARY_MODEL` (основная) и `FALLBACK_MODEL`
(резервная), при желании `THIRD_MODEL`. По умолчанию стоят `GLM-5.3-flash` и
`deepseek-v4.1-flash`.

Если шлюз ответил 404 на название модели, бот пробует то же имя в нижнем
регистре — регистр у разных шлюзов разный, и это дешевле, чем гадать.

Почему основная — GLM:

- основная модель должна отвечать за 1–2 секунды. Пока она молчит, собеседник
  видит только «печатает», а живой человек отвечает быстрее;
- `deepseek-v4.1-flash` даёт более живые формулировки, но первая реплика у него
  приходит дольше, поэтому он резервный.

Замерить модели на своём промпте:

```bash
API_KEY=... node scripts/bench-models.mjs GLM-5.3-flash
```

Скрипт печатает время ответа и текст на двух сценах: согласие на встречу и
прямой вопрос про секс. Он ничего не меняет, только меряет.

MIT licensed. Built and maintained by FadeHost.

[сертификат](https://gu-st.ru/content/lending/russian_trusted_root_ca_pem.crt)

