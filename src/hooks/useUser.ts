import { useState, useCallback } from 'react';

const KEY = 'mirror_user_v1';

export interface UserProfile {
  nickname: string;
  createdAt: number;
  avatarEmoji?: string;
}

function load(): UserProfile | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function useUser() {
  const [user, setUser] = useState<UserProfile | null>(load);

  const setNickname = useCallback((nickname: string) => {
    const profile: UserProfile = { nickname: nickname.trim(), createdAt: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(profile));
    setUser(profile);
  }, []);

  const clearUser = useCallback(() => {
    localStorage.removeItem(KEY);
    setUser(null);
  }, []);

  const updateAvatar = useCallback((emoji: string) => {
    const current = load();
    if (!current) return;
    const updated: UserProfile = { ...current, avatarEmoji: emoji };
    localStorage.setItem(KEY, JSON.stringify(updated));
    setUser(updated);
  }, []);

  return { user, setNickname, clearUser, updateAvatar };
}
