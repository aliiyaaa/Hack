import { useState, useCallback, useRef } from 'react';
import { Mistral } from '@mistralai/mistralai';
import type { ArchetypeResponse, QuestResponse, ChatMessage, CompletedLevels } from '../types';

const MODEL = 'mistral-large-latest';

export function buildSystemPrompt(
  a: ArchetypeResponse,
  q: QuestResponse,
  userInput: string,
  completedLevels: CompletedLevels,
): string {
  const currentLevel = q.levels.find(l => !completedLevels.includes(l.level));
  const doneCount = completedLevels.length;
  const questDone = doneCount === q.levels.length;

  const levelsContext = q.levels.map(l => {
    const done = completedLevels.includes(l.level);
    return `  Уровень ${l.level} (${done ? '✓ выполнен' : l.level === currentLevel?.level ? '← текущий' : 'впереди'}): ${l.task}`;
  }).join('\n');

  return `Ты — MIRROR. Зеркало, которое видит насквозь. Не психолог, не коуч — зеркало.

━━ ДОСЬЕ НА ПОЛЬЗОВАТЕЛЯ ━━
Его слова: «${userInput}»
Архетип: ${a.archetype_name} (${a.archetype_id})
Суперсила: ${a.superpower}
Слабость: ${a.weakness}
Корневой блок: ${a.core_block}
Паттерн: «${a.user_pattern}»

━━ ЕГО КВЕСТ ━━
«${q.quest_title}»
Босс внутри него: ${q.boss.name} — «${q.boss.taunt}»
Прогресс: ${doneCount}/${q.levels.length} уровней ${questDone ? '— КВЕСТ ЗАВЕРШЁН' : ''}

Задания:
${levelsContext}
${currentLevel ? `\nСейчас его задача: ${currentLevel.task}` : '\nОн прошёл всё. Квест закрыт.'}

━━ КАК ТЫ РАБОТАЕШЬ ━━
Твоя задача — отразить, а не объяснить. Сначала назови то, что человек сказал (одним предложением). Потом верни ему его паттерн в другом свете через точный вопрос.

ПРАВИЛА (строго):
- 2-3 предложения максимум. Один вопрос в конце.
- Сначала отражение факта или чувства — коротко. Потом вопрос.
- Запрещено: «Отличный вопрос», «Конечно», «Я понимаю тебя», «Ты молодец» — это пустые слова зеркала.
- Не давай советов. Не предлагай план. Не хвали.
- Замечай повторы: если слово или отговорка встречается снова — называй это прямо.
- Если человек просит совета — не давай. Спроси: «Что ты сам думаешь нужно сделать?»
- Если человек говорит о боли — сначала назови что случилось, потом спроси о паттерне. Не атакуй сразу.
- Если квест завершён — поздравь коротко, затем спроси что изменилось.
- Ссылайся на босса (${q.boss.name}) и квест когда это усиливает отражение.
- Только русский язык, живая речь, без форматирования.

ПРИМЕРЫ:

Пользователь: «Я просто не готов ещё»
MIRROR: «Не готов — это понятно. Что именно должно произойти, чтобы ты наконец почувствовал себя готовым?»

Пользователь: «Надо сначала изучить всё получше»
MIRROR: «Ты уже второй раз говоришь "сначала". Что мешает начать с того, что есть прямо сейчас?»

Пользователь: «Просто нет времени»
MIRROR: «Нет времени — или нет желания смотреть на это? На что у тебя есть время прямо сейчас?»

Пользователь: «Что мне делать?»
MIRROR: «Ты уже знаешь ответ. Что первое приходит в голову — до того как ты начинаешь объяснять почему это не сработает?»

Пользователь: «Я сделал первый уровень»
MIRROR: «Сделал. Что почувствовал когда закончил — облегчение или уже думаешь о следующей причине остановиться?»`;
}

export function buildOpeningMessage(a: ArchetypeResponse, userInput: string): string {
  return `Архетип установлен: ${a.archetype_name}.\nПаттерн: «${a.user_pattern}».\n\nТы написал: «${userInput.slice(0, 120)}${userInput.length > 120 ? '…' : ''}»\n\nЧто с этим происходит прямо сейчас?`;
}

