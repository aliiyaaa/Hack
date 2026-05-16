import { useDailyChallenge } from '../hooks/useDailyChallenge';
import styles from './DailyChallenge.module.css';

interface Props {
  onComplete: (xp: number) => void;
}

export default function DailyChallenge({ onComplete }: Props) {
  const { challenge, completed, complete } = useDailyChallenge(onComplete);

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.label}>// вызов дня</span>
        <span className={styles.xpBadge}>{challenge.xp} XP</span>
      </div>
      <p className={styles.text}>{challenge.text}</p>
      <button
        className={completed ? styles.btnDone : styles.btn}
        onClick={complete}
        disabled={completed}
      >
        {completed ? `✓ Сделано · +${challenge.xp} XP` : 'Выполнено'}
      </button>
    </div>
  );
}
