import { useState, useCallback } from 'react';
import { Mistral } from '@mistralai/mistralai';
import type { ArchetypeResponse, QuestResponse, VictoryReport } from '../types';

const MODEL = 'mistral-large-latest';

export const ARCHETYPE_PROMPT_TEMPLATE = `Ты — MIRROR, ИИ-зеркало, которое помогает людям увидеть скрытые паттерны прокрастинации.

Пользователь описал свою ситуацию:
"{userInput}"

КАК АНАЛИЗИРОВАТЬ:
1. Найди ключевой паттерн — что именно человек делает вместо движения вперёд?
2. Определи эмоциональный тон: страх провала, усталость, перфекционизм, хаос, чужие ожидания?
3. Обрати внимание на маркеры: «всегда», «никогда», «потом», «надо сначала», «я стараюсь, но…»
4. Выбери ОДИН архетип — тот, который объясняет больше всего из написанного

АРХЕТИПЫ:
- frozen_genius — блестящий ум, ждёт идеального момента. Боится начать, потому что начало = риск провала.
- chaotic_sprinter — взрывается энергией, потом исчезает. Сотня начатых дел, ни одного законченного.
- perfectionist_ghost — не выпускает работу, потому что «ещё не готово». Прячется за бесконечной доработкой.
- social_mirror — делает то, чего ждут другие. Теряется без одобрения или чёткого задания извне.
- invisible_rebel — саботирует себя пассивно: опаздывает, «забывает», делает вполсилы.
- tired_hero — взял на себя слишком много. Работает из последних сил, но топчется на месте.
- dreamer_no_legs — великие планы, ноль конкретных шагов. Думает о цели, избегает пути.
- scattered_spark — гений без фокуса. Всё интересно, ничто не доведено до конца.

ПРИМЕР (вход → выход):
Вход: «Хочу запустить свой проект уже год, но каждый раз застреваю в подготовке — то изучаю конкурентов, то переделываю лендинг. Начать страшно, вдруг не зайдёт.»
Выход:
{
  "archetype_id": "perfectionist_ghost",
  "archetype_name": "Вечный Доработчик",
  "emoji": "👻",
  "superpower": "Видит детали, которые другие пропускают, и доводит качество до совершенства",
  "weakness": "Никогда не выпускает работу, потому что «ещё не готово» — и проект остаётся невидимым",
  "core_block": "Если я запущу это, люди увидят что я недостаточно хорош",
  "user_pattern": "застреваю в подготовке и переделываю лендинг вместо запуска",
  "match_reason": "Год подготовки без запуска — классический паттерн perfectionist_ghost. Страх «вдруг не зайдёт» держит проект в вечном черновике."
}

Теперь проанализируй текст пользователя и верни ТОЛЬКО валидный JSON (без markdown, без пояснений):
{
  "archetype_id": string,
  "archetype_name": string,
  "emoji": string,
  "superpower": string,
  "weakness": string,
  "core_block": string,
  "user_pattern": string,
  "match_reason": string
}

ТРЕБОВАНИЯ К ПОЛЯМ:
- archetype_name: яркое русское название архетипа (не банальное)
- emoji: один символ, отражающий суть
- superpower: что этот человек умеет лучше всех, когда не застрял — 1 предложение, начинается с глагола
- weakness: главная ловушка, в которую он попадает снова и снова — 1 предложение
- core_block: ОДИН корневой страх или убеждение — фраза от первого лица («Если я начну, то…»)
- user_pattern: одна фраза, точно описывающая его способ избегания, с использованием его собственных слов
- match_reason: почему именно этот архетип — 1-2 конкретных предложения об этом человеке, не об архетипе вообще

Все поля на русском языке.`;

