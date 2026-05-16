import { useState, useCallback } from 'react';

const KEY = 'mirror_shop_v1';

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  price: number;
  type: 'frame' | 'shield' | 'booster';
  icon: string;
}

export interface ShopState {
  owned: string[];
  activeFrame: string | null;
  shieldCount: number;
  boosterActive: boolean;
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'frame_gold',   name: 'Золотая рамка',  description: 'Редкая золотая граница аватара',       price: 100, type: 'frame',   icon: '✨' },
  { id: 'frame_fire',   name: 'Огненная рамка', description: 'Для тех, кто горит изнутри',            price: 150, type: 'frame',   icon: '🔥' },
  { id: 'frame_cosmic', name: 'Космическая',    description: 'За пределами возможного',               price: 200, type: 'frame',   icon: '🌌' },
  { id: 'frame_void',   name: 'Пустота',        description: 'Тишина как оружие',                     price: 300, type: 'frame',   icon: '☯' },
  { id: 'shield',       name: 'Щит стрика',     description: 'Защитит стрик от одного пропуска',      price: 80,  type: 'shield',  icon: '🛡' },
  { id: 'booster',      name: 'Буст ×2 XP',     description: 'Удвоит XP за следующий квест',          price: 120, type: 'booster', icon: '⚡' },
];

export const FRAME_STYLES: Record<string, React.CSSProperties> = {
  frame_gold:   { border: '2px solid #FFD700', boxShadow: '0 0 0 3px #1a1500, 0 0 20px #FFD70055' },
  frame_fire:   { border: '2px solid #FF4500', boxShadow: '0 0 0 3px #1a0500, 0 0 20px #FF450055' },
  frame_cosmic: { border: '2px solid #9B59B6', boxShadow: '0 0 0 3px #0d0014, 0 0 20px #9B59B655' },
  frame_void:   { border: '2px solid rgba(255,255,255,0.12)', boxShadow: '0 0 0 3px #000, 0 0 24px rgba(255,255,255,0.04)' },
};

function load(): ShopState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as ShopState;
  } catch {}
  return { owned: [], activeFrame: null, shieldCount: 0, boosterActive: false };
}

function derive(owned: string[]): Pick<ShopState, 'shieldCount' | 'boosterActive'> {
  return {
    shieldCount: owned.filter(id => id === 'shield').length,
    boosterActive: owned.includes('booster'),
  };
}

function saveState(s: ShopState) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function useShop(spendXP: (amount: number) => boolean) {
  const [state, setState] = useState<ShopState>(load);

  const equipFrame = useCallback((id: string | null) => {
    const current = load();
    if (id !== null && !current.owned.includes(id)) return;
    const updated: ShopState = { ...current, activeFrame: id };
    saveState(updated);
    setState(updated);
  }, []);

  const buyItem = useCallback((id: string) => {
    const current = load();
    if (current.owned.includes(id)) return;
    const item = SHOP_ITEMS.find(i => i.id === id);
    if (!item) return;
    if (!spendXP(item.price)) return;

    const owned = [...current.owned, id];
    const updated: ShopState = {
      ...current,
      owned,
      ...derive(owned),
    };
    saveState(updated);
    setState(updated);

    if (item.type === 'frame') {
      const withFrame: ShopState = { ...updated, activeFrame: id };
      saveState(withFrame);
      setState(withFrame);
    }
  }, [spendXP]);

  const isOwned = useCallback((id: string): boolean => {
    return load().owned.includes(id);
  }, []);

  return {
    owned: state.owned,
    activeFrame: state.activeFrame,
    shieldCount: state.shieldCount,
    boosterActive: state.boosterActive,
    buyItem,
    equipFrame,
    isOwned,
  };
}
