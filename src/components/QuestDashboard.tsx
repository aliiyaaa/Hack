import { useState, useEffect, useCallback, useRef } from 'react';
import type { ArchetypeResponse, QuestResponse, VictoryReport } from '../types';
import type { BadgeId } from '../hooks/useStreak';
import { useMirrorAPI } from '../hooks/useMirrorAPI';
import { generateShareCard, downloadShareCard } from '../utils/shareCard';
import Sidebar from './Sidebar';
import PromptViewer from './PromptViewer';
import Confetti from './Confetti';
import JournalModal from './JournalModal';
import styles from './QuestDashboard.module.css';

interface QuestDashboardProps {
  archetype: ArchetypeResponse;
  quest: QuestResponse;
  completedLevels: number[];
  currentHP: number;
  isVictory: boolean;
  timestamp: number;
  journal: Record<number, string>;
  userInput: string;
  onCompleteLevel: (index: number, note?: string) => void;
  onNewAnalysis: () => void;
  onOpenChat: () => void;
  lastPrompt?: string;
  nickname: string;
  totalXP: number;
  earnedBadges: BadgeId[];
  streak: number;
}

function LockIcon() {
  return (
    <svg width="16" height="18" viewBox="0 0 16 18" fill="none">
      <rect x="2" y="8" width="12" height="9" rx="0" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 8V5.5a3 3 0 0 1 6 0V8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M3 9l4.5 4.5 7.5-9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
      <path d="M1 1l9 9M10 1L1 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export default function QuestDashboard({
  archetype, quest, completedLevels, currentHP, isVictory,
  timestamp, journal, userInput, onCompleteLevel, onNewAnalysis, onOpenChat, lastPrompt,
  nickname, totalXP, earnedBadges, streak,
}: QuestDashboardProps) {
  const { generateVictoryReport, generateBossTaunt } = useMirrorAPI();
  const [showVictory, setShowVictory] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [sharePreview, setSharePreview] = useState<string | null>(null);
  const [journalModal, setJournalModal] = useState<{ levelIndex: number; levelTitle: string } | null>(null);
  const [victoryReport, setVictoryReport] = useState<VictoryReport | null>(null);
  const [loadingVictory, setLoadingVictory] = useState(false);
  const [selectedNode, setSelectedNode] = useState<number | null>(null);
  const [liveTaunt, setLiveTaunt] = useState(quest.boss.taunt);
  const prevHPRef = useRef(quest.boss.hp);

  const requestComplete = (index: number) => {
    setJournalModal({ levelIndex: index, levelTitle: quest.levels[index].title });
  };

  const confirmComplete = (note: string) => {
    if (!journalModal) return;
    onCompleteLevel(journalModal.levelIndex, note);
    setJournalModal(null);
    setConfetti(true);
    setTimeout(() => setConfetti(false), 2200);
  };

  const handleSkipJournal = () => {
    if (!journalModal) return;
    onCompleteLevel(journalModal.levelIndex);
    setJournalModal(null);
    setConfetti(true);
    setTimeout(() => setConfetti(false), 2200);
  };

  // Generate adaptive boss taunt whenever HP drops
  useEffect(() => {
    if (currentHP === prevHPRef.current) return;
    const prev = prevHPRef.current;
    prevHPRef.current = currentHP;
    if (currentHP <= 0 || currentHP >= prev) return;
    generateBossTaunt(archetype, quest, currentHP)
      .then(setLiveTaunt)
      .catch(() => {});
  }, [currentHP, archetype, quest, generateBossTaunt]);

  useEffect(() => {
    if (isVictory) {
      const t = setTimeout(() => setShowVictory(true), 500);
      return () => clearTimeout(t);
    } else {
      setShowVictory(false);
    }
  }, [isVictory]);

  const handleGetVictoryReport = useCallback(async () => {
    if (loadingVictory || victoryReport) return;
    setLoadingVictory(true);
    try {
      const report = await generateVictoryReport(archetype, quest, userInput, completedLevels);
      setVictoryReport(report);
    } catch {}
    finally { setLoadingVictory(false); }
  }, [generateVictoryReport, archetype, quest, userInput, completedLevels, loadingVictory, victoryReport]);

  const handleNodeClick = (i: number) => {
    setSelectedNode(prev => prev === i ? null : i);
  };

  const selLv = selectedNode !== null ? quest.levels[selectedNode] : null;
  const selCompleted = selectedNode !== null && completedLevels.includes(selectedNode);
  const selActive = selectedNode !== null && !selCompleted && (selectedNode === 0 || completedLevels.includes(selectedNode - 1));

  return (
    <div className={styles.dashboard}>
      <Confetti active={confetti} />

      {journalModal && (
        <JournalModal
          levelTitle={journalModal.levelTitle}
          onSave={confirmComplete}
          onSkip={handleSkipJournal}
        />
      )}

      <Sidebar
        archetype={archetype}
        quest={quest}
        completedLevels={completedLevels}
        currentHP={currentHP}
        timestamp={timestamp}
        liveTaunt={liveTaunt}
        nickname={nickname}
        totalXP={totalXP}
        earnedBadges={earnedBadges}
        streak={streak}
        onNewAnalysis={onNewAnalysis}
        onOpenChat={onOpenChat}
      />

      <main className={styles.main}>
        <div className={styles.tree}>
          {quest.levels.slice(0, 5).map((lv, i) => {
            const completed = completedLevels.includes(i);
            const active = !completed && (i === 0 || completedLevels.includes(i - 1));
            const locked = !completed && !active;
            const isSelected = selectedNode === i;

            const nodeClass = `${styles.node} ${
              completed ? styles.nodeCompleted : active ? styles.nodeActive : styles.nodeLocked
            } ${isSelected ? styles.nodeSelected : ''}`;

            return (
              <div key={i} className={styles.treeItem}>
                {i > 0 && (
                  <div className={styles.segWrap}>
                    <div className={`${styles.seg} ${completedLevels.includes(i - 1) ? styles.segDone : ''}`} />
                  </div>
                )}

                <div className={styles.nodeRow}>
                  <button
                    className={nodeClass}
                    onClick={() => !locked && handleNodeClick(i)}
                    disabled={locked}
                    aria-label={`Level ${i + 1}: ${lv.title}`}
                  >
                    <div className={styles.diamond} />
                    <div className={styles.nodeIcon}>
                      {completed ? <CheckIcon /> : locked ? <LockIcon /> : (
                        <span className={styles.nodeNum}>{String(i + 1).padStart(2, '0')}</span>
                      )}
                    </div>
                  </button>

                  <div
                    className={`${styles.nodeLabel} ${locked ? styles.nodeLabelLocked : ''}`}
                    onClick={() => !locked && handleNodeClick(i)}
                    role={!locked ? 'button' : undefined}
                    tabIndex={!locked ? 0 : -1}
                    onKeyDown={e => !locked && e.key === 'Enter' && handleNodeClick(i)}
                  >
                    <span className={styles.nodeLvl}>LVL {String(i + 1).padStart(2, '0')}</span>
                    <span className={styles.nodeTitle}>{lv.title}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.promptWrap}>
          <PromptViewer lastPrompt={lastPrompt} />
        </div>
      </main>

      {/* ── Detail panel ── */}
      <aside className={`${styles.panel} ${selectedNode !== null ? styles.panelOpen : ''}`}>
        <button className={styles.panelClose} onClick={() => setSelectedNode(null)} aria-label="Close">
          <CloseIcon />
        </button>

        {selLv && (
          <>
            <div className={styles.panelLvl}>LVL {String((selectedNode! + 1)).padStart(2, '0')}</div>
            <h3 className={styles.panelTitle}>{selLv.title}</h3>
            <p className={styles.panelDesc}>{selLv.task}</p>

            <div className={styles.panelProof}>
              <span className={styles.panelProofLabel}>// доказательство</span>
              {selLv.proof}
            </div>

            <div className={styles.panelDamage}>-{selLv.damage} HP</div>

            {selActive && (
              <button className={styles.doneBtn} onClick={() => requestComplete(selectedNode!)}>
                DONE
              </button>
            )}

            {selCompleted && (
              <div className={styles.completedBadge}>
                ✓ Уровень пройден
                {journal[selectedNode!] && (
                  <p className={styles.journalNote}>{journal[selectedNode!]}</p>
                )}
              </div>
            )}
          </>
        )}
      </aside>

      {sharePreview && (
        <div className={styles.shareOverlay} onClick={() => setSharePreview(null)}>
          <div className={styles.shareModal} onClick={e => e.stopPropagation()}>
            <img src={sharePreview} alt="Share card preview" className={styles.sharePreviewImg} />
            <div className={styles.shareModalActions}>
              <button
                className={styles.shareDownloadBtn}
                onClick={() => { downloadShareCard(sharePreview); setSharePreview(null); }}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1v8M3 5l4-4 4 4M2 11h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Скачать
              </button>
              <button className={styles.shareCloseBtn} onClick={() => setSharePreview(null)}>
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}

      {showVictory && (
        <div className={styles.victory}>
          <div className={styles.victoryInner}>
            <div className={styles.victoryTag}>Квест завершён</div>
            <h3 className={styles.victoryTitle}>{quest.evolved_archetype.name}</h3>
            <p className={styles.victoryDesc}>{quest.evolved_archetype.description}</p>

            {victoryReport ? (
              <div className={styles.victoryReport}>
                <p className={styles.reportSummary}>{victoryReport.summary}</p>
                <div className={styles.reportTransformation}>{victoryReport.transformation}</div>
                <p className={styles.reportNext}>
                  <span className={styles.reportNextLabel}>Следующий вызов</span>
                  {victoryReport.next_challenge}
                </p>
                <button
                  className={styles.shareBtn}
                  onClick={() => {
                    const url = generateShareCard(archetype, quest, victoryReport, nickname);
                    setSharePreview(url);
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M7 1v8M3 5l4-4 4 4M2 11h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Сохранить карточку
                </button>
              </div>
            ) : (
              <button className={styles.victoryReportBtn} onClick={handleGetVictoryReport} disabled={loadingVictory}>
                {loadingVictory ? 'Генерация итога…' : 'Получить итог'}
              </button>
            )}

            <button className={styles.victoryBtn} onClick={onNewAnalysis}>
              Начать новый квест
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
