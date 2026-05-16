import { useState, useCallback } from 'react';
import type { HistoryEntry } from '../types';

const HISTORY_KEY = 'mirror_history_v1';
const MAX_ENTRIES = 20;

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as HistoryEntry[];
  } catch {
    return [];
  }
}

export function useHistory() {
  const [entries, setEntries] = useState<HistoryEntry[]>(loadHistory);

  const addEntry = useCallback((entry: HistoryEntry) => {
    setEntries(prev => {
      const deduped = prev.filter(e => e.id !== entry.id);
      const next = [entry, ...deduped].slice(0, MAX_ENTRIES);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { entries, addEntry };
}
