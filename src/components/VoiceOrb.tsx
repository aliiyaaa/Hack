import styles from './VoiceOrb.module.css';

export type OrbState = 'idle' | 'recording' | 'processing' | 'speaking';

interface VoiceOrbProps {
  state: OrbState;
  onClick: () => void;
  disabled?: boolean;
}

export default function VoiceOrb({ state, onClick, disabled }: VoiceOrbProps) {
  const label =
    state === 'recording'  ? 'Слушаю…' :
    state === 'processing' ? 'Обработка…' :
    state === 'speaking'   ? 'Говорит…' : 'Нажми, чтобы говорить';

  return (
    <div className={styles.wrap}>
      <button
        className={`${styles.orb} ${styles[state]}`}
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
      >
        <span className={styles.ring1} />
        <span className={styles.ring2} />
        <span className={styles.ring3} />
        <span className={styles.core}>
          {state === 'processing' && <span className={styles.spinner} />}
        </span>
      </button>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
