import { useEffect, useRef } from 'react';
import type { ArchetypeResponse } from '../types';
import { ARCHETYPE_IMAGES } from '../config/archetypes';
import styles from './ArchetypeCard.module.css';

interface ArchetypeCardProps {
  data: ArchetypeResponse;
}

export default function ArchetypeCard({ data }: ArchetypeCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imageUrl = ARCHETYPE_IMAGES[data.archetype_id];

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.querySelectorAll<HTMLElement>('[data-reveal]').forEach(n => n.classList.add(styles.in));
    });
  }, []);

  return (
    <div ref={rootRef} className={styles.root}>
      <div className={styles.tag} data-reveal>Этап 01 · диагноз</div>

      <div className={styles.grid}>
        <div className={`${styles.visualWrap} ${styles.reveal}`} data-reveal>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={data.archetype_name}
              className={styles.image}
              loading="lazy"
            />
          ) : (
            <div className={styles.emoji}>{data.emoji}</div>
          )}
          <div className={styles.archetypeIdBadge}>{data.archetype_id.replace(/_/g, ' ')}</div>
        </div>

        <div className={styles.info}>
          <div
            className={`${styles.archetypeLabel} ${styles.reveal}`}
            data-reveal
            style={{ '--d': '200ms' } as React.CSSProperties}
          >
            Твой архетип
          </div>
          <h2
            className={`${styles.name} ${styles.reveal}`}
            data-reveal
            style={{ '--d': '350ms' } as React.CSSProperties}
          >
            {data.archetype_name}
          </h2>

          <div
            className={`${styles.stats} ${styles.reveal}`}
            data-reveal
            style={{ '--d': '500ms' } as React.CSSProperties}
          >
            <div className={styles.stat}>
              <div className={`${styles.statLabel} ${styles.power}`}><span className={styles.dot} />Суперсила</div>
              <div className={styles.statVal}>{data.superpower}</div>
            </div>
            <div className={styles.stat}>
              <div className={`${styles.statLabel} ${styles.weak}`}><span className={styles.dot} />Слабость</div>
              <div className={styles.statVal}>{data.weakness}</div>
            </div>
            <div className={styles.stat}>
              <div className={`${styles.statLabel} ${styles.block}`}><span className={styles.dot} />Блок</div>
              <div className={styles.statVal}>{data.core_block}</div>
            </div>
          </div>
        </div>
      </div>

      <div
        className={`${styles.quote} ${styles.reveal}`}
        data-reveal
        style={{ '--d': '700ms' } as React.CSSProperties}
      >
        <p className={styles.quoteText}>{data.match_reason}</p>
        <div className={styles.quoteFrom}>— Зеркало</div>
      </div>

      <div
        className={`${styles.pattern} ${styles.reveal}`}
        data-reveal
        style={{ '--d': '900ms' } as React.CSSProperties}
      >
        <span className={styles.patternLabel}>Твой паттерн</span>
        <span className={styles.patternText}>{data.user_pattern}</span>
      </div>
    </div>
  );
}
