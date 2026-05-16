import { useEffect, useState } from 'react';
import type { ArchetypeResponse } from '../types';
import { ARCHETYPE_IMAGES } from '../config/archetypes';
import styles from './ArchetypeScene.module.css';

interface ArchetypeSceneProps {
  archetype: ArchetypeResponse;
  onNext: () => void;
}

export default function ArchetypeScene({ archetype, onNext }: ArchetypeSceneProps) {
  const [show, setShow] = useState(false);
  const imageUrl = ARCHETYPE_IMAGES[archetype.archetype_id];

  useEffect(() => {
    const t = setTimeout(() => setShow(true), 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className={`${styles.scene} ${show ? styles.show : ''}`}>
      <div className={styles.scanLine} />

      <div className={styles.split}>
        {/* ── LEFT: dossier ── */}
        <div className={styles.left}>
          <header className={styles.tag} style={{ '--d': '0ms' } as React.CSSProperties}>
            <span className={styles.tagDot} />
            Диагноз поставлен
            <span className={styles.tagId}>{archetype.archetype_id.replace(/_/g, '-').toUpperCase()}</span>
          </header>

          <h2 className={styles.name} style={{ '--d': '100ms' } as React.CSSProperties}>
            {archetype.archetype_name}
          </h2>

          <div className={styles.separator} style={{ '--d': '260ms' } as React.CSSProperties} />

          {[
            { label: 'Суперсила', value: archetype.superpower, cls: styles.rowPower },
            { label: 'Слабость',  value: archetype.weakness,   cls: styles.rowWeak  },
            { label: 'Блок',      value: archetype.core_block,  cls: styles.rowBlock },
          ].map(({ label, value, cls }, i) => (
            <div
              key={label}
              className={`${styles.dataRow} ${cls}`}
              style={{ '--d': `${340 + i * 80}ms` } as React.CSSProperties}
            >
              <span className={styles.dataLabel}>{label}</span>
              <span className={styles.dataVal}>{value}</span>
            </div>
          ))}

          <blockquote
            className={styles.pattern}
            style={{ '--d': '640ms' } as React.CSSProperties}
          >
            <span className={styles.patternLabel}>// твой паттерн</span>
            <span className={styles.patternText}>{archetype.user_pattern}</span>
          </blockquote>

          <p className={styles.reason} style={{ '--d': '780ms' } as React.CSSProperties}>
            {archetype.match_reason}
          </p>

          <button
            className={styles.cta}
            style={{ '--d': '940ms' } as React.CSSProperties}
            onClick={onNext}
          >
            Встреть своего врага
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>

        {/* ── RIGHT: atmosphere ── */}
        <div className={styles.right}>
          <span className={styles.nameMark} aria-hidden>{archetype.archetype_name}</span>
          <div className={styles.visual} style={{ '--d': '200ms' } as React.CSSProperties}>
            {imageUrl
              ? <img src={imageUrl} alt={archetype.archetype_name} className={styles.image} />
              : <span className={styles.emoji}>{archetype.emoji}</span>
            }
          </div>
        </div>
      </div>
    </div>
  );
}