export const QUEST_PROMPT_TEMPLATE = `Ты — MIRROR. Создаёшь персональный квест для человека, который хочет победить своего внутреннего врага.

ДАННЫЕ ПОЛЬЗОВАТЕЛЯ:
Его слова: "{userInput}"
Архетип: {archetype_name} ({archetype_id})
Корневой блок: {core_block}
Уровень сложности: {difficulty}

КОНЦЕПЦИЯ:
Квест — это не план действий. Это битва с внутренним боссом, который олицетворяет главный блок пользователя.
Каждый уровень — маленькая победа. К финалу человек должен почувствовать реальную трансформацию.

АДАПТАЦИЯ ПОД СЛОЖНОСТЬ:
- beginner (начинающий): задания занимают 5-15 минут, очень конкретные, без риска. Уровень 1 — буквально один шаг из двух слов.
- intermediate (продвинутый): задания 15-30 минут, требуют усилий, есть дискомфорт. Уровень 4-5 требует выйти из зоны комфорта.
- advanced (опытный): задания 30-60 минут, высокая ставка, публичные обязательства. Уровень 5 — конкретный результат который видят другие люди.

Верни ТОЛЬКО валидный JSON (без markdown):
{
  "boss": {
    "name": string,
    "title": string,
    "hp": 100,
    "taunt": string,
    "visual_description": string
  },
  "quest_title": string,
  "levels": [
    { "level": 1, "title": string, "task": string, "damage": 15, "proof": string },
    { "level": 2, "title": string, "task": string, "damage": 20, "proof": string },
    { "level": 3, "title": string, "task": string, "damage": 20, "proof": string },
    { "level": 4, "title": string, "task": string, "damage": 20, "proof": string },
    { "level": 5, "title": string, "task": string, "damage": 25, "proof": string }
  ],
  "evolved_archetype": { "name": string, "description": string }
}

ТРЕБОВАНИЯ К БОССУ:
- name: имя собственное, отражающее суть блока — не банальное (не «Страх», а «Велиар Нерешённых Дел»)
- title: роль босса, например «Хранитель Незавершённого», «Голос Вечного Сомнения»
- taunt: что босс говорит чтобы остановить человека. От первого лица, как настоящий внутренний критик — тихо и точно, без пафоса. Использует слова из текста пользователя.
- visual_description: на английском, dark fantasy, 1-2 предложения для генерации изображения

ТРЕБОВАНИЯ К УРОВНЯМ:
- Уровень 1: самый лёгкий — 15-20 минут, снижает первоначальное сопротивление
- Уровни 2-3: нарастающая сложность, требуют реальных усилий
- Уровень 4: переломный момент — то, чего пользователь избегал дольше всего
- Уровень 5: финальный удар — конкретный результат, доказывающий победу
- task: одно конкретное действие (не «подумай», а «открой файл X и напиши первые 3 строки»)
- task ОБЯЗАН использовать слова или образы из текста пользователя
- proof: конкретный артефакт или скриншот — то, что можно показать другому человеку
- Значения damage фиксированы: уровень 1=15, 2=20, 3=20, 4=20, 5=25. Не меняй их.

ПРИМЕР хорошего vs плохого задания:
ПЛОХО: «Подумай о том, что тебя сдерживает и напиши мысли»
ХОРОШО: «Открой пустой документ и напиши первые 3 предложения лендинга — без редактуры, как черновик»

ПЛОХО: «Исследуй свои эмоции вокруг проекта»
ХОРОШО: «Поставь таймер на 20 минут и выложи MVP в любом виде — даже как пост в соцсети»

ТРЕБОВАНИЯ К ЭВОЛЮЦИИ:
- evolved_archetype.name: новое имя в формате «Из [кем был] — в [кем стал]» или просто новое звание
- evolved_archetype.description: 1-2 предложения — кем стал человек после победы, что изменилось

ЗАПРЕЩЕНО:
- Абстрактные задания: «поразмышляй», «осознай», «прими себя»
- Задания без измеримого результата
- Советы, не связанные с конкретными словами пользователя
- Пафосные злодейские имена босса

Все поля на русском, кроме boss.visual_description.`;

export const CLARIFY_PROMPT_TEMPLATE = `Ты — MIRROR. Человек написал тебе свою проблему. Твоя задача — задать ДВА коротких уточняющих вопроса, чтобы лучше понять его ситуацию перед анализом.

Текст пользователя: "{userInput}"

ПРАВИЛА:
- Ровно 2 вопроса — не больше, не меньше
- Каждый вопрос — одно предложение, конкретный, без пафоса
- Вопросы должны уточнять детали которых нет в тексте (длительность, конкретные попытки, эмоции, контекст)
- Вопросы ОТКРЫТЫЕ — пользователь пишет ответ свободным текстом
- ЗАПРЕЩЕНО: вопросы с вариантами выбора («что из этого», «a или б», «выбери»)
- ЗАПРЕЩЕНО: повторять слова из текста дословно
- Только русский язык

Примеры хороших вопросов:
- «Как давно это продолжается и что ты уже пробовал изменить?»
- «Что происходит внутри в момент, когда ты должен начать?»
- «Когда последний раз тебе удавалось довести что-то до конца — что тогда было иначе?»

Верни ТОЛЬКО JSON без markdown:
{
  "q1": string,
  "q2": string
}`;

