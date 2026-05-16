import { useEffect, useState } from 'react';
import type { QuestBoss } from '../types';
import styles from './BossScene.module.css';

interface BossSceneProps {
  boss: QuestBoss;
  onNext: () => void;
}

export default function BossScene({ boss, onNext }: BossSceneProps) {
  const [show, setShow] = useState(false);
  const [hpVisible, setHpVisible] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setShow(true), 80);
    const t2 = setTimeout(() => setHpVisible(true), 800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div className={`${styles.scene} ${show ? styles.show : ''}`}>
      <div className={styles.inner}>
        <div className={styles.tag} style={{ '--d': '0ms' } as React.CSSProperties}>
          Внутренний враг идентифицирован
        </div>

        <div className={styles.nameWrap} style={{ '--d': '150ms' } as React.CSSProperties}>
          <h2 className={styles.bossName}>{boss.name}</h2>
          <p className={styles.bossTitle}>{boss.title}</p>
        </div>

        <div className={styles.hpBlock} style={{ '--d': '300ms' } as React.CSSProperties}>
          <div className={styles.hpMeta}>
            <span>HP</span>
            <b>{boss.hp} / {boss.hp}</b>
          </div>
          <div className={styles.hpBar}>
            <div
              className={styles.hpFill}
              style={{ width: hpVisible ? '100%' : '0%' }}
            />
            <div className={styles.hpTicks} />
          </div>
        </div>

        <blockquote className={styles.taunt} style={{ '--d': '500ms' } as React.CSSProperties}>
          <span className={styles.tauntMark}>&#10078;</span>
          {boss.taunt}
        </blockquote>

        <button
          className={styles.cta}
          style={{ '--d': '700ms' } as React.CSSProperties}
          onClick={onNext}
        >
          Принять бой
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
