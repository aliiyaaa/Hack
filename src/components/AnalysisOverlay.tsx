import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import styles from './AnalysisOverlay.module.css';

const ARCHETYPES = [
  { id: 'frozen_genius',        label: 'FROZEN_GENIUS' },
  { id: 'chaotic_sprinter',     label: 'CHAOTIC_SPRINTER' },
  { id: 'perfectionist_ghost',  label: 'PERFECTIONIST_GHOST' },
  { id: 'social_mirror',        label: 'SOCIAL_MIRROR' },
  { id: 'invisible_rebel',      label: 'INVISIBLE_REBEL' },
  { id: 'tired_hero',           label: 'TIRED_HERO' },
  { id: 'dreamer_no_legs',      label: 'DREAMER_NO_LEGS' },
  { id: 'scattered_spark',      label: 'SCATTERED_SPARK' },
];

const ARCHETYPE_IDS = ARCHETYPES.map(a => a.id);

export interface PromptVars {
  userInput?: string;
  a1?: string;
  a2?: string;
  archetype_id?: string;
  archetype_name?: string;
  core_block?: string;
  boss_name?: string;
}

interface Props { active: boolean; msgIdx: number; promptVars?: PromptVars; }

/* ─── deterministic RNG ─── */
function makeRand(seed: number) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

/* ─── Hex matrix canvas background ─── */
function HexMatrixCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let rafId = 0, running = true;
    const r = makeRand(99);
    const CELLS: { x: number; y: number; flash: number; flashAt: number }[] = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = window.innerWidth * dpr;
      canvas!.height = window.innerHeight * dpr;
      canvas!.style.width = window.innerWidth + 'px';
      canvas!.style.height = window.innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildCells();
    }

    function buildCells() {
      CELLS.length = 0;
      const W = window.innerWidth, H = window.innerHeight;
      const SIZE = 28;
      const cols = Math.ceil(W / SIZE) + 2;
      const rows = Math.ceil(H / SIZE) + 2;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const ox = row % 2 === 0 ? 0 : SIZE / 2;
          CELLS.push({
            x: col * SIZE + ox - SIZE,
            y: row * SIZE - SIZE,
            flash: 0,
            flashAt: r() * 3000,
          });
        }
      }
    }

    let lastFlicker = 0;
    function draw(ts: number) {
      if (!running) return;
      const W = window.innerWidth, H = window.innerHeight;
      ctx.clearRect(0, 0, W, H);

      // Trigger random flickers
      if (ts - lastFlicker > 120) {
        lastFlicker = ts;
        const count = 5 + Math.floor(r() * 3);
        for (let i = 0; i < count; i++) {
          const cell = CELLS[Math.floor(r() * CELLS.length)];
          if (cell) { cell.flash = 1; cell.flashAt = ts; }
        }
      }

      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const cell of CELLS) {
        const age = ts - cell.flashAt;
        const decay = cell.flash > 0 ? Math.max(0, 1 - age / 180) : 0;
        const alpha = 0.06 + decay * 0.55;
        const hexChar = Math.floor(r() * 256).toString(16).padStart(2, '0').toUpperCase();
        ctx.fillStyle = `rgba(198,244,50,${alpha})`;
        ctx.fillText(hexChar, cell.x + 14, cell.y + 14);
        if (decay <= 0) cell.flash = 0;
      }

      rafId = requestAnimationFrame(draw);
    }

    resize();
    rafId = requestAnimationFrame(draw);
    const ro = new ResizeObserver(resize);
    ro.observe(document.documentElement);
    return () => { running = false; cancelAnimationFrame(rafId); ro.disconnect(); };
  }, []);

  return <canvas ref={canvasRef} className={styles.hexCanvas} />;
}

