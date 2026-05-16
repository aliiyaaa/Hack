import { useState, useEffect, useCallback, useMemo } from 'react';
import type { ArchetypeResponse, QuestResponse, SessionState, CompletedLevels } from '../types';
import type { BadgeId } from './useStreak';

const STORAGE_KEY = 'mirror_session_v1';
const EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

function loadSession(): SessionState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionState;
    if (parsed.version !== 1) return null;
    if (Date.now() - parsed.timestamp > EXPIRY_MS) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    // Ensure journal exists for older sessions
    if (!parsed.journal) parsed.journal = {};
    return parsed;
  } catch {
    return null;
  }
}

interface ProgressCallbacks {
  onXP?: (amount: number, badgeId?: BadgeId) => void;
  onVictory?: (allJournalFilled: boolean) => void;
}

export function useProgress(quest: QuestResponse | null, callbacks?: ProgressCallbacks) {
  const [savedSession, setSavedSession] = useState<SessionState | null>(loadSession);
  const [completedLevels, setCompletedLevels] = useState<CompletedLevels>([]);
  const [journal, setJournal] = useState<Record<number, string>>({});
  const [timestamp, setTimestamp] = useState(0);

  const currentHP = useMemo(() => {
    if (!quest) return 100;
    const deducted = completedLevels.reduce((acc, i) => {
      const lv = quest.levels[i];
      return acc + (lv?.damage ?? 0);
    }, 0);
    return Math.max(0, quest.boss.hp - deducted);
  }, [quest, completedLevels]);

  const isVictory = currentHP <= 0;

  useEffect(() => {
    if (!quest || completedLevels.length === 0) return;
    const current = loadSession();
    if (!current) return;
    const updated: SessionState = { ...current, completedLevels, journal };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setSavedSession(updated);
  }, [completedLevels, journal, quest]);

  const saveSession = useCallback((userInput: string, archetype: ArchetypeResponse, q: QuestResponse) => {
    const session: SessionState = {
      version: 1,
      timestamp: Date.now(),
      userInput,
      archetype,
      quest: q,
      completedLevels: [],
      journal: {},
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    setSavedSession(session);
    setTimestamp(session.timestamp);
    setCompletedLevels([]);
    setJournal({});
  }, []);

  const completeLevel = useCallback((index: number, note?: string) => {
    if (!quest) return;
    setCompletedLevels(prev => {
      if (prev.includes(index)) return prev;
      const next = [...prev, index];

      const xp = quest.levels[index]?.damage ?? 0;

      let badgeId: BadgeId | undefined;
      if (index === 0) badgeId = 'first_step';
      else if (index === 2) badgeId = 'halfway';
      else if (next.length === quest.levels.length) badgeId = 'victor';

      callbacks?.onXP?.(xp, badgeId);

      if (next.length === quest.levels.length) {
        // Merge the current note into journal to check completeness
        const finalJournal = note?.trim()
          ? { ...journal, [index]: note.trim() }
          : journal;
        const allFilled = quest.levels.every((_, i) => !!finalJournal[i]?.trim());
        callbacks?.onVictory?.(allFilled);
      }

      return next;
    });
    if (note && note.trim()) {
      setJournal(prev => ({ ...prev, [index]: note.trim() }));
    }
  }, [quest, callbacks, journal]);

  const clearSession = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSavedSession(null);
    setCompletedLevels([]);
    setJournal({});
    setTimestamp(0);
  }, []);

  const restoreSession = useCallback((session: SessionState) => {
    setCompletedLevels(session.completedLevels);
    setJournal(session.journal ?? {});
    setTimestamp(session.timestamp);
    setSavedSession(session);
  }, []);

  return {
    savedSession,
    completedLevels,
    currentHP,
    isVictory,
    timestamp,
    journal,
    saveSession,
    completeLevel,
    clearSession,
    restoreSession,
  };
}
