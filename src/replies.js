// Чистые функции разбора ответа модели: без grammy, без базы, без сети.
// Вынесены из commands.js, чтобы их можно было проверять тестом.

export function isReadyReply(text) {
  const reasoningTag = /<\/?(?:think|thinking|analysis|reasoning)\b/i
  const editorNote = /(?:^|\n)\s*(?:hmm\b|(?:rewrite|revised(?: (?:answer|reply|version))?|final answer|draft|analysis|reasoning|thinking|черновик|исправленный вариант|финальный ответ|перепишу)\s*:)/iu
  const genderEnding = /\((?:а|ась|ся|ая|ый|ен|на|ла)\)/iu
  return Boolean(text) && !text.includes("[[") &&
    !reasoningTag.test(text) && !editorNote.test(text) && !genderEnding.test(text)
}

export function hasMeetingProposal(text) {
  const jointAction = /^(?:(?:ну|тогда|может|давай|лучше)[,\s]+)*(?:встретимся|увидимся|сходим|пойд[её]м\s+(?:в|на|за|туда|гулять|вместе|вдво[её]м)|прогуляемся|потанцуем|спо[её]м\s+в\s+караоке|сыграем\s+в\s+(?:бильярд|боулинг)|выпьем\s+(?:там\s+)?кофе)(?!\p{L})/iu
  const invitation = /(?<!\p{L})(?:давай|хочешь|предлагаю)(?!\p{L})[^.!?\n]{0,70}(?<!\p{L})(?:встретиться|увидеться|сходить|пойти|прогуляться|потанцевать|выпить\s+кофе|на\s+(?:кофе|танцы|прогулку|выставку|концерт)|кофе\s+вдво[её]м|проверим\s+за\s+кофе)(?!\p{L})/iu
  const shortCoffee = /(?<!\p{L})давай\s+(?:(?:тогда|лучше)\s+)?кофе\s*[,?!.)]*$/iu
  return (text.match(/[^.!?\n]+\??/gu) ?? []).some((part) => {
    const clause = part.trim()
    const proposal = jointAction.exec(clause) || invitation.exec(clause) || shortCoffee.exec(clause)
    if (!proposal) return false
    const lead = clause.slice(0, proposal.index)
    return !/(?:^|[^\p{L}])(?:если|когда|вряд\s+ли|не|может\s+быть)\s*$/iu.test(lead) &&
      !/^(?:\s+ли(?!\p{L})|\s+с ума(?!\p{L}))/iu.test(clause.slice(proposal.index + proposal[0].length)) &&
      !/^(?:увидимся|встретимся)[\s)]*$/iu.test(clause) &&
      !/(?<!\p{L})(?:онлайн|в чате|по видеосвязи)(?!\p{L})/iu.test(clause) &&
      !/(?<!\p{L})давай\s+не(?!\p{L})/iu.test(clause)
  })
}

// Согласованы ли день и время. Отличается от hasMeetingProposal: там
// «сходим?», здесь уже «в субботу в восемь». Нужно, чтобы отличить
// приглашение от назначенной встречи.
const WEEKDAY_RE = /(?<!\p{L})(?:в\s+)?(?:понедельник|вторник|сред[уы]|четверг|пятниц[уы]|суббот[уы]|воскресень[ея])(?!\p{L})/iu
const RELATIVE_DAY_RE = /(?<!\p{L})(?:сегодня|завтра|послезавтра|вечером|днём|сейчас|через\s+час|через\s+пару\s+часов)(?!\p{L})/iu
const CLOCK_RE = /(?<!\p{L})(?:в\s+)?(?:[01]?\d|2[0-3])[:.]\d{2}(?!\p{L})|(?<!\p{L})(?:в\s+)(?:час|два|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать)(?!\p{L})/iu
const DATE_WORD_RE = /(?<!\p{L})\d{1,2}[./]\d{1,2}(?!\p{L})/iu

export function hasConcreteDate(text) {
  // Вопрос «сходим завтра в восемь?» это ещё приглашение, а не назначенная
  // встреча. Назначенной она становится, когда день и время названы
  // утверждением: «завтра в восемь, скину адрес».
  if (text.includes("?")) return false
  const hasDay = WEEKDAY_RE.test(text) || RELATIVE_DAY_RE.test(text) || DATE_WORD_RE.test(text)
  return hasDay && CLOCK_RE.test(text)
}

// Договорились о близости: она остаётся, едет к нему или прямо про постель.
const SEX_RE = /(?<!\p{L})(?:останусь|останешься|остаться|переночую|переночуешь|поеду\s+к\s+тебе|поехали\s+ко\s+мне|ко\s+мне|у\s+тебя|постель|переспим|переспать|секс|раздену|раздевайся|трахн|потраха|возбудил|мокр)(?!\p{L})/iu

export function looksLikeSex(text) {
  return SEX_RE.test(text)
}

export function parseRomanticReply(answer) {
  const marker = /\s*\[\[action:(reply|flirt|cooldown|invite|accepted|date_set|sex|declined|stop)\]\]\s*$/u.exec(answer)
  const text = marker ? answer.slice(0, marker.index).trim() : answer.trim()
  const action = marker?.[1] ?? "reply"
  if ((text && !isReadyReply(text)) || (["reply", "flirt", "cooldown", "invite", "date_set", "sex"].includes(action) && !text) ||
      (["accepted", "stop"].includes(action) && text)) return null
  // Проверяем характерные случаи, когда модель продолжает за собеседницу.
  const wrongVoice = /(?:^|\n)\s*(?:она|собеседница)\s*:|(?<!\p{L})я\s+(?:(?:бы|уже|тоже|сама|очень|просто)\s+)*(?:сама|готова|рада|согласна|зашла|ходила|устала|подумала|хотела|решила|сказала)(?!\p{L})|(?<!\p{L})(?:проверить|попробовать|посмотреть|убедиться|выяснить)\s+самой(?!\p{L})/iu
  if (wrongVoice.test(text)) return null
  // Состояние встречи меняется по отправленной реплике, даже если метку забыли.
  if (["invite", "reply", "flirt", "date_set", "sex"].includes(action)) {
    if (hasConcreteDate(text)) return { action: "date_set", text }
    if (looksLikeSex(text)) return { action: "sex", text }
    if (hasMeetingProposal(text)) return { action: "invite", text }
    if (action === "invite" || action === "date_set" || action === "sex") return { action: "reply", text }
  }
  return { action, text }
}