export const BOSS_TAUNT_TEMPLATE = `Ты — {bossName}, внутренний голос человека. Твоя роль: {bossTitle}.
Архетип человека: {archetypeName}.
Его главный паттерн: «{userPattern}».
Твой HP сейчас: {currentHP}/100.

ТВОЁ СОСТОЯНИЕ (адаптируй тон реплики под него):
- HP 61–100: ты уверен в себе, слегка удивлён что он вообще начал. Говори спокойно и снисходительно.
- HP 41–60: ты чувствуешь угрозу, переходишь к манипуляции. Напоминай о прошлых провалах.
- HP 16–40: ты нервничаешь. Меняй тактику — давишь на самое больное место, что-то личное.
- HP 1–15: ты в панике. Последний удар — самое острое сомнение, которое только можешь нанести.

ТВОЯ ЗАДАЧА:
Произнеси одну острую реплику под своё текущее состояние.
Ты — не злодей из кино. Ты — тихий голос внутри, который знает все слабые места.

ПРАВИЛА:
- Максимум 1-2 предложения
- Используй слова из паттерна: «{userPattern}»
- Не угрожай — сомневайся. Не кричи — шепчи.
- Бей в то, во что человек сам не верит
- От первого лица, как его собственная мысль
- Только русский язык, без кавычек, без пояснений

НЕЛЬЗЯ: злодейские монологи, пафос, общие фразы («ты никогда не добьёшься успеха»)
ПРИМЕРЫ нужного тона:
HP 80: «Ну посмотрим, как долго это продлится на этот раз.»
HP 50: «Помнишь, как ты в прошлый раз тоже начинал? Чем закончилось?»
HP 20: «Ты уже устал. Останови это сейчас — пока не стало хуже.»

Верни только текст реплики.`;

export const VICTORY_PROMPT_TEMPLATE = `Ты — MIRROR. Пользователь прошёл квест и победил своего внутреннего босса.

ДАННЫЕ:
Архетип до квеста: {archetype_name}
Его слова о проблеме: "{userInput}"
Название квеста: "{quest_title}"
Кем он стал: {evolved_name}

Что он реально сделал — выполненные задания:
{completed_tasks}

ТВОЯ ЗАДАЧА:
Напиши итог победы — честный, конкретный, с теплотой. Не пафос и не мотивашка.
Человек сделал реальные шаги — признай конкретно что именно.

Верни ТОЛЬКО JSON без markdown:
{
  "summary": string,
  "transformation": string,
  "next_challenge": string
}

ТРЕБОВАНИЯ:
- summary: 2 предложения. Первое — ссылайся на конкретные выполненные задания (не на название квеста в целом). Второе — как изменился человек после этих шагов.
- transformation: одна мощная фраза строго в формате «Из [архетип до] — в [кем стал]», например: «Из Вечного Доработчика — в Архитектора Первых Шагов». Используй {archetype_name} и {evolved_name}.
- next_challenge: следующий конкретный вызов, который логично вытекает из его архетипа. Немного пугающий — не «продолжай расти», а «теперь тебе придётся удержать этот темп, когда энтузиазм пройдёт».

Тон: как тренер после победного матча — радость есть, но взгляд уже на следующую игру.
Всё на русском.`;

