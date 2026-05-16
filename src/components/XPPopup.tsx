import { useEffect, useState } from 'react';
import type { BadgeDef } from '../hooks/useStreak';
import styles from './XPPopup.module.css';

interface PopupItem {
  id: number;
  xp: number;
  badge?: BadgeDef;
}

interface Props {
  item: PopupItem | null;
}

export default function XPPopup({ item }: Props) {
  const [visible, setVisible] = useState<PopupItem | null>(null);

  useEffect(() => {
    if (!item) return;
    setVisible(item);
    const t = setTimeout(() => setVisible(null), 3200);
    return () => clearTimeout(t);
  }, [item]);

  if (!visible) return null;

  const hasBadge = !!visible.badge;
  const hasXP = visible.xp > 0;

  return (
    <div className={styles.wrap}>
      <div
        className={`${styles.pill} ${hasBadge ? styles.pillBadge : ''}`}
        key={visible.id}
      >
        {hasXP && <div className={styles.xp}>+{visible.xp} XP</div>}
        {hasBadge && (
          <div className={styles.badgeBlock}>
            <div className={styles.badgeKicker}>// Новое достижение</div>
            <div className={styles.badgeIcon}>{visible.badge!.icon}</div>
            <div className={styles.badgeLabel}>{visible.badge!.label}</div>
            <div className={styles.badgeHint}>{visible.badge!.hint}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export type { PopupItem };
