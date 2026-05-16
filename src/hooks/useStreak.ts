import { useState, useCallback } from 'react';

const KEY = 'mirror_streak_v1';
const HISTORY_KEY = 'mirror_history_v1';

export type BadgeId =
  | 'first_step'
  | 'halfway'
  | 'victor'
  | 'streak_3'
  | 'streak_7'
  | 'quests_3'
  | 'quests_5'
  | 'chat_10'
  | 'perfectionist';

export interface BadgeDef {
  id: BadgeId;
  icon: string;
  label: string;
  hint: string;
}

export const BADGES: BadgeDef[] = [
  { id: 'first_step',    icon: '⚔',  label: 'Первый шаг',      hint: 'Завершить уровень 1' },
  { id: 'halfway',       icon: '◈',  label: 'На полпути',       hint: 'Завершить уровень 3' },
  { id: 'victor',        icon: '◆',  label: 'Победитель',       hint: 'Победить босса' },
  { id: 'streak_3',      icon: '🔥', label: '3 дня подряд',     hint: 'Войти 3 дня подряд' },
  { id: 'streak_7',      icon: '⚡', label: 'Неделя силы',      hint: 'Войти 7 дней подряд' },
  { id: 'quests_3',      icon: '📖', label: 'Путешественник',   hint: 'Пройти 3 квеста' },
  { id: 'quests_5',      icon: '🏆', label: 'Мастер зеркала',   hint: 'Пройти 5 квестов' },
  { id: 'chat_10',       icon: '💬', label: 'Диалог',           hint: 'Отправить 10 сообщений в чат' },
  { id: 'perfectionist', icon: '💎', label: 'Перфекционист',    hint: 'Пройти квест без пропуска журнала' },
];

interface StreakState {
  count: number;
  lastDate: string;
  totalXP: number;
  earnedBadges: BadgeId[];
  chatMessages: number;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function load(): StreakState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StreakState;
      if (parsed.chatMessages === undefined) parsed.chatMessages = 0;
      return parsed;
    }
  } catch {}
  return { count: 0, lastDate: '', totalXP: 0, earnedBadges: [], chatMessages: 0 };
}

function save(s: StreakState) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

function historyCount(): number {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as unknown[]).length : 0;
  } catch {
    return 0;
  }
}

export function useStreak() {
  const [state, setState] = useState<StreakState>(load);

  const addXP = useCallback((amount: number) => {
    const current = load();
    const updated: StreakState = { ...current, totalXP: current.totalXP + amount };
    save(updated);
    setState(updated);
  }, []);

  const earnBadge = useCallback((id: BadgeId): boolean => {
    const current = load();
    if (current.earnedBadges.includes(id)) return false;
    const updated: StreakState = { ...current, earnedBadges: [...current.earnedBadges, id] };
    save(updated);
    setState(updated);
    return true;
  }, []);

  const recordVictory = useCallback((allJournalFilled?: boolean): BadgeId[] => {
    const current = load();
    const t = today();
    let newCount = current.count;

    if (current.lastDate === '') {
      newCount = 1;
    } else {
      const diff = Math.round(
        (new Date(t).getTime() - new Date(current.lastDate).getTime()) / 86400000,
      );
      if (diff === 1) newCount = current.count + 1;
      else if (diff > 1) newCount = 1;
    }

    const updated: StreakState = { ...current, count: newCount, lastDate: t };
    save(updated);
    setState(updated);

    // Quests completed including this one (history not yet written, so +1)
    const quests = historyCount() + 1;

    const candidates: BadgeId[] = [];
    if (newCount >= 3) candidates.push('streak_3');
    if (newCount >= 7) candidates.push('streak_7');
    if (quests >= 3)   candidates.push('quests_3');
    if (quests >= 5)   candidates.push('quests_5');
    if (allJournalFilled) candidates.push('perfectionist');

    const newlyEarned: BadgeId[] = [];
    for (const id of candidates) {
      if (earnBadge(id)) newlyEarned.push(id);
    }
    return newlyEarned;
  }, [earnBadge]);

  const spendXP = useCallback((amount: number): boolean => {
    const current = load();
    if (current.totalXP < amount) return false;
    const updated: StreakState = { ...current, totalXP: current.totalXP - amount };
    save(updated);
    setState(updated);
    return true;
  }, []);

  const incrementChatMessages = useCallback((): BadgeId | null => {
    const current = load();
    const next = current.chatMessages + 1;
    const updated: StreakState = { ...current, chatMessages: next };
    save(updated);
    setState(updated);

    if (next >= 10 && earnBadge('chat_10')) return 'chat_10';
    return null;
  }, [earnBadge]);

  return {
    streak: state.count,
    totalXP: state.totalXP,
    earnedBadges: state.earnedBadges,
    addXP,
    spendXP,
    earnBadge,
    recordVictory,
    incrementChatMessages,
  };
}
