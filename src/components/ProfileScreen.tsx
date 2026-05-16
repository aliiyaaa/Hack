import { useState } from 'react';
import { useHistory } from '../hooks/useHistory';
import { useStreak, BADGES } from '../hooks/useStreak';
import type { UserProfile } from '../hooks/useUser';
import { FRAME_STYLES } from '../hooks/useShop';
import { ARCHETYPE_IMAGES } from '../config/archetypes';
import styles from './ProfileScreen.module.css';
import AvatarPicker from './AvatarPicker';
import ShopModal from './ShopModal';

interface Props {
  user: UserProfile;
  onBack: () => void;
  onLogout: () => void;
  totalXP: number;
  onSpendXP: (n: number) => boolean;
  owned: string[];
  activeFrame: string | null;
  onBuyItem: (id: string) => void;
  onEquipFrame: (id: string | null) => void;
  isOwned: (id: string) => boolean;
  onUpdateAvatar: (emoji: string) => void;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('ru-RU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatDateShort(ts: number): string {
  return new Date(ts).toISOString().slice(0, 10).replace(/-/g, '.');
}

const XP_PER_LEVEL = 100;
function xpLevel(xp: number) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const progress = (xp % XP_PER_LEVEL) / XP_PER_LEVEL;
  return { level, progress };
}

const BADGE_RARITY: Record<string, 'common' | 'rare' | 'epic' | 'legendary'> = {
  first_step:    'common',
  halfway:       'common',
  victor:        'rare',
  streak_3:      'rare',
  streak_7:      'epic',
  quests_3:      'rare',
  quests_5:      'epic',
  chat_10:       'common',
  perfectionist: 'legendary',
};

const WEEK_DAYS = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС'];

