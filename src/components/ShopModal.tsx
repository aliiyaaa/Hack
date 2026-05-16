import { useEffect } from 'react';
import styles from './ShopModal.module.css';

interface ShopItem {
  id: string;
  name: string;
  price: number;
  type: 'frame' | 'shield' | 'booster';
  icon: string;
  description: string;
}

const SHOP_ITEMS: ShopItem[] = [
  { id: 'frame_gold',   name: 'Золотая рамка',  price: 100, type: 'frame',   icon: '✨', description: 'Редкая золотая граница аватара' },
  { id: 'frame_fire',   name: 'Огненная рамка', price: 150, type: 'frame',   icon: '🔥', description: 'Для тех, кто горит изнутри' },
  { id: 'frame_cosmic', name: 'Космическая',    price: 200, type: 'frame',   icon: '🌌', description: 'За пределами возможного' },
  { id: 'frame_void',   name: 'Пустота',        price: 300, type: 'frame',   icon: '☯',  description: 'Тишина как оружие' },
  { id: 'shield',       name: 'Щит стрика',     price: 80,  type: 'shield',  icon: '🛡', description: 'Защитит стрик от одного пропуска' },
  { id: 'booster',      name: 'Буст ×2 XP',     price: 120, type: 'booster', icon: '⚡', description: 'Удвоит XP за следующий квест' },
];

interface ShopModalProps {
  totalXP: number;
  owned: string[];
  activeFrame: string | null;
  onBuy: (id: string) => void;
  onEquip: (id: string | null) => void;
  isOwned: (id: string) => boolean;
  onClose: () => void;
}

export default function ShopModal({
  totalXP,
  activeFrame,
  onBuy,
  onEquip,
  isOwned,
  onClose,
}: ShopModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const frames = SHOP_ITEMS.filter(i => i.type === 'frame');
  const consumables = SHOP_ITEMS.filter(i => i.type === 'shield' || i.type === 'booster');

  const renderFrameButton = (item: ShopItem) => {
    if (isOwned(item.id)) {
      if (activeFrame === item.id) {
        return (
          <button className={`${styles.actionBtn} ${styles.equipped}`} onClick={() => onEquip(null)}>
            [ СНЯТЬ ]
          </button>
        );
      }
      return (
        <button className={styles.actionBtn} onClick={() => onEquip(item.id)}>
          [ НАДЕТЬ ]
        </button>
      );
    }
    const canAfford = totalXP >= item.price;
    return (
      <button
        className={styles.actionBtn}
        onClick={() => canAfford && onBuy(item.id)}
        disabled={!canAfford}
        style={{ opacity: canAfford ? 1 : 0.4 }}
      >
        [ КУПИТЬ ]
      </button>
    );
  };

  const renderConsumableButton = (item: ShopItem) => {
    if (isOwned(item.id)) {
      return <span className={styles.activeLabel}>[ АКТИВЕН ]</span>;
    }
    const canAfford = totalXP >= item.price;
    return (
      <button
        className={styles.actionBtn}
        onClick={() => canAfford && onBuy(item.id)}
        disabled={!canAfford}
        style={{ opacity: canAfford ? 1 : 0.4 }}
      >
        [ КУПИТЬ ]
      </button>
    );
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <span className={styles.title}>МАГАЗИН // MIRROR</span>
          <div className={styles.headerRight}>
            <span className={styles.xpBadge}>[ {totalXP} XP ]</span>
            <button className={styles.closeBtn} onClick={onClose}>✕</button>
          </div>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionTitle}>// РАМКИ АВАТАРА</div>
          <div className={styles.itemList}>
            {frames.map(item => (
              <div key={item.id} className={`${styles.card} ${isOwned(item.id) ? styles.owned : ''}`}>
                <span className={styles.itemIcon}>{item.icon}</span>
                <div className={styles.itemInfo}>
                  <span className={styles.itemName}>{item.name}</span>
                  <span className={styles.itemDesc}>{item.description}</span>
                </div>
                <div className={styles.itemRight}>
                  {!isOwned(item.id) && (
                    <span className={styles.price}>{item.price} XP</span>
                  )}
                  {renderFrameButton(item)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionTitle}>// РАСХОДНИКИ</div>
          <div className={styles.itemList}>
            {consumables.map(item => (
              <div key={item.id} className={`${styles.card} ${isOwned(item.id) ? styles.owned : ''}`}>
                <span className={styles.itemIcon}>{item.icon}</span>
                <div className={styles.itemInfo}>
                  <span className={styles.itemName}>{item.name}</span>
                  <span className={styles.itemDesc}>{item.description}</span>
                </div>
                <div className={styles.itemRight}>
                  {!isOwned(item.id) && (
                    <span className={styles.price}>{item.price} XP</span>
                  )}
                  {renderConsumableButton(item)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
