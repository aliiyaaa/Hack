import { useEffect } from 'react';
import styles from './AvatarPicker.module.css';

const EMOJIS = [
  '🧠','⚡','🔥','💎','👻','🌙',
  '🦋','🐺','🦅','🐉','🌊','🌟',
  '🎭','⚔','🛡','🔮','🚀','🎯',
  '💀','🌌','🌸','🍀','🦊','🐦',
];

interface AvatarPickerProps {
  currentEmoji?: string;
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

export default function AvatarPicker({ currentEmoji, onSelect, onClose }: AvatarPickerProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleSelect = (emoji: string) => {
    onSelect(emoji);
    onClose();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <span className={styles.title}>// ВЫБЕРИ АВАТАР</span>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>
        <div className={styles.grid}>
          {EMOJIS.map(emoji => (
            <button
              key={emoji}
              className={`${styles.cell} ${currentEmoji === emoji ? styles.active : ''}`}
              onClick={() => handleSelect(emoji)}
              title={emoji}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
