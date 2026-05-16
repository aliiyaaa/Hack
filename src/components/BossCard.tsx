import { useEffect, useRef, useState } from 'react';
import type { QuestBoss } from '../types';
import styles from './BossCard.module.css';

interface BossCardProps {
  boss: QuestBoss;
  evolvedArchetype: { name: string; description: string };
  currentHP: number;
  compact?: boolean;
}

export default function BossCard({ boss, evolvedArchetype, currentHP, compact }: BossCardProps) {
  const fillRef = useRef<HTMLDivElement>(null);
  const prevHP = useRef(boss.hp);
  const [shaking, setShaking] = useState(false);
  const [flashing, setFlashing] = useState(false);

  const hpPct = Math.max(0, (currentHP / boss.hp) * 100);
  const defeated = currentHP <= 0;

  useEffect(() => {
    const fill = fillRef.current;
    if (!fill) return;
    fill.style.width = '0%';
    const t = setTimeout(() => { fill.style.width = `${hpPct}%`; }, 700);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const fill = fillRef.current;
    if (!fill) return;
    if (currentHP !== prevHP.current && currentHP < prevHP.current) {
      fill.style.width = `${hpPct}%`;
      if (currentHP > 0) {
        setShaking(true);
        setFlashing(true);
        const t1 = setTimeout(() => setShaking(false), 420);
        const t2 = setTimeout(() => setFlashing(false), 320);
        prevHP.current = currentHP;
        return () => { clearTimeout(t1); clearTimeout(t2); };
      }
      prevHP.current = currentHP;
    }
  }, [currentHP, hpPct]);

  return (
    <div className={`${styles.boss} ${defeated ? styles.defeated : ''} ${shaking ? styles.shake : ''} ${compact ? styles.compact : ''}`}>
      {flashing && <div className={styles.hitFlash} />}

      <div className={styles.hpSection}>
        <div className={styles.hpMeta}>
          <div className={styles.bossTag}>
            {defeated ? (
              <><span className={styles.tagDot} />✓ ПОВЕРЖЕН</>
            ) : (
              <><span className={styles.tagDot} />Финальный босс · ур. 06</>
            )}
          </div>
          <b className={`${styles.hpVal} ${defeated ? styles.depleted : ''}`}>
            {currentHP} / {boss.hp}
          </b>
        </div>
        <div className={styles.hpBar}>
          <div ref={fillRef} className={`${styles.hpFill} ${defeated ? styles.hpDepleted : ''}`} />
          <div className={styles.hpTicks} />
          <div className={styles.hpShine} />
        </div>
      </div>

      <div className={styles.grid}>
        <div className={styles.left}>
          <h3 className={`${styles.bossName} ${defeated ? styles.strikethrough : ''}`}>{boss.name}</h3>
          <p className={styles.bossTitle}>{boss.title}</p>

          {!defeated ? (
            <blockquote className={styles.taunt}>
              <span className={styles.tauntMark}>❝</span>
              {boss.taunt}
            </blockquote>
          ) : (
            <div className={styles.defeatedMsg}>Ты победил внутреннего врага.</div>
          )}
        </div>

        <div className={styles.right}>
          <div className={styles.evolved}>
            <div className={styles.evolvedLabel}>После победы ты станешь</div>
            <div className={styles.evolvedName}>{evolvedArchetype.name}</div>
            <div className={styles.evolvedDesc}>{evolvedArchetype.description}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