/* ─── Archetype Rail (left column) ─── */
function ArchetypeRail({ scanIdx, lockedIdx }: { scanIdx: number; lockedIdx: number }) {
  return (
    <div className={styles.archetypeRail}>
      <div className={styles.railTitle}>╱╱ ARCHETYPE.SCAN</div>
      <div className={styles.railCounter}>
        SCANNING… {String(Math.min(scanIdx + 1, ARCHETYPES.length)).padStart(2, '0')}/{ARCHETYPES.length} PATTERNS
      </div>
      <div className={styles.railList}>
        {ARCHETYPES.map((a, i) => {
          const isLocked = i === lockedIdx;
          const isScanning = i === scanIdx && lockedIdx === -1;
          const isElim = lockedIdx === -1 && i < scanIdx;
          return (
            <div
              key={a.id}
              className={`${styles.railItem} ${isLocked ? styles.railLocked : ''} ${isScanning ? styles.railScanning : ''} ${isElim ? styles.railElim : ''}`}
            >
              <span className={styles.railIcon}>
                {isLocked ? '▶' : isElim ? '░' : '·'}
              </span>
              <span className={styles.railLabel}>{a.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Sphere (right column) ─── */
const ARCHETYPE_WORDS = ['СТРАХ', 'ИЗБЕГАНИЕ', 'ПЕРФЕКЦИОНИЗМ', 'СТЫД', 'ГНЕВ', 'ПУСТОТА', 'ИЛЛЮЗИЯ'];
const TERMINAL_LOGS = [
  'parsing_emotional_signature...',
  'detecting_archetype: SEEKER [87%]',
  'mapping_resistance_patterns...',
  'generating_quest_topology...',
  'boss_entity_loading: 94%',
  'calibrating_shadow_depth...',
  'archetype_lock: CONFIRMED',
];

function SpherePanel({ msgIdx }: { msgIdx: number }) {
  const [wordIdx, setWordIdx] = useState(0);
  const [fading, setFading] = useState(false);
  const [visibleLogs, setVisibleLogs] = useState<string[]>([]);

  useEffect(() => {
    const t = setInterval(() => {
      setFading(true);
      setTimeout(() => { setWordIdx(i => (i + 1) % ARCHETYPE_WORDS.length); setFading(false); }, 220);
    }, 900);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    setVisibleLogs([]);
    const logs = TERMINAL_LOGS.slice(0, Math.min(msgIdx * 2 + 1, TERMINAL_LOGS.length));
    logs.forEach((log, i) => {
      setTimeout(() => setVisibleLogs(v => [...v.slice(-3), log]), i * 600);
    });
  }, [msgIdx]);

  return (
    <div className={styles.spherePanel}>
      <div className={styles.sphereFeedLabel}>SUBCONSCIOUS_FEED <span className={styles.feedDot}>●</span></div>
      <div className={styles.sphereWrap}>
        {[0, 1].map(i => (
          <div key={i} className={styles.sonarRing} style={{ '--ring-i': i } as React.CSSProperties} />
        ))}
        <div className={styles.sphere}>
          <div className={styles.sphereInner} />
          <div className={`${styles.sphereWord} ${fading ? styles.sphereWordFade : ''}`}>
            {ARCHETYPE_WORDS[wordIdx]}
          </div>
        </div>
      </div>
      <div className={styles.termLogs}>
        {visibleLogs.map((log, i) => (
          <div key={`${log}-${i}`} className={styles.termLog}>
            <span className={styles.termPrompt}>&gt;</span>
            <span className={styles.termText}>{log}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── JSON Prompt Live (center hero) ─── */

type JSONField = {
  key: string;
  value: string | string[];
  type: 'string' | 'number' | 'array' | 'array_unknown';
  revealAt: number;       // seconds into animation
  backspaceOptions?: string[];  // for "selecting" effect
  slowType?: boolean;
};

function useStopwatch() {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(Date.now());
  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  return elapsed;
}

function useTypewriter(
  text: string,
  speedMs: number,
  enabled: boolean,
  onComplete?: () => void,
): { chars: string; done: boolean } {
  const [chars, setChars] = useState('');
  const [done, setDone] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!enabled) { setChars(''); setDone(false); return; }
    setChars('');
    setDone(false);
    let i = 0;
    const t = setInterval(() => {
      i++;
      setChars(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(t);
        setDone(true);
        onCompleteRef.current?.();
      }
    }, speedMs);
    return () => clearInterval(t);
  }, [text, speedMs, enabled]);

  return { chars, done };
}

const METRIC_TOKENS_BASE = 247;
const METRIC_ENTROPY_BASE = 847;
const METRIC_CONF_BASE = 87;

function MiniMetrics() {
  const [tokens, setTokens] = useState(METRIC_TOKENS_BASE);
  const [entropy, setEntropy] = useState(METRIC_ENTROPY_BASE);
  const [conf, setConf] = useState(METRIC_CONF_BASE);

  useEffect(() => {
    const t = setInterval(() => {
      setTokens(v => v + Math.floor(Math.random() * 5) - 2);
      setEntropy(v => Math.max(700, Math.min(999, v + Math.floor(Math.random() * 5) - 2)));
      setConf(v => Math.max(80, Math.min(99, v + Math.floor(Math.random() * 3) - 1)));
    }, 320);
    return () => clearInterval(t);
  }, []);

  const bars = Math.round(conf / 20);
  const barStr = '█'.repeat(bars) + '░'.repeat(5 - bars);

  return (
    <div className={styles.miniMetrics}>
      <div className={styles.metricLine}>TOKENS: <span className={styles.metricVal}>{tokens}</span></div>
      <div className={styles.metricLine}>ENTROPY: <span className={styles.metricVal}>0.{entropy}</span></div>
      <div className={styles.metricLine}>CONF: <span className={styles.metricVal}>{barStr} {conf}%</span></div>
    </div>
  );
}

type ThinkingHint = { text: string; at: number };
const THINKING_HINTS: ThinkingHint[] = [
  { text: 'thinking…',                   at: 1.7 },
  { text: 'weighing options…',           at: 3.9 },
  { text: 'cross-referencing patterns…', at: 5.0 },
  { text: 'computing core block…',       at: 6.8 },
  { text: 'selecting boss entity…',      at: 8.0 },
];

function ThinkingLabel({ elapsed }: { elapsed: number }) {
  const [hint, setHint] = useState('');
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    for (const h of THINKING_HINTS) {
      if (Math.abs(elapsed - h.at) < 0.6) {
        setHint(h.text);
        setVisible(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setVisible(false), 1200);
        break;
      }
    }
  }, [elapsed]);

  return (
    <div className={`${styles.thinkingLabel} ${visible ? styles.thinkingVisible : ''}`}>
      {hint}
    </div>
  );
}

/* Renders one JSON field row */
function JSONFieldRow({
  fieldKey, value, type, active, lockedArchetypeIdx, archetypeScanIdx,
  onArchetypeSelect,
}: {
  fieldKey: string;
  value: string | string[];
  type: JSONField['type'];
  active: boolean;
  backspaceOptions?: string[];
  lockedArchetypeIdx: number;
  archetypeScanIdx: number;
  onArchetypeSelect: (idx: number) => void;
}) {
  const [displayVal, setDisplayVal] = useState('');
  const [doneTyping, setDoneTyping] = useState(false);
  const [arrayItems, setArrayItems] = useState<string[]>([]);

  /* For archetype_id field: cycle through fake options then land on real one */
  const [cycleState, setCycleState] = useState<'idle' | 'cycling' | 'done'>('idle');
  const cycleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const strVal = Array.isArray(value) ? '' : value;

  useEffect(() => {
    if (!active) { setDisplayVal(''); setDoneTyping(false); setArrayItems([]); setCycleState('idle'); return; }

    if (type === 'array' || type === 'array_unknown') {
      const items = Array.isArray(value) ? value : [];
      items.forEach((item, i) => {
        setTimeout(() => setArrayItems(v => [...v, item]), i * 220);
      });
      setDoneTyping(true);
      return;
    }

    // archetype_id / boss_name: animate cycling before locking
    const isCycleField = fieldKey === 'archetype_id' || fieldKey === 'boss_name';
    if (isCycleField) {
      setCycleState('cycling');
      const fakeOptions = fieldKey === 'archetype_id'
        ? ['frozen_genius', 'chaotic_sprinter']
        : ['Внутренний Критик', 'Тень Долга'];

      let step = 0;
      const runStep = () => {
        if (step < fakeOptions.length) {
          setDisplayVal(fakeOptions[step]);
          if (fieldKey === 'archetype_id') {
            const idx = ARCHETYPE_IDS.indexOf(fakeOptions[step]);
            if (idx >= 0) onArchetypeSelect(idx);
          }
          cycleRef.current = setTimeout(() => {
            step++;
            runStep();
          }, 450);
        } else {
          setDisplayVal(strVal);
          setDoneTyping(true);
          setCycleState('done');
          if (fieldKey === 'archetype_id') {
            const idx = ARCHETYPE_IDS.indexOf(strVal);
            if (idx >= 0) onArchetypeSelect(idx);
          }
        }
      };
      cycleRef.current = setTimeout(runStep, 150);
      return () => { if (cycleRef.current) clearTimeout(cycleRef.current); };
    }

    // boss_hp: odometer
    if (fieldKey === 'boss_hp') {
      const target = parseInt(strVal, 10);
      let cur = 0;
      const step = Math.ceil(target / 30);
      const t = setInterval(() => {
        cur = Math.min(cur + step, target);
        setDisplayVal(String(cur));
        if (cur >= target) { clearInterval(t); setDoneTyping(true); }
      }, 30);
      return () => clearInterval(t);
    }

    // Normal typewriter
    let i = 0;
    const speed = fieldKey === 'core_block' ? 55 : 25;
    const t = setInterval(() => {
      i++;
      setDisplayVal(strVal.slice(0, i));
      if (i >= strVal.length) { clearInterval(t); setDoneTyping(true); }
    }, speed);
    return () => clearInterval(t);
  }, [active, fieldKey, type, strVal, value]); // eslint-disable-line react-hooks/exhaustive-deps

  // suppress unused
  void lockedArchetypeIdx; void archetypeScanIdx; void doneTyping; void cycleState;

  const renderValue = () => {
    if (type === 'array' || type === 'array_unknown') {
      const items = Array.isArray(value) ? value : [];
      return (
        <span>
          <span className={styles.jsonSyntax}>[</span>
          {arrayItems.map((item, i) => (
            <span key={i}>
              {i > 0 && <span className={styles.jsonSyntax}>, </span>}
              <span className={styles.jsonString}>"{item}"</span>
            </span>
          ))}
          {arrayItems.length < items.length && <span className={styles.jsonCursor}>_</span>}
          <span className={styles.jsonSyntax}>]</span>
        </span>
      );
    }
    if (type === 'number') {
      return <span className={styles.jsonNumber}>{displayVal || '0'}</span>;
    }
    return (
      <span>
        <span className={styles.jsonString}>"{displayVal}"</span>
        {!doneTyping && <span className={styles.jsonCursor}>_</span>}
      </span>
    );
  };

  return (
    <div className={`${styles.jsonRow} ${active ? styles.jsonRowActive : ''}`}>
      <span className={styles.jsonKey}>"{fieldKey}"</span>
      <span className={styles.jsonSyntax}>: </span>
      {renderValue()}
      <span className={styles.jsonSyntax}>,</span>
    </div>
  );
}

function PromptLive({ vars, elapsed, onScanIdx, onLockedIdx }: {
  vars: PromptVars;
  elapsed: number;
  onScanIdx: (i: number) => void;
  onLockedIdx: (i: number) => void;
}) {
  const stopwatch = useStopwatch();
  void stopwatch;

  /* Build JSON schema from vars */
  const sessionHex = useMemo(() => `0x${Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase().padStart(4, '0')}`, []);
  const nowISO = useMemo(() => new Date().toISOString().slice(0, 19) + 'Z', []);

  const fields: JSONField[] = useMemo(() => [
    { key: 'session',        value: sessionHex,                                                       type: 'string',        revealAt: 0.8 },
    { key: 'timestamp',      value: nowISO,                                                            type: 'string',        revealAt: 1.0 },
    { key: 'userInput',      value: vars.userInput ?? '…',                                             type: 'string',        revealAt: 2.1 },
    { key: 'clarify_1',      value: vars.a1 ?? '…',                                                   type: 'string',        revealAt: 2.9 },
    { key: 'clarify_2',      value: vars.a2 ?? '…',                                                   type: 'string',        revealAt: 3.4 },
    { key: 'emotional_sig',  value: ['усталость', 'вина', 'избегание'],                               type: 'array',         revealAt: 3.9 },
    { key: 'archetype_id',   value: vars.archetype_id ?? 'social_mirror',                              type: 'string',        revealAt: 5.0, backspaceOptions: ['frozen_genius', 'chaotic_sprinter'] },
    { key: 'archetype_name', value: vars.archetype_name ?? 'Зеркало Чужих Ожиданий',                  type: 'string',        revealAt: 6.2 },
    { key: 'core_block',     value: vars.core_block ?? 'Если я сделаю это по-своему — меня осудят',   type: 'string',        revealAt: 6.8, slowType: true },
    { key: 'boss_name',      value: vars.boss_name ?? 'Голос Стаи',                                   type: 'string',        revealAt: 8.0, backspaceOptions: ['Внутренний Критик', 'Тень Долга'] },
    { key: 'boss_hp',        value: '500',                                                             type: 'number',        revealAt: 8.8 },
    { key: 'quest_levels',   value: ['?', '?', '?', '?', '?'],                                        type: 'array_unknown', revealAt: 9.2 },
  ], [vars, sessionHex, nowISO]);

  const [scanIdx, setScanIdx] = useState(-1);
  const [lockedIdx, setLockedIdx] = useState(-1);
  const [finalFlash, setFinalFlash] = useState(false);
  const [showReady, setShowReady] = useState(false);
  const [brackets, setBrackets] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [openBrace, setOpenBrace] = useState(false);
  const [activeFields, setActiveFields] = useState<Set<string>>(new Set());
  const [progressFill, setProgressFill] = useState(0);

  // Archetype scan synchronisation
  const handleArchetypeSelect = useCallback((idx: number) => {
    setScanIdx(idx);
    onScanIdx(idx);
  }, [onScanIdx]);
  const handleArchetypeLock = useCallback((idx: number) => {
    setLockedIdx(idx);
    onLockedIdx(idx);
  }, [onLockedIdx]);
  void handleArchetypeLock;

  // Orchestrate timeline
  useEffect(() => {
    const ts = (sec: number, fn: () => void) => setTimeout(fn, sec * 1000);
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(ts(0.0, () => setBrackets(true)));
    timers.push(ts(0.4, () => setHeaderVisible(true)));
    timers.push(ts(0.8, () => setOpenBrace(true)));

    fields.forEach(f => {
      timers.push(ts(f.revealAt, () => {
        setActiveFields(prev => new Set([...prev, f.key]));
        const totalFields = fields.length;
        const idx = fields.findIndex(x => x.key === f.key);
        setProgressFill(Math.round(((idx + 1) / totalFields) * 100));
      }));
    });

    // archetype lock happens when archetype_id field arrives
    const archField = fields.find(f => f.key === 'archetype_id');
    if (archField) {
      timers.push(ts(archField.revealAt + 1.0, () => {
        const idx = ARCHETYPE_IDS.indexOf(vars.archetype_id ?? 'social_mirror');
        const finalIdx = idx >= 0 ? idx : 3;
        setScanIdx(finalIdx);
        onScanIdx(finalIdx);
        setLockedIdx(finalIdx);
        onLockedIdx(finalIdx);
      }));
    }

    timers.push(ts(10.0, () => setProgressFill(100)));
    timers.push(ts(10.3, () => { setFinalFlash(true); setTimeout(() => setFinalFlash(false), 250); }));
    timers.push(ts(10.5, () => setShowReady(true)));

    return () => timers.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const recSecs = Math.floor(elapsed);
  const recStr = `REC ${String(Math.floor(recSecs / 60)).padStart(2, '0')}:${String(recSecs % 60).padStart(2, '0')}`;

  return (
    <div className={`${styles.promptLiveWrap} ${brackets ? styles.bracketsActive : ''} ${finalFlash ? styles.finalFlash : ''}`}>
      {/* Corner HUD brackets */}
      <span className={`${styles.corner} ${styles.cornerTL}`} />
      <span className={`${styles.corner} ${styles.cornerTR}`} />
      <span className={`${styles.corner} ${styles.cornerBL}`} />
      <span className={`${styles.corner} ${styles.cornerBR}`} />

      {/* Scanlines inside block */}
      <div className={styles.blockScanlines} />

      {/* Header */}
      <div className={`${styles.promptHeader} ${headerVisible ? styles.promptHeaderVisible : ''}`}>
        <span className={styles.promptTitle}>╱╱ PROMPT.LIVE ╱╱</span>
        <span className={styles.recIndicator}><span className={styles.recDot}>●</span> {recStr}</span>
      </div>

      {/* Mini metrics */}
      <MiniMetrics />

      {/* Thinking label */}
      <ThinkingLabel elapsed={elapsed} />

      {/* Main JSON content */}
      <div className={styles.jsonEditor}>
        {/* Line numbers */}
        <div className={styles.lineNums}>
          {openBrace && Array.from({ length: fields.length + 2 }, (_, i) => (
            <span key={i} className={styles.lineNum}>{String(i + 1).padStart(2, '0')}</span>
          ))}
        </div>

        {/* JSON text */}
        <div className={styles.jsonCode}>
          {openBrace && <div className={styles.jsonRow}><span className={styles.jsonSyntax}>{'{'}</span></div>}
          {fields.map(f => {
            const isActive = activeFields.has(f.key);
            if (!openBrace) return null;
            if (!isActive) {
              // Show placeholder row
              return (
                <div key={f.key} className={`${styles.jsonRow} ${styles.jsonRowPending}`}>
                  <span className={styles.jsonKey}>"{f.key}"</span>
                  <span className={styles.jsonSyntax}>: </span>
                  <span className={styles.jsonPending}>…</span>
                  <span className={styles.jsonSyntax}>,</span>
                </div>
              );
            }
            return (
              <JSONFieldRow
                key={f.key}
                fieldKey={f.key}
                value={f.value}
                type={f.type}
                active={isActive}
                backspaceOptions={f.backspaceOptions}
                lockedArchetypeIdx={lockedIdx}
                archetypeScanIdx={scanIdx}
                onArchetypeSelect={handleArchetypeSelect}
              />
            );
          })}
          {openBrace && <div className={styles.jsonRow}><span className={styles.jsonSyntax}>{'}'}</span></div>}
        </div>

        {/* Right progress bar */}
        <div className={styles.jsonProgressBar}>
          <div className={styles.jsonProgressFill} style={{ height: `${progressFill}%` }} />
        </div>
      </div>

      {showReady && (
        <div className={styles.readyLine}>
          <TypewriterReady />
        </div>
      )}
    </div>
  );
}

function TypewriterReady() {
  const text = '> quest_compiled. ready_to_enter_';
  const { chars } = useTypewriter(text, 35, true);
  return <span className={styles.readyText}>{chars}<span className={styles.jsonCursor}>_</span></span>;
}

/* ─── Bottom progress bar ─── */
const PHASE_LABELS = ['Слушает_', 'Распаковывает_', 'Узнаёт босса_', 'Формирует квест_'];

function BottomBar({ msgIdx }: { msgIdx: number }) {
  const phaseIdx = Math.min(Math.floor((msgIdx / 5) * 4), 3);
  const [label, setLabel] = useState(PHASE_LABELS[0]);
  const [glitching, setGlitching] = useState(false);
  const prevPhase = useRef(0);

  useEffect(() => {
    if (phaseIdx !== prevPhase.current) {
      prevPhase.current = phaseIdx;
      setGlitching(true);
      setTimeout(() => {
        setLabel(PHASE_LABELS[phaseIdx]);
        setGlitching(false);
      }, 200);
    }
  }, [phaseIdx]);

  const pct = Math.min(((msgIdx + 1) / 5) * 100, 100);

  return (
    <div className={styles.bottomBar}>
      <div className={styles.bottomBarTrack}>
        <div className={styles.bottomBarFill} style={{ width: `${pct}%` }} />
        {[25, 50, 75].map(p => (
          <div key={p} className={styles.bottomBarTick} style={{ left: `${p}%` }} />
        ))}
      </div>
      <div className={`${styles.bottomLabel} ${glitching ? styles.glitchText : ''}`}>{label}</div>
    </div>
  );
}

/* ─── CRT Scanline sweep ─── */
function CRTSweep() {
  const [pos, setPos] = useState(-5);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const trigger = () => {
      setPos(-5);
      setVisible(true);
      const t = setInterval(() => {
        setPos(p => {
          if (p >= 105) {
            clearInterval(t);
            setVisible(false);
            return -5;
          }
          return p + 0.8;
        });
      }, 16);
      return t;
    };

    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        const t = trigger();
        setTimeout(() => { clearInterval(t); schedule(); }, 700);
      }, 3500 + Math.random() * 2000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;
  return <div className={styles.crtSweep} style={{ top: `${pos}%` }} />;
}

/* ─── Mouse trailing dots ─── */
function MouseTrail() {
  const [dots, setDots] = useState<{ id: number; x: number; y: number; opacity: number }[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const id = nextId.current++;
      setDots(prev => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY, opacity: 1 }]);
      setTimeout(() => setDots(prev => prev.filter(d => d.id !== id)), 400);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  return (
    <div className={styles.mouseTrail}>
      {dots.map((d, i) => (
        <div
          key={d.id}
          className={styles.trailDot}
          style={{
            left: d.x,
            top: d.y,
            opacity: (i + 1) / dots.length * 0.6,
          }}
        />
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════ */
export default function AnalysisOverlay({ active, msgIdx, promptVars }: Props) {
  const [phase, setPhase] = useState<'hidden' | 'in' | 'out'>('hidden');
  const [glitch, setGlitch] = useState(false);
  const [scanIdx, setScanIdx] = useState(-1);
  const [lockedIdx, setLockedIdx] = useState(-1);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(0);

  useEffect(() => {
    if (active) {
      setPhase('in');
      startRef.current = Date.now();
      setElapsed(0);
    } else {
      setPhase(p => p === 'hidden' ? 'hidden' : 'out');
      const t = setTimeout(() => setPhase('hidden'), 380);
      return () => clearTimeout(t);
    }
  }, [active]);

  useEffect(() => {
    if (phase !== 'in') return;
    const t = setInterval(() => setElapsed((Date.now() - startRef.current) / 1000), 100);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (msgIdx === 0) return;
    setGlitch(true);
    const t = setTimeout(() => setGlitch(false), 180);
    return () => clearTimeout(t);
  }, [msgIdx]);

  if (phase === 'hidden') return null;

  const vars = promptVars ?? {};

  return (
    <div className={`${styles.overlay} ${phase === 'out' ? styles.leaving : ''} ${glitch ? styles.glitch : ''}`}>
      {/* Hex matrix background */}
      <HexMatrixCanvas />

      {/* CRT scanlines (full screen) */}
      <div className={styles.scanlines} />

      {/* Periodic CRT sweep */}
      <CRTSweep />

      {/* Mouse trail */}
      <MouseTrail />

      {/* ── Triptych layout ── */}
      <div className={styles.triptych}>
        {/* Left: archetype rail */}
        <div className={styles.leftCol}>
          <ArchetypeRail scanIdx={scanIdx} lockedIdx={lockedIdx} />
        </div>

        {/* Center: PROMPT.LIVE hero */}
        <div className={styles.centerCol}>
          <PromptLive
            vars={vars}
            elapsed={elapsed}
            onScanIdx={setScanIdx}
            onLockedIdx={setLockedIdx}
          />
        </div>

        {/* Right: sphere + logs */}
        <div className={styles.rightCol}>
          <SpherePanel msgIdx={msgIdx} />
        </div>
      </div>

      {/* Bottom progress bar — full width */}
      <BottomBar msgIdx={msgIdx} />
    </div>
  );
}
