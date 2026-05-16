import { useEffect, useRef, useState } from 'react';
import type { QuestLevel } from '../types';
import styles from './QuestCard.module.css';

interface QuestCardProps {
  level: QuestLevel;
  index: number;
  unlocked: boolean;
  completed: boolean;
  onComplete: () => void;
  journalNote?: string;
}

export default function QuestCard({ level, index, unlocked, completed, onComplete, journalNote }: QuestCardProps) {
  const prevCompleted = useRef(completed);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (completed && !prevCompleted.current) {
      setAnimating(true);
      const t = setTimeout(() => setAnimating(false), 350);
      prevCompleted.current = completed;
      return () => clearTimeout(t);
    }
    prevCompleted.current = completed;
  }, [completed]);

  return (
    <article
      className={`${styles.card} ${completed ? styles.completed : unlocked ? styles.unlocked : styles.locked} ${animating ? styles.completedAnim : ''}`}
      style={{ '--delay': `${index * 120}ms` } as React.CSSProperties}
    >
      <div className={styles.bgNum}>0{index + 1}</div>

      {!unlocked && !completed && <div className={styles.lockOverlay} />}
      {completed && <div className={styles.completedBadge}>✓</div>}

      <div className={styles.num}>
        УР. <b>0{index + 1}</b> / 05
      </div>

      <div className={styles.title}>{level.title}</div>
      <div className={styles.task}>{level.task}</div>

      {level.proof && (
        <div className={styles.proof}>
          <span className={styles.proofLabel}>доказательство</span>
          {level.proof}
        </div>
      )}

      {completed && journalNote && (
        <div className={styles.journalNote}>
          <span className={styles.journalLabel}>заметка</span>
          {journalNote}
        </div>
      )}

      <div className={styles.foot}>
        {completed ? (
          <span className={styles.completedDmg}>✓ -{level.damage} HP</span>
        ) : (
          <span className={styles.damage}>-{level.damage} HP</span>
        )}
        <span className={styles.day}>день {index + 1}</span>
      </div>

      {unlocked && !completed && (
        <button className={styles.completeBtn} onClick={onComplete}>
          Выполнено
        </button>
      )}
    </article>
  );
}
