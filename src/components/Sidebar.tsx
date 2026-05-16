import { useState } from 'react';
import Mirror from './Mirror';
import LeaderboardModal from './LeaderboardModal';
import type { ArchetypeResponse, QuestResponse } from '../types';
import type { BadgeId } from '../hooks/useStreak';
import { BADGES } from '../hooks/useStreak';
import { ARCHETYPE_IMAGES } from '../config/archetypes';
import styles from './Sidebar.module.css';

interface SidebarProps {
  archetype: ArchetypeResponse;
  quest: QuestResponse;
  completedLevels: number[];
  currentHP: number;
  timestamp: number;
  liveTaunt: string;
  nickname: string;
  totalXP: number;
  earnedBadges: BadgeId[];
  streak: number;
  onNewAnalysis: () => void;
  onOpenChat: () => void;
}

export default function Sidebar({
  archetype, quest, completedLevels, currentHP, timestamp, liveTaunt,
  nickname, totalXP, earnedBadges, streak,
  onNewAnalysis, onOpenChat,
}: SidebarProps) {
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const hpPct  = Math.max(0, (currentHP / quest.boss.hp) * 100);
  const maxXP  = quest.levels.reduce((s, l) => s + l.damage, 0);
  const xpPct  = Math.min(100, (totalXP / maxXP) * 100);
  const date   = timestamp
    ? new Date(timestamp).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
    : '';
  const total  = quest.levels.length;

  return (
    <>
      <aside className={styles.sidebar}>
        <div className={styles.mirrorWrap}>
          <Mirror phase="idle" size="small" />
        </div>

        {/* player name + date */}
        <div className={styles.playerRow}>
          <div className={styles.playerName}>{nickname}</div>
          {date && <div className={styles.dateBadge}>{date}</div>}
        </div>

        {/* archetype card */}
        <div className={styles.archetype}>
          <div className={styles.archetypeEmoji}>
            {ARCHETYPE_IMAGES[archetype.archetype_id]
              ? <img src={ARCHETYPE_IMAGES[archetype.archetype_id]} alt={archetype.archetype_name} className={styles.archetypeImg} />
              : archetype.emoji}
          </div>
          <div className={styles.archetypeName}>{archetype.archetype_name}</div>
          <div className={styles.archetypePattern}>{archetype.user_pattern}</div>
        </div>

        {/* HUD: HP + XP */}
        <div className={styles.progress}>
          {/* Boss HP */}
          <div className={styles.progressHead}>
            <span>HP Босса</span>
            <span className={styles.progressHPVal}>{currentHP} / {quest.boss.hp}</span>
          </div>
          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={{ width: `${hpPct}%` }} />
          </div>

          <div className={styles.levelDots}>
            {Array.from({ length: total }, (_, i) => {
              const done    = completedLevels.includes(i);
              const current = !done && (i === 0 || completedLevels.includes(i - 1)) && completedLevels.length < total;
              return (
                <div
                  key={i}
                  className={`${styles.levelDot} ${done ? styles.levelDotDone : current ? styles.levelDotCurrent : ''}`}
                />
              );
            })}
          </div>

          <div className={styles.levelsCounter}>
            <span className={styles.levelsNum}>{completedLevels.length}</span>
            <span> / {total} уровней</span>
          </div>

          {/* divider */}
          <div className={styles.divider} />

          {/* Player XP */}
          <div className={styles.progressHead}>
            <span>Опыт · XP</span>
            <span className={styles.xpVal}>{totalXP} / {maxXP}</span>
          </div>
          <div className={styles.xpBar}>
            <div className={styles.xpFill} style={{ width: `${xpPct}%` }} />
          </div>
        </div>

        {/* Achievements */}
        <div className={styles.badges}>
          <div className={styles.badgesLabel}>// достижения</div>
          <div className={styles.badgeRow}>
            {BADGES.map(b => {
              const earned = earnedBadges.includes(b.id);
              return (
                <div
                  key={b.id}
                  className={`${styles.badge} ${earned ? styles.badgeEarned : styles.badgeLocked}`}
                  title={earned ? b.label : b.hint}
                >
                  <div className={styles.badgeIcon}>{b.icon}</div>
                  <div className={styles.badgeName}>{b.label}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Streak */}
        {streak > 0 && (
          <div className={styles.streak}>
            <span className={styles.streakFire}>🔥</span>
            <span className={styles.streakCount}>{streak}</span>
            <span className={styles.streakLabel}>
              {streak === 1 ? 'день подряд' : streak < 5 ? 'дня подряд' : 'дней подряд'}
            </span>
          </div>
        )}

        {/* Boss taunt */}
        <div className={styles.bossTaunt}>
          <span className={styles.bossTauntLabel}>// босс говорит</span>
          <blockquote className={styles.bossTauntText} key={liveTaunt}>
            {liveTaunt}
          </blockquote>
        </div>

        <button className={styles.chatBtn} onClick={onOpenChat}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path d="M1 1h11v8H7.5L5 12V9H1V1z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
          </svg>
          Чат с MIRROR
        </button>

        <button className={styles.leaderBtn} onClick={() => setShowLeaderboard(true)}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <rect x="1" y="7" width="3" height="5" stroke="currentColor" strokeWidth="1.3"/>
            <rect x="5" y="4" width="3" height="8" stroke="currentColor" strokeWidth="1.3"/>
            <rect x="9" y="1" width="3" height="11" stroke="currentColor" strokeWidth="1.3"/>
          </svg>
          Лидерборд
        </button>

        <button className={styles.newBtn} onClick={onNewAnalysis}>
          ← Новый анализ
        </button>
      </aside>

      {showLeaderboard && (
        <LeaderboardModal
          nickname={nickname}
          totalXP={totalXP}
          onClose={() => setShowLeaderboard(false)}
        />
      )}
    </>
  );
}