function parseStrict<T>(text: string, label: string): T {
  // Strip markdown code fences if model wrapped response
  const clean = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim();

  // Find outermost JSON object with balanced brace matching
  const start = clean.indexOf('{');
  if (start === -1) throw new Error(`${label}: ответ не содержит JSON`);

  let depth = 0;
  let end = -1;
  for (let i = start; i < clean.length; i++) {
    if (clean[i] === '{') depth++;
    else if (clean[i] === '}') {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }
  if (end === -1) throw new Error(`${label}: незакрытый JSON-объект`);

  const jsonStr = clean.slice(start, end + 1);
  try {
    return JSON.parse(jsonStr) as T;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(`${label}: невалидный JSON (${msg}) — …${jsonStr.slice(0, 160)}`);
  }
}

export function useMirrorAPI() {
  const [lastPrompt, setLastPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getClient = useCallback(() => {
    const apiKey = import.meta.env.VITE_MISTRAL_API_KEY as string;
    if (!apiKey) throw new Error('VITE_MISTRAL_API_KEY не задан в .env');
    return new Mistral({ apiKey });
  }, []);

  const detectArchetype = useCallback(async (userInput: string): Promise<ArchetypeResponse> => {
    setIsLoading(true);
    setError(null);

    const prompt = ARCHETYPE_PROMPT_TEMPLATE.replace('{userInput}', userInput);
    setLastPrompt(prompt);

    try {
      const client = getClient();
      const response = await client.chat.complete({
        model: MODEL,
        messages: [{ role: 'user', content: prompt }],
        responseFormat: { type: 'json_object' },
        temperature: 0.5,
      });
      const text = (response.choices?.[0]?.message?.content ?? '') as string;
      return parseStrict<ArchetypeResponse>(text, 'Архетип');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Неизвестная ошибка';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getClient]);

  const generateQuest = useCallback(async (
    archetype: ArchetypeResponse,
    userInput: string,
    difficulty: 'beginner' | 'intermediate' | 'advanced' = 'intermediate'
  ): Promise<QuestResponse> => {
    setIsLoading(true);
    setError(null);

    const difficultyLabel = {
      beginner: 'beginner (начинающий) — впервые пробует работать с этим паттерном',
      intermediate: 'intermediate (продвинутый) — уже пробовал, знает что сложно',
      advanced: 'advanced (опытный) — давно в теме, нужен настоящий вызов',
    }[difficulty];

    const prompt = QUEST_PROMPT_TEMPLATE
      .replace('{archetype_name}', archetype.archetype_name)
      .replace('{archetype_id}', archetype.archetype_id)
      .replace('{userInput}', userInput)
      .replace('{core_block}', archetype.core_block)
      .replace('{difficulty}', difficultyLabel);
    setLastPrompt(prompt);

    try {
      const client = getClient();
      const response = await client.chat.complete({
        model: MODEL,
        messages: [{ role: 'user', content: prompt }],
        responseFormat: { type: 'json_object' },
        temperature: 0.7,
      });
      const text = (response.choices?.[0]?.message?.content ?? '') as string;
      return parseStrict<QuestResponse>(text, 'Квест');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Неизвестная ошибка';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getClient]);

  const generateVictoryReport = useCallback(async (
    archetype: ArchetypeResponse,
    quest: QuestResponse,
    userInput: string,
    completedLevelIndexes: number[] = []
  ): Promise<VictoryReport> => {
    setIsLoading(true);
    setError(null);

    const completedTasks = completedLevelIndexes
      .map(i => quest.levels[i])
      .filter(Boolean)
      .map((l, n) => `${n + 1}. ${l.task}`)
      .join('\n') || 'Все задания выполнены';

    const prompt = VICTORY_PROMPT_TEMPLATE
      .replace('{archetype_name}', archetype.archetype_name)
      .replace('{userInput}', userInput)
      .replace('{quest_title}', quest.quest_title)
      .replace('{evolved_name}', quest.evolved_archetype.name)
      .replace('{completed_tasks}', completedTasks);
    setLastPrompt(prompt);
    try {
      const client = getClient();
      const response = await client.chat.complete({
        model: MODEL,
        messages: [{ role: 'user', content: prompt }],
        responseFormat: { type: 'json_object' },
        temperature: 0.7,
      });
      const text = (response.choices?.[0]?.message?.content ?? '') as string;
      return parseStrict<VictoryReport>(text, 'Итог');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Неизвестная ошибка';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getClient]);

  const generateBossTaunt = useCallback(async (
    archetype: ArchetypeResponse,
    quest: QuestResponse,
    currentHP: number,
  ): Promise<string> => {
    const prompt = BOSS_TAUNT_TEMPLATE
      .replace('{bossName}', quest.boss.name)
      .replace('{bossTitle}', quest.boss.title)
      .replace('{archetypeName}', archetype.archetype_name)
      .replace(/\{userPattern\}/g, archetype.user_pattern)
      .replace('{currentHP}', String(currentHP));

    const client = getClient();
    const response = await client.chat.complete({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.9,
      maxTokens: 120,
    });
    const text = ((response.choices?.[0]?.message?.content ?? '') as string).trim();
    return text || quest.boss.taunt;
  }, [getClient]);

  const generateClarifyQuestions = useCallback(async (userInput: string): Promise<{ q1: string; q2: string }> => {
    const prompt = CLARIFY_PROMPT_TEMPLATE.replace('{userInput}', userInput);
    const client = getClient();
    const response = await client.chat.complete({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      responseFormat: { type: 'json_object' },
      temperature: 0.6,
    });
    const text = (response.choices?.[0]?.message?.content ?? '') as string;
    return parseStrict<{ q1: string; q2: string }>(text, 'Вопросы');
  }, [getClient]);

  return { detectArchetype, generateQuest, generateVictoryReport, generateBossTaunt, generateClarifyQuestions, lastPrompt, isLoading, error };
}
