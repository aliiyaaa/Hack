import { useState, useCallback } from 'react';

const KEY = 'mirror_daily_v1';

const DAILY_CHALLENGES = [
  { text: 'Напиши 3 предложения о задаче которую откладываешь дольше всего', xp: 10 },
  { text: 'Поставь таймер на 15 минут и сделай один маленький шаг по застрявшему делу', xp: 15 },
  { text: 'Назови вслух или запиши: чего ты боишься если это дело всё-таки начнёшь', xp: 10 },
  { text: 'Открой то что давно не открывал — документ, проект, переписку — и просто посмотри', xp: 10 },
  { text: 'Напиши одному человеку которому давно должен был написать', xp: 15 },
  { text: 'Удали или закрой 3 вкладки/задачи которые висят и никогда не будут сделаны', xp: 10 },
  { text: 'Сделай одно дело которое занимает меньше 2 минут но ты его откладываешь', xp: 10 },
  { text: 'Запиши что было сделано за последнюю неделю — любой прогресс считается', xp: 10 },
  { text: 'Выбери ОДНУ главную задачу на сегодня и убери всё остальное из поля зрения', xp: 15 },
  { text: 'Поговори с кем-то о том над чем работаешь — даже 5 минут вслух меняют многое', xp: 10 },
  { text: 'Найди самый маленький следующий шаг по главному проекту и сделай только его', xp: 15 },
  { text: 'Запиши три вещи которые мешают тебе двигаться — просто назови их', xp: 10 },
  { text: 'Установи время когда завтра начнёшь работу — конкретный час, не "утром"', xp: 10 },
  { text: 'Сделай что-то для будущего себя: подготовь рабочее место, открой нужный файл', xp: 10 },
];

interface StoredChallenge {
  date: string;
  challengeIndex: number;
  completed: boolean;
}

function todayString() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function dayOfYear() {
  return Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
}

function load(): StoredChallenge {
  const today = todayString();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const stored: StoredChallenge = JSON.parse(raw);
      if (stored.date === today) return stored;
    }
  } catch {}
  const idx = dayOfYear() % DAILY_CHALLENGES.length;
  const fresh: StoredChallenge = { date: today, challengeIndex: idx, completed: false };
  localStorage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}

export function useDailyChallenge(onComplete: (xp: number) => void) {
  const [stored, setStored] = useState<StoredChallenge>(load);

  const challenge = DAILY_CHALLENGES[stored.challengeIndex];

  const complete = useCallback(() => {
    if (stored.completed) return;
    const next = { ...stored, completed: true };
    localStorage.setItem(KEY, JSON.stringify(next));
    setStored(next);
    onComplete(challenge.xp);
  }, [stored, challenge.xp, onComplete]);

  return { challenge, completed: stored.completed, complete };
}