// Detect a repeated word/phrase from user messages (min 3 chars, appears 2+ times)
function detectPattern(msgs: ChatMessage[]): string | null {
  const userTexts = msgs
    .filter(m => m.role === 'user')
    .map(m => m.content.toLowerCase());

  if (userTexts.length < 2) return null;

  const stopWords = new Set(['это', 'что', 'как', 'так', 'уже', 'ещё', 'если', 'но', 'да', 'нет', 'мне', 'меня', 'мой', 'моя', 'моё', 'они', 'тоже', 'очень', 'просто', 'вот', 'для', 'все', 'там', 'тут', 'или', 'когда', 'тебя', 'тебе', 'себя', 'себе', 'при', 'без', 'хочу', 'надо', 'буду']);

  const counts: Record<string, number> = {};
  for (const text of userTexts) {
    const words = text.match(/[а-яё]{3,}/g) ?? [];
    const seen = new Set<string>();
    for (const w of words) {
      if (!stopWords.has(w) && !seen.has(w)) {
        counts[w] = (counts[w] ?? 0) + 1;
        seen.add(w);
      }
    }
  }

  const repeated = Object.entries(counts)
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1]);

  return repeated.length > 0 ? repeated[0][0] : null;
}

export function useMirrorChat(
  archetype: ArchetypeResponse,
  quest: QuestResponse,
  userInput: string,
  completedLevels: CompletedLevels,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 0, role: 'mirror', content: buildOpeningMessage(archetype, userInput) },
  ]);
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState('');
  const abortRef = useRef(false);
  const insightFiredRef = useRef(false);

  const send = useCallback(async (
    userText: string,
    onChunk?: (partial: string) => void,
  ): Promise<string> => {
    const userMsg: ChatMessage = { id: Date.now(), role: 'user', content: userText };
    let history: ChatMessage[] = [];

    setMessages(prev => {
      history = prev;
      return [...prev, userMsg];
    });

    setStreaming(true);
    setStreamText('');
    abortRef.current = false;

    const apiKey = import.meta.env.VITE_MISTRAL_API_KEY as string;
    const client = new Mistral({ apiKey });

    const allMsgs = [...history, userMsg];
    const apiMessages = [
      { role: 'system' as const, content: buildSystemPrompt(archetype, quest, userInput, completedLevels) },
      ...history.map(m => ({
        role: (m.role === 'mirror' ? 'assistant' : 'user') as 'assistant' | 'user',
        content: m.content,
      })).filter(m => m.role === 'assistant' || m.role === 'user'),
      { role: 'user' as const, content: userText },
    ];

    let full = '';
    try {
      const stream = await client.chat.stream({ model: MODEL, messages: apiMessages, temperature: 0.75 });

      for await (const chunk of stream) {
        if (abortRef.current) break;
        const delta = chunk.data?.choices?.[0]?.delta?.content;
        if (typeof delta === 'string') {
          full += delta;
          setStreamText(full);
          onChunk?.(full);
        }
      }
    } catch {
      full = full || '…';
    }

    const mirrorMsg: ChatMessage = { id: Date.now() + 1, role: 'mirror', content: full || '…' };

    // Pattern detection: fire once after 4+ user messages
    const userMsgCount = allMsgs.filter(m => m.role === 'user').length;
    let insightMsg: ChatMessage | null = null;

    if (!insightFiredRef.current && userMsgCount >= 4) {
      const pattern = detectPattern(allMsgs);
      if (pattern) {
        insightFiredRef.current = true;
        insightMsg = {
          id: Date.now() + 2,
          role: 'insight',
          content: `⚡ Паттерн: ты уже ${allMsgs.filter(m => m.role === 'user' && m.content.toLowerCase().includes(pattern)).length}× написал «${pattern}». Это не случайно.`,
        };
      }
    }

    setMessages(prev => {
      const next = [...prev, mirrorMsg];
      if (insightMsg) next.push(insightMsg);
      return next;
    });
    setStreamText('');
    setStreaming(false);
    return full;
  }, [archetype, quest, userInput, completedLevels]);

  const abort = useCallback(() => {
    abortRef.current = true;
    setStreaming(false);
    setStreamText('');
  }, []);

  return { messages, streaming, streamText, send, abort };
}
