import { useRef, useEffect, useCallback, useState, useMemo, KeyboardEvent } from 'react';
import { useMirrorAPI } from './hooks/useMirrorAPI';
import { useProgress } from './hooks/useProgress';
import { useHistory } from './hooks/useHistory';
import { useUser } from './hooks/useUser';
import { useStreak } from './hooks/useStreak';
import type { BadgeId, BadgeDef } from './hooks/useStreak';
import { BADGES } from './hooks/useStreak';
import { useShop, FRAME_STYLES } from './hooks/useShop';
import type { ArchetypeResponse, QuestResponse, ViewMode, HistoryEntry } from './types';
import type { MirrorPhase } from './components/Mirror';
import Mirror from './components/Mirror';
import ArchetypeCard from './components/ArchetypeCard';
import ResultFlow from './components/ResultFlow';
import ChatScene from './components/ChatScene';
import EEGLine from './components/EEGLine';
import AnalysisOverlay from './components/AnalysisOverlay';
import type { PromptVars } from './components/AnalysisOverlay';
import ClarifyScreen from './components/ClarifyScreen';
import HistoryTimeline from './components/HistoryTimeline';
import OnboardingScreen from './components/OnboardingScreen';
import ProfileScreen from './components/ProfileScreen';
import XPPopup from './components/XPPopup';
import ShopModal from './components/ShopModal';
import type { PopupItem } from './components/XPPopup';
import styles from './App.module.css';

const LOADING_MESSAGES = [
  'Зеркало смотрит внутрь…',
  'Ищет паттерн…',
  'Распознаёт архетип…',
  'Формирует квест…',
  'Поднимает босса…',
];

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));


