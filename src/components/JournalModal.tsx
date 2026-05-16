import { useState } from 'react';
import styles from './JournalModal.module.css';

interface JournalModalProps {
  levelTitle: string;
  onSave: (note: string) => void;
  onSkip: () => void;
}

export default function JournalModal({ levelTitle, onSave, onSkip }: JournalModalProps) {
  const [note, setNote] = useState('');

  return (
    <div className={styles.backdrop} onClick={(e) => { if (e.target === e.currentTarget) onSkip(); }}>
      <div className={styles.modal}>
        <div className={styles.label}>Что ты сделал?</div>
        <div className={styles.levelHint}>{levelTitle}</div>
        <textarea
          className={styles.textarea}
          placeholder="Одно предложение — что конкретно получилось…"
          value={note}
          onChange={e => setNote(e.target.value)}
          rows={3}
          autoFocus
          onKeyDown={e => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              onSave(note.trim());
            }
          }}
        />
        <div className={styles.actions}>
          <button className={styles.skipBtn} onClick={onSkip}>Пропустить</button>
          <button className={styles.saveBtn} onClick={() => onSave(note.trim())}>
            Сохранить ✓
          </button>
        </div>
      </div>
    </div>
  );
}
