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

Ответы генерирует [FreeCodex](https://freecodex.fun), OpenAI-совместимый
`/chat/completions`. Ключ задаётся `FREECODEX_API_KEY`, адрес — `FREECODEX_BASE_URL`
(по умолчанию `https://freecodex.fun/v1`).

Имена переменных с `LAREPER_` тоже читаются: они остались от прежнего
поставщика, чтобы старые настройки на хосте не отвалились молча. Приоритет
у `FREECODEX_*`.

`REASONING_EFFORT` по умолчанию `low`. FreeCodex принимает `low`, `high`, `xhigh`,
`max` или число, а `none` отдаёт 400 — у него это отдельное значение, которого
нет в списке. `low` самый быстрый, для короткой реплики в мессенджере его хватает.

### Выбор модели

Модель задаётся переменными `FREECODEX_PRIMARY_MODEL` (основная),
`FREECODEX_FALLBACK_MODEL` (резервная) и `FREECODEX_THIRD_MODEL` (третья). По умолчанию
стоят `glm-5.3-flash-abliterated` и `deepseek-v4.1-flash-1017`.

Почему так:

- основная модель должна отвечать за 1–2 секунды. Пока она молчит, собеседник
  видит только «печатает», а живой человек отвечает быстрее;
- `glm-5.3-flash-abliterated` держит роль и говорит о сексе прямо, при этом
  отвечает за 1–2 секунды;
- `deepseek-v4.1-flash-1017` — резервная: формулировки у неё живее, но первая
  реплика приходит за 5–11 секунд, для основного ответа это долго;
- обычные версии без `abliterated` и `uncensored` тоже работают: промпты
  в `prompts/` уже написаны без оглядки на цензуру. Разница в том, что
  цензурированная модель иногда смягчает формулировку там, где нужна прямота.

Замерить модели на своём промпте:

```bash
FREECODEX_API_KEY=... node scripts/bench-models.mjs glm-5.3-flash-abliterated
```

Скрипт печатает время ответа и текст на двух сценах: согласие на встречу и
прямой вопрос про секс. Он ничего не меняет, только меряет.

MIT licensed. Built and maintained by FadeHost.

[сертификат](https://gu-st.ru/content/lending/russian_trusted_root_ca_pem.crt)