export default function App() {
  const sessionId = useMemo(() =>
    Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase().padStart(4, '0'),
  []);
  const { user, setNickname, clearUser, updateAvatar } = useUser();
  const { streak, totalXP, earnedBadges, addXP, earnBadge, recordVictory, incrementChatMessages, spendXP } = useStreak();
  const { owned, activeFrame, buyItem, equipFrame, isOwned } = useShop(spendXP);
  const [shopOpen, setShopOpen] = useState(false);
  const [xpPopup, setXpPopup] = useState<PopupItem | null>(null);

  const showBadgePopup = useCallback((badgeId: BadgeId, delayMs = 0) => {
    const badge = BADGES.find(b => b.id === badgeId);
    if (!badge) return;
    setTimeout(() => setXpPopup({ id: Date.now() + delayMs, xp: 0, badge }), delayMs);
  }, []);

  const { detectArchetype, generateQuest, generateClarifyQuestions, lastPrompt, isLoading, error } = useMirrorAPI();
  const [archetype, setArchetype] = useState<ArchetypeResponse | null>(null);
  const [quest, setQuest] = useState<QuestResponse | null>(null);
  const [userInput, setUserInput] = useState('');
  const [mirrorPhase, setMirrorPhase] = useState<MirrorPhase>('idle');
  const [formState, setFormState] = useState<'visible' | 'hiding' | 'hidden'>('visible');
  const [msgIdx, setMsgIdx] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('hero');
  const [inputLength, setInputLength] = useState(0);
  const [isFlashing, setIsFlashing] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  // Clarify flow
  const [clarifyQuestions, setClarifyQuestions] = useState<{ q1: string; q2: string } | null>(null);
  const [, setClarifyAnswers] = useState<{ a1: string; a2: string } | null>(null);
  const [isClarifying, setIsClarifying] = useState(false);

  // Prompt inspector vars — filled live during analysis
  const [promptVars, setPromptVars] = useState<PromptVars | null>(null);
  const prevViewRef = useRef<ViewMode>('hero');

  const handleOpenProfile = useCallback(() => {
    prevViewRef.current = viewMode as Exclude<ViewMode, 'profile'>;
    setViewMode('profile');
  }, [viewMode]);

  const handleCloseProfile = useCallback(() => {
    setViewMode(prevViewRef.current);
  }, []);

  const handleLogout = useCallback(() => {
    clearUser();
    window.location.reload();
  }, [clearUser]);

  const handleXP = useCallback((amount: number, badgeId?: BadgeId) => {
    addXP(amount);
    let badge: BadgeDef | undefined;
    if (badgeId) {
      const isNew = earnBadge(badgeId);
      if (isNew) badge = BADGES.find(b => b.id === badgeId);
    }
    setXpPopup({ id: Date.now(), xp: amount, badge });
  }, [addXP, earnBadge]);

  const handleVictory = useCallback((allJournalFilled: boolean) => {
    const newBadges = recordVictory(allJournalFilled);
    newBadges.forEach((id, i) => showBadgePopup(id, i * 2900));
  }, [recordVictory, showBadgePopup]);

  const handleChatMessage = useCallback(() => {
    const earnedId = incrementChatMessages();
    if (earnedId) showBadgePopup(earnedId);
  }, [incrementChatMessages, showBadgePopup]);

  const {
    savedSession,
    completedLevels,
    currentHP,
    isVictory,
    timestamp,
    journal,
    saveSession,
    completeLevel,
    clearSession,
    restoreSession,
  } = useProgress(quest, { onXP: handleXP, onVictory: handleVictory });

  const { entries: historyEntries, addEntry: addHistoryEntry } = useHistory();

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const shatterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const msgTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isLoading) {
      msgTimerRef.current = setInterval(() => {
        setMsgIdx(i => (i + 1) % LOADING_MESSAGES.length);
      }, 2200);
    } else {
      if (msgTimerRef.current) clearInterval(msgTimerRef.current);
      setMsgIdx(0);
    }
    return () => { if (msgTimerRef.current) clearInterval(msgTimerRef.current); };
  }, [isLoading]);

  useEffect(() => {
    return () => { if (shatterTimerRef.current) clearTimeout(shatterTimerRef.current); };
  }, []);

  const handleSubmit = useCallback(async () => {
    const val = textareaRef.current?.value.trim();
    if (!val || isLoading) return;

    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 220);

    setFormState('hiding');
    setArchetype(null);
    setQuest(null);
    setViewMode('hero');
    setUserInput(val);
    setClarifyQuestions(null);
    setClarifyAnswers(null);

    await sleep(300);
    setFormState('hidden');

    // Step 1: fetch clarifying questions (fast, no overlay yet)
    try {
      setIsClarifying(true);
      const qs = await generateClarifyQuestions(val);
      setClarifyQuestions(qs);
    } catch {
      // If clarify fails just run analysis directly
      setIsClarifying(false);
      runAnalysis(val, null);
    }
  }, [generateClarifyQuestions, isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  const runAnalysis = useCallback(async (
    val: string,
    answers: { a1: string; a2: string } | null,
  ) => {
    setIsClarifying(false);
    setClarifyQuestions(null);

    const enrichedInput = answers
      ? `${val}\n\nДополнительно:\n— ${answers.a1}\n— ${answers.a2}`
      : val;

    // Infer difficulty from answers — look for duration signals
    const difficulty = (() => {
      const combined = `${val} ${answers?.a1 ?? ''} ${answers?.a2 ?? ''}`.toLowerCase();
      const longPatterns = /год|лет|давно|месяц|всегда|никогда не мог|много раз/;
      const freshPatterns = /недавно|первый раз|только начал|не пробовал/;
      if (longPatterns.test(combined)) return 'advanced' as const;
      if (freshPatterns.test(combined)) return 'beginner' as const;
      return 'intermediate' as const;
    })();

    setPromptVars({
      userInput: val,
      a1: answers?.a1,
      a2: answers?.a2,
    });

    setMirrorPhase('shattering');
    if (shatterTimerRef.current) clearTimeout(shatterTimerRef.current);
    shatterTimerRef.current = setTimeout(() => setMirrorPhase('loading'), 850);

    try {
      const arch = await detectArchetype(enrichedInput);
      setArchetype(arch);
      setPromptVars(prev => ({
        ...prev,
        archetype_id: arch.archetype_id,
        archetype_name: arch.archetype_name,
        core_block: arch.core_block,
      }));

      const q = await generateQuest(arch, enrichedInput, difficulty);
      setQuest(q);
      setPromptVars(prev => ({ ...prev, boss_name: q.boss.name }));

      saveSession(val, arch, q);

      if (shatterTimerRef.current) clearTimeout(shatterTimerRef.current);
      setMirrorPhase('rebuilding');
      setTimeout(() => {
        setMirrorPhase('idle');
        setViewMode('dashboard');
        setPromptVars(null);
      }, 400);
    } catch {
      if (shatterTimerRef.current) clearTimeout(shatterTimerRef.current);
      setMirrorPhase('idle');
      setFormState('visible');
      setPromptVars(null);
    }
  }, [detectArchetype, generateQuest, saveSession]);

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  }, [handleSubmit]);

  const handleClarifySubmit = useCallback((a1: string, a2: string) => {
    const answers = { a1, a2 };
    setClarifyAnswers(answers);
    runAnalysis(userInput, answers);
  }, [runAnalysis, userInput]);

  const handleNewAnalysis = useCallback(() => {
    // Save to history if this session was victorious
    if (isVictory && archetype && quest) {
      const entry: HistoryEntry = {
        id: timestamp || Date.now(),
        archetypeName: archetype.archetype_name,
        archetypeId: archetype.archetype_id,
        emoji: archetype.emoji,
        userPattern: archetype.user_pattern,
        questTitle: quest.quest_title,
        evolvedName: quest.evolved_archetype.name,
        transformation: quest.evolved_archetype.description,
        date: timestamp || Date.now(),
      };
      addHistoryEntry(entry);
    }
    setArchetype(null);
    setQuest(null);
    setUserInput('');
    setMirrorPhase('idle');
    setFormState('visible');
    setViewMode('hero');
    setClarifyQuestions(null);
    setClarifyAnswers(null);
    setIsClarifying(false);
    setPromptVars(null);
    clearSession();
    if (textareaRef.current) textareaRef.current.value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => textareaRef.current?.focus(), 600);
  }, [clearSession, isVictory, archetype, quest, timestamp, addHistoryEntry]);

  const handleRestoreSession = useCallback(() => {
    if (!savedSession) return;
    setArchetype(savedSession.archetype);
    setQuest(savedSession.quest);
    setUserInput(savedSession.userInput);
    restoreSession(savedSession);
    setViewMode('dashboard');
  }, [savedSession, restoreSession]);

  const handleDismissSession = useCallback(() => {
    clearSession();
  }, [clearSession]);

  if (!user) {
    return <OnboardingScreen onComplete={setNickname} />;
  }

  return (
    <div className={styles.app}>
      {isFlashing && <div className={styles.flashOverlay} />}
      <XPPopup item={xpPopup} />

      {/* Clarify questions screen — show only when questions are loaded */}
      {isClarifying && clarifyQuestions && (
        <ClarifyScreen
          q1={clarifyQuestions.q1}
          q2={clarifyQuestions.q2}
          onSubmit={handleClarifySubmit}
        />
      )}

      {/* While clarify questions are loading — show minimal overlay */}
      {isClarifying && !clarifyQuestions && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 8, background: '#06060c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontFamily: 'var(--f-mono)', fontSize: 11, letterSpacing: '0.28em', color: 'rgba(200,255,0,0.4)' }}>ЗЕРКАЛО СМОТРИТ…</span>
        </div>
      )}

      <AnalysisOverlay
        active={formState !== 'visible' && viewMode === 'hero' && !isClarifying}
        msgIdx={msgIdx}
        promptVars={promptVars ?? undefined}
      />
      {/* chrome */}
      <header className={styles.chrome}>
        <div
          className={styles.progressBar}
          style={{ width: `${(completedLevels.length / (quest?.levels.length ?? 5)) * 100}%` }}
        />
        <div className={styles.brand}>
          <span className={styles.brandDot} />
          MIRROR
          <span className={styles.brandVer}>// психологическое зеркало · ИИ</span>
        </div>
        <div className={styles.chromeRight}>
          <span className={styles.chromeSession}>SESSION 0x{sessionId}</span>
          <div className={styles.chromeOnline}>
            <span className={styles.chromeOnlineDot} />
            ONLINE
          </div>
          <div className={styles.navCounter}>
            {completedLevels.length} / {quest?.levels.length ?? 5}
          </div>
          <button
            className={styles.avatar}
            onClick={handleOpenProfile}
            title={user.nickname}
            style={activeFrame && FRAME_STYLES[activeFrame] ? FRAME_STYLES[activeFrame] : undefined}
          >
            {user.avatarEmoji ?? user.nickname[0].toUpperCase()}
          </button>
        </div>
      </header>

      {viewMode === 'profile' ? (
        <ProfileScreen
          user={user}
          onBack={handleCloseProfile}
          onLogout={handleLogout}
          totalXP={totalXP}
          onSpendXP={spendXP}
          owned={owned}
          activeFrame={activeFrame}
          onBuyItem={buyItem}
          onEquipFrame={equipFrame}
          isOwned={isOwned}
          onUpdateAvatar={updateAvatar}
        />
      ) : viewMode === 'hero' ? (
        <>
          {/* hero — split layout */}
          <section className={styles.hero}>
            <div className={`${styles.heroLeft} ${
              formState === 'hiding' ? styles.heroLeftExiting :
              formState === 'hidden' ? styles.heroLeftHidden : ''
            }`}>
              <div className={styles.kicker}>Психологическое зеркало · ИИ</div>

              <div className={styles.audience}>
                <span className={styles.audienceLabel}>Для кого</span>
                <span className={styles.audienceDesc}>Студенты и все, кто застрял на старте</span>
                <div className={styles.audienceTags}>
                  <span className={styles.tag}>Прокрастинация</span>
                  <span className={styles.tag}>Мотивация</span>
                  <span className={styles.tag}>ИИ-анализ</span>
                </div>
              </div>
              <div className={styles.audienceDivider} />

              <h1 className={styles.heroH}>
                {['Опиши,'].map((w, i) => (
                  <span key={i} className={styles.wordOuter}>
                    <span className={styles.wordInner} style={{ '--wi': i } as React.CSSProperties}>{w}</span>
                  </span>
                ))}{' '}
                <br />
                <em>
                  {['что', 'мешает.'].map((w, i) => (
                    <span key={i} className={styles.wordOuter}>
                      <span className={styles.wordInner} style={{ '--wi': i + 1 } as React.CSSProperties}>{w}</span>
                      {i < 1 ? ' ' : ''}
                    </span>
                  ))}
                </em>
              </h1>
              <p className={styles.heroSub}>
                Зеркало посмотрит внутрь, назовёт твой архетип, поставит главного босса и соберёт квест на 5 уровней.
              </p>

              <div className={styles.composerWrap}>
                <span className={styles.composerCornerTR} />
                <span className={styles.composerCornerBL} />
                <div className={`${styles.composer} ${formState !== 'visible' ? styles.composerHiding : ''}`}
                     aria-hidden={formState !== 'visible'}>
                  <textarea
                    ref={textareaRef}
                    className={styles.textarea}
                    placeholder="Например: «Хочу запустить продукт уже год, но каждый раз застреваю в подготовке…»"
                    rows={3}
                    onKeyDown={handleKeyDown}
                    onChange={e => setInputLength(e.target.value.length)}
                    disabled={formState !== 'visible'}
                  />
                  <div className={styles.composerBar}>
                    <div className={styles.composerHint}>
                      <kbd>⌘</kbd> + Enter — отправить
                    </div>
                    <span className={`${styles.charCounter} ${inputLength > 475 ? styles.charCounterDanger : inputLength > 400 ? styles.charCounterWarn : ''}`}>
                      {inputLength} / 500
                    </span>
                    <button className={styles.sendBtn} onClick={handleSubmit}>
                      <span>Посмотреть в зеркало</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </button>
                  </div>
                </div>

                {error && <div className={styles.errbox}>⚠ {error}</div>}
              </div>

              {savedSession && formState === 'visible' && (
                <div className={styles.restoreCard}>
                  <div className={styles.restoreInfo}>
                    <span className={styles.restoreArchetype}>{savedSession.archetype.archetype_name}</span>
                    <span className={styles.restoreProgress}>
                      {savedSession.completedLevels.length}/{savedSession.quest.levels.length} уровней
                    </span>
                  </div>
                  <div className={styles.restoreActions}>
                    <button className={styles.restoreBtn} onClick={handleRestoreSession}>
                      Продолжить квест
                    </button>
                    <button className={styles.dismissBtn} onClick={handleDismissSession}>
                      Начать заново
                    </button>
                  </div>
                </div>
              )}

              {formState === 'visible' && historyEntries.length > 0 && (
                <HistoryTimeline entries={historyEntries} />
              )}


              <div className={styles.heroFoot}>
                <div className={styles.heroFootEeg}>
                  <EEGLine
                    active={mirrorPhase !== 'idle'}
                    intensity={Math.min(1, inputLength / 120)}
                  />
                </div>
                <div className={styles.heroFootStats}>
                  <span><span className={styles.blip} />~ 15 сек</span>
                  <span>8 архетипов</span>
                  <span>5 уровней + босс</span>
                </div>
              </div>
            </div>

            <div className={styles.heroRight}>
              <Mirror phase={mirrorPhase} />
            </div>
          </section>

          {archetype && viewMode === 'hero' && (
            <div className={styles.sectionReveal}>
              <ArchetypeCard data={archetype} />
            </div>
          )}
        </>
      ) : (
        archetype && quest && (
          <>
            <ResultFlow
              archetype={archetype}
              quest={quest}
              completedLevels={completedLevels}
              currentHP={currentHP}
              isVictory={isVictory}
              timestamp={timestamp}
              journal={journal}
              userInput={userInput}
              onCompleteLevel={completeLevel}
              onNewAnalysis={handleNewAnalysis}
              onOpenChat={() => setChatOpen(true)}
              lastPrompt={lastPrompt}
              nickname={user.nickname}
              totalXP={totalXP}
              earnedBadges={earnedBadges}
              streak={streak}
            />
            {chatOpen && (
              <ChatScene
                archetype={archetype}
                quest={quest}
                userInput={userInput}
                completedLevels={completedLevels}
                onBack={() => setChatOpen(false)}
                onMessage={handleChatMessage}
              />
            )}
          </>
        )
      )}

      {viewMode === 'hero' && (
        <footer className={styles.footer}>
          <span>MIRROR © 2026</span>
          <span>mistral la plateforme</span>
        </footer>
      )}

      {shopOpen && (
        <ShopModal
          totalXP={totalXP}
          owned={owned}
          activeFrame={activeFrame}
          onBuy={buyItem}
          onEquip={equipFrame}
          isOwned={isOwned}
          onClose={() => setShopOpen(false)}
        />
      )}

    </div>
  );
}
