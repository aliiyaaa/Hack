import type { HistoryEntry } from '../types';
import { ARCHETYPE_IMAGES } from '../config/archetypes';
import styles from './HistoryTimeline.module.css';

interface Props {
  entries: HistoryEntry[];
}

export default function HistoryTimeline({ entries }: Props) {
  if (entries.length === 0) return null;

  return (
    <div className={styles.wrap}>
      <div className={styles.label}>// история архетипов</div>
      <div className={styles.list}>
        {entries.map((e, i) => {
          const date = new Date(e.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
          return (
            <div key={e.id} className={styles.entry} style={{ '--i': i } as React.CSSProperties}>
              <div className={styles.connector}>
                <div className={styles.dot} />
                {i < entries.length - 1 && <div className={styles.line} />}
              </div>
              <div className={styles.card}>
                <div className={styles.cardTop}>
                  {ARCHETYPE_IMAGES[e.archetypeId]
                    ? <img src={ARCHETYPE_IMAGES[e.archetypeId]} alt={e.archetypeName} className={styles.archetypeImg} />
                    : <span className={styles.emoji}>{e.emoji}</span>
                  }
                  <div className={styles.info}>
                    <span className={styles.name}>{e.archetypeName}</span>
                    <span className={styles.evolved}>→ {e.evolvedName}</span>
                  </div>
                  <span className={styles.date}>{date}</span>
                </div>
                {e.transformation && (
                  <div className={styles.transformation}>{e.transformation}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