export default function ProfileScreen({
  user, onBack, onLogout,
  totalXP, owned, activeFrame,
  onBuyItem, onEquipFrame, isOwned, onUpdateAvatar,
}: Props) {
  const { entries } = useHistory();
  const { streak, earnedBadges } = useStreak();
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const { level, progress } = xpLevel(totalXP);

  // streak week dots: last 7 days
  const today = new Date();
  const weekActive = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    // heuristic: mark active if within streak window
    return i >= 7 - streak;
  });

  const unlockedCount = earnedBadges.length;

  return (
    <div className={styles.root}>
      {/* bg grid */}
      <div className={styles.bgGrid} aria-hidden />
      <div className={styles.bgNoise} aria-hidden />
      <div className={styles.bgGradient} aria-hidden />

      {/* ── header bar ── */}
      <header className={styles.topBar}>
        <button className={styles.back} onClick={onBack}>
          <span className={styles.backArrow}>←</span>
          <span className={styles.backLabel}>НАЗАД</span>
        </button>

        <div className={styles.logoWrap}>
          <span className={styles.logoDot} aria-hidden />
          <span className={styles.logoText}>MIRROR</span>
          <span className={styles.logoVer}>// v0.1</span>
        </div>

        <div className={styles.sessionBar}>
          <div className={styles.sessionSegments}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={`${styles.segment} ${i < Math.min(entries.length, 5) ? styles.segmentActive : ''}`}
              />
            ))}
          </div>
          <span className={styles.sessionCount}>{Math.min(entries.length, 5)} / 5</span>
        </div>
      </header>

      <div className={styles.headerSep} aria-hidden />

      {/* ── hero ── */}
      <section className={styles.hero}>
        <div className={styles.heroCornerTL} aria-hidden>⌐</div>
        <div className={styles.heroCornerTR} aria-hidden>¬</div>
        <div className={styles.heroCornerBL} aria-hidden>L</div>
        <div className={styles.heroCornerBR} aria-hidden>⌐</div>

        <div
          className={styles.avatarWrap}
          style={activeFrame && FRAME_STYLES[activeFrame] ? FRAME_STYLES[activeFrame] : undefined}
          onClick={() => setAvatarPickerOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={e => e.key === 'Enter' && setAvatarPickerOpen(true)}
        >
          <div className={styles.avatarLayer3}>{user.avatarEmoji ?? user.nickname[0].toUpperCase()}</div>
          <div className={styles.avatarLayer2}>{user.avatarEmoji ?? user.nickname[0].toUpperCase()}</div>
          <div className={styles.avatarLayer1}>{user.avatarEmoji ?? user.nickname[0].toUpperCase()}</div>
        </div>
        <div
          className={styles.avatarChangeHint}
          onClick={() => setAvatarPickerOpen(true)}
        >
          [ СМЕНИТЬ АВАТАР ]
        </div>

        <h1 className={styles.nickname}>{user.nickname}</h1>
        <div className={styles.initLine}>
          <span className={styles.initPrefix}>[ INITIALIZED // </span>
          {formatDateShort(user.createdAt)}
          <span className={styles.initPrefix}> ]</span>
          <span className={styles.cursor}>_</span>
        </div>
      </section>

      {/* ── stat cards ── */}
      <div className={styles.stats}>
        {/* XP */}
        <div className={`${styles.statCard} ${styles.statCardXP}`}>
          <div className={styles.statIcon}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </div>
          <div className={styles.statVal}>{totalXP}</div>
          <div className={styles.statLabel}>ВСЕГО XP</div>
          <div className={styles.xpBar}>
            <div className={styles.xpBarTrack}>
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  className={`${styles.xpTick} ${i / 10 < progress ? styles.xpTickFilled : ''}`}
                />
              ))}
            </div>
            <div className={styles.xpLevelLabel}>LVL {String(level).padStart(2, '0')} → {String(level + 1).padStart(2, '0')}</div>
          </div>
        </div>

        {/* Quests */}
        <div className={`${styles.statCard} ${styles.statCardQuests}`}>
          <div className={styles.statIcon}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
            </svg>
          </div>
          <div className={styles.statVal}>{entries.length}</div>
          <div className={styles.statLabel}>КВЕСТОВ</div>
          <div className={styles.questDots}>
            {Array.from({ length: 9 }).map((_, i) => (
              <div
                key={i}
                className={`${styles.questDot} ${i < entries.length ? styles.questDotFilled : ''}`}
              />
            ))}
          </div>
        </div>

        {/* Streak */}
        <div className={`${styles.statCard} ${styles.statCardStreak}`}>
          <div className={styles.statIcon}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M13 2L4.5 13H11L10 22l8.5-11H13L13 2z" />
            </svg>
          </div>
          <div className={styles.statVal}>{streak}</div>
          <div className={styles.statLabel}>СТРИК</div>
          <div className={styles.weekRow}>
            {WEEK_DAYS.map((day, i) => (
              <div key={day} className={styles.weekDay}>
                <div className={`${styles.weekDot} ${weekActive[i] ? styles.weekDotActive : ''}`} />
                <span className={styles.weekLabel}>{day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── achievements ── */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionLabel}>// ДОСТИЖЕНИЯ</div>
          <div className={styles.sectionCount}>[ {unlockedCount} / {BADGES.length} UNLOCKED ]</div>
        </div>
        <div className={styles.badges}>
          {BADGES.map(badge => {
            const earned = earnedBadges.includes(badge.id);
            const rarity = BADGE_RARITY[badge.id] ?? 'common';
            return (
              <div
                key={badge.id}
                className={`${styles.badge} ${styles[`rarity_${rarity}`]} ${earned ? styles.badgeEarned : styles.badgeLocked}`}
              >
                <div className={styles.rarityBar} />
                <div className={styles.badgeIcon}>{badge.icon}</div>
                <div className={styles.badgeName}>{badge.label}</div>
                <div className={styles.badgeHint}>{badge.hint}</div>
                {earned && <div className={styles.badgeGlow} aria-hidden />}
                <div className={styles.badgeTooltip}>
                  <span className={styles.tooltipRarity}>{rarity.toUpperCase()}</span>
                  <span>{badge.hint}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── quest history ── */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionLabel}>// ИСТОРИЯ КВЕСТОВ</div>
        </div>

        {entries.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyAscii}>{`┌─────────────────────┐\n│  > no_quests.found()│\n│    _                │\n└─────────────────────┘`}</div>
            <div className={styles.emptySubtext}>
              <span className={styles.emptyComment}>// начни первый квест, чтобы записать историю</span>
            </div>
            <button className={styles.emptyBtn} onClick={onBack}>
              [ ВЕРНУТЬСЯ → ]
            </button>
          </div>
        ) : (
          <div className={styles.history}>
            {[...entries].reverse().map((e, idx) => (
              <div
                key={e.id}
                className={styles.historyCard}
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <div className={styles.historyEmoji}>
                  {ARCHETYPE_IMAGES[e.archetypeId]
                    ? <img src={ARCHETYPE_IMAGES[e.archetypeId]} alt={e.archetypeName} className={styles.historyImg} />
                    : e.emoji}
                </div>
                <div className={styles.historyInfo}>
                  <div className={styles.historyTitle}>
                    <span className={styles.archName}>{e.archetypeName}</span>
                    <span className={styles.arrow}> → </span>
                    <span className={styles.evolvedName}>{e.evolvedName}</span>
                  </div>
                  <div className={styles.questTitle}>{e.questTitle}</div>
                  <div className={styles.historyDate}>&gt; {formatDate(e.date)}</div>
                </div>
                <div className={styles.historyIdx}>#{String(entries.length - idx).padStart(3, '0')}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── footer actions ── */}
      {avatarPickerOpen && (
        <AvatarPicker
          currentEmoji={user.avatarEmoji}
          onSelect={(e) => { onUpdateAvatar(e); setAvatarPickerOpen(false); }}
          onClose={() => setAvatarPickerOpen(false)}
        />
      )}
      {shopOpen && (
        <ShopModal
          totalXP={totalXP}
          owned={owned}
          activeFrame={activeFrame}
          onBuy={onBuyItem}
          onEquip={onEquipFrame}
          isOwned={isOwned}
          onClose={() => setShopOpen(false)}
        />
      )}

      <footer className={styles.footer}>
        <div className={styles.footerActions}>
          <button className={styles.iconBtn} title="Магазин" aria-label="Магазин" onClick={() => setShopOpen(true)}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span>МАГАЗИН</span>
          </button>
          <button className={styles.iconBtn} title="Поделиться" aria-label="Поделиться">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            <span>ПОДЕЛИТЬСЯ</span>
          </button>
          <button className={styles.iconBtn} title="Экспорт" aria-label="Экспорт">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>ЭКСПОРТ</span>
          </button>
        </div>
        <button className={styles.logoutBtn} onClick={onLogout}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          ВЫЙТИ
        </button>
      </footer>
    </div>
  );
}
