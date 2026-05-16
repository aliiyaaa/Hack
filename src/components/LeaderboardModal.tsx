import { ARCHETYPE_IMAGES } from '../config/archetypes';
import styles from './LeaderboardModal.module.css';

interface LeaderboardEntry {
  nickname: string;
  xp: number;
  archetypeId: string;
  archetype: string;
  isMe?: boolean;
}

const MOCK_PLAYERS: Omit<LeaderboardEntry, 'isMe'>[] = [
  { nickname: 'Kumar',   xp: 95,  archetypeId: 'perfectionist_ghost', archetype: 'Перфекционист-призрак' },
  { nickname: 'Symbat',  xp: 80,  archetypeId: 'chaotic_sprinter',    archetype: 'Хаотичный спринтер' },
  { nickname: 'Arailym', xp: 75,  archetypeId: 'frozen_genius',       archetype: 'Замороженный гений' },
  { nickname: 'Talgat',  xp: 60,  archetypeId: 'scattered_spark',     archetype: 'Рассеянная искра' },
  { nickname: 'Alibek',  xp: 55,  archetypeId: 'social_mirror',       archetype: 'Социальное зеркало' },
  { nickname: 'Gulnur',  xp: 40,  archetypeId: 'tired_hero',          archetype: 'Усталый герой' },
  { nickname: 'Xeniya',  xp: 35,  archetypeId: 'dreamer_no_legs',     archetype: 'Мечтатель без ног' },
  { nickname: 'Kiko',    xp: 20,  archetypeId: 'invisible_rebel',     archetype: 'Невидимый бунтарь' },
  { nickname: 'test',    xp: 0,   archetypeId: '',                    archetype: 'Новый игрок' },
];

function buildList(nickname: string, totalXP: number): LeaderboardEntry[] {
  const me: LeaderboardEntry = {
    nickname,
    xp: totalXP,
    archetypeId: '',
    archetype: 'Это ты',
    isMe: true,
  };

  const others = MOCK_PLAYERS.filter(p => p.nickname !== nickname);
  const all = [...others, me].sort((a, b) => b.xp - a.xp);
  return all;
}

interface Props {
  nickname: string;
  totalXP: number;
  onClose: () => void;
}

export default function LeaderboardModal({ nickname, totalXP, onClose }: Props) {
  const list = buildList(nickname, totalXP);

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.head}>
          <div>
            <div className={styles.tag}>// лидерборд</div>
          </div>
          <div className={styles.title}>Таблица игроков</div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Закрыть">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className={styles.list}>
          {list.map((entry, i) => {
            const rank = i + 1;
            const isTop3 = rank <= 3;
            const imgSrc = ARCHETYPE_IMAGES[entry.archetypeId];
            return (
              <div key={entry.nickname} className={`${styles.row} ${entry.isMe ? styles.rowMe : ''}`}>
                <div className={`${styles.rank} ${isTop3 ? styles.rankTop : ''}`}>
                  {rank === 1 ? '◆' : rank === 2 ? '◈' : rank === 3 ? '⚔' : `#${rank}`}
                </div>
                <div className={styles.avatarWrap}>
                  {imgSrc
                    ? <img src={imgSrc} alt={entry.archetype} className={styles.avatarImg} />
                    : <div className={styles.avatarInitial}>{entry.nickname[0]}</div>
                  }
                </div>
                <div className={styles.info}>
                  <div className={`${styles.name} ${entry.isMe ? styles.nameMe : ''}`}>
                    {entry.nickname}{entry.isMe ? ' ← ты' : ''}
                  </div>
                  <div className={styles.archetype}>{entry.archetype}</div>
                </div>
                <div className={`${styles.xp} ${entry.xp === 0 ? styles.xpFaint : ''}`}>
                  {entry.xp} XP
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
