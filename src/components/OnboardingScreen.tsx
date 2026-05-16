import { useState, useEffect, useRef, KeyboardEvent } from 'react';
import styles from './OnboardingScreen.module.css';

const DEMO_PASSWORD = 'demo123';

export const DEMO_ACCOUNTS = [
  'Kumar',
  'Symbat',
  'Arailym',
  'Talgat',
  'Alibek',
  'Gulnur',
  'Xeniya',
  'Kiko',
  'test',
];

const ARCHETYPES: Record<string, string> = {
  Kumar:   'искатель',
  Symbat:  'воин',
  Arailym: 'мудрец',
  Talgat:  'страж',
  Alibek:  'творец',
  Gulnur:  'целитель',
  Xeniya:  'бунтарь',
  Kiko:    'зеркало',
  test:    'тень',
};

const HEX_CHARS = '0123456789ABCDEF◆▲■';

interface Props {
  onComplete: (nickname: string) => void;
}

function useTypewriter(lines: string[], speed = 45) {
  const [displayed, setDisplayed] = useState<string[]>([]);
  const [lineIdx, setLineIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);

  useEffect(() => {
    if (lineIdx >= lines.length) return;
    if (charIdx < lines[lineIdx].length) {
      const t = setTimeout(() => setCharIdx(c => c + 1), speed);
      return () => clearTimeout(t);
    } else {
      const t = setTimeout(() => {
        setDisplayed(d => [...d, lines[lineIdx]]);
        setLineIdx(l => l + 1);
        setCharIdx(0);
      }, 320);
      return () => clearTimeout(t);
    }
  }, [lineIdx, charIdx, lines, speed]);

  const current = lineIdx < lines.length ? lines[lineIdx].slice(0, charIdx) : '';
  return { displayed, current };
}

function HexBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let rafId = 0;
    const cells: { x: number; y: number; char: string; alpha: number; targetAlpha: number; timer: number }[] = [];

    function resize() {
      canvas!.width = window.innerWidth;
      canvas!.height = window.innerHeight;
      cells.length = 0;
      const cols = Math.ceil(window.innerWidth / 28);
      const rows = Math.ceil(window.innerHeight / 20);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          cells.push({
            x: c * 28 + 4,
            y: r * 20 + 14,
            char: HEX_CHARS[Math.floor(Math.random() * HEX_CHARS.length)],
            alpha: Math.random() * 0.06,
            targetAlpha: Math.random() * 0.06,
            timer: Math.random() * 200,
          });
        }
      }
    }

    function draw() {
      const W = canvas!.width, H = canvas!.height;
      ctx.clearRect(0, 0, W, H);
      ctx.font = '11px JetBrains Mono, monospace';
      for (const cell of cells) {
        cell.timer--;
        if (cell.timer <= 0) {
          cell.char = HEX_CHARS[Math.floor(Math.random() * HEX_CHARS.length)];
          cell.targetAlpha = Math.random() < 0.02 ? 0.55 : Math.random() * 0.06;
          cell.timer = 60 + Math.random() * 280;
        }
        cell.alpha += (cell.targetAlpha - cell.alpha) * 0.06;
        const a = cell.alpha;
        if (a < 0.004) continue;
        ctx.fillStyle = a > 0.15
          ? `rgba(198,244,50,${a})`
          : `rgba(198,244,50,${a})`;
        ctx.fillText(cell.char, cell.x, cell.y);
      }
      rafId = requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener('resize', resize);
    return () => { cancelAnimationFrame(rafId); window.removeEventListener('resize', resize); };
  }, []);

  return <canvas ref={canvasRef} className={styles.hexBg} />;
}

function EKGLine() {
  return (
    <svg className={styles.ekg} viewBox="0 0 200 32" preserveAspectRatio="xMidYMid meet">
      <polyline
        points="0,16 20,16 26,16 30,4 34,28 38,4 42,28 46,16 50,16 60,16 65,13 70,16 80,16 100,16 106,16 110,4 114,28 118,4 122,28 126,16 130,16 140,16 145,13 150,16 160,16 200,16"
        fill="none"
        stroke="var(--acid)"
        strokeWidth="1.2"
        className={styles.ekgPath}
      />
    </svg>
  );
}

export default function OnboardingScreen({ onComplete }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [dropOpen, setDropOpen] = useState(false);
  const [sessionId] = useState(() => Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase().padStart(4, '0'));
  const dropRef = useRef<HTMLDivElement>(null);

  const BOOT_LINES = [
    '> mirror.init()',
    '> checking_neural_link... OK',
    '> awaiting_user_id_',
  ];
  const { displayed, current } = useTypewriter(BOOT_LINES, 38);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSubmit = () => {
    const name = username.trim();
    if (!name) { setError('Выбери имя пользователя'); return; }
    if (!DEMO_ACCOUNTS.includes(name)) { setError('Такого пользователя нет'); return; }
    if (password !== DEMO_PASSWORD) { setError('Неверный пароль'); return; }
    setError('');
    onComplete(name);
  };

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSubmit();
  };

  return (
    <div className={styles.root}>
      <HexBackground />

      {/* Terminal boot block — top left */}
      <div className={styles.bootBlock}>
        {displayed.map((line, i) => (
          <div key={i} className={styles.bootLine}>{line}</div>
        ))}
        {current && (
          <div className={styles.bootLine}>
            {current}<span className={styles.cursor}>_</span>
          </div>
        )}
      </div>

      {/* Tech labels — bottom right */}
      <div className={styles.techLabels}>
        <div className={styles.techLine}>SESSION: 0x{sessionId}</div>
        <div className={styles.techLine}>PROTOCOL: v0.1</div>
        <div className={styles.techLine}>
          <span className={styles.statusDot} />STATUS: LISTENING
        </div>
      </div>

      {/* Main card */}
      <div className={styles.card}>
        {/* Logo + EKG */}
        <div className={styles.logo}>
          <div className={styles.logoDot} />
          <div className={styles.logoName}>MIRROR</div>
          <EKGLine />
          <div className={styles.logoSub}>Психологическое зеркало · ИИ</div>
        </div>

        {/* Form */}
        <div className={styles.form}>
          {/* Custom user selector */}
          <div className={styles.fieldGroup}>
            <div className={styles.label}>{'>'} пользователь_</div>
            <div className={styles.customSelect} ref={dropRef}>
              <div
                className={`${styles.selectTrigger} ${dropOpen ? styles.selectOpen : ''}`}
                onClick={() => setDropOpen(d => !d)}
              >
                <span className={username ? styles.selectValue : styles.selectPlaceholder}>
                  {username ? `${username} // ${ARCHETYPES[username]}` : '— выбери имя —'}
                </span>
                <span className={styles.selectArrow}>{dropOpen ? '▲' : '▼'}</span>
              </div>
              {dropOpen && (
                <div className={styles.dropdown}>
                  {DEMO_ACCOUNTS.map((name, i) => (
                    <div
                      key={name}
                      className={`${styles.dropItem} ${username === name ? styles.dropItemActive : ''}`}
                      style={{ animationDelay: `${i * 30}ms` }}
                      onClick={() => { setUsername(name); setDropOpen(false); setError(''); }}
                    >
                      <span className={styles.dropName}>{name}</span>
                      <span className={styles.dropArchetype}>// {ARCHETYPES[name]}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Password field */}
          <div className={styles.fieldGroup}>
            <div className={styles.label}>{'>'} пароль_</div>
            <input
              className={styles.input}
              type="password"
              value={password}
              placeholder="введи пароль"
              onChange={e => { setPassword(e.target.value); setError(''); }}
              onKeyDown={handleKey}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div className={styles.errorMsg}>
              <span className={styles.errorIcon}>!</span>
              {error}
            </div>
          )}

          <button
            className={styles.btn}
            onClick={handleSubmit}
            disabled={!username || !password}
          >
            <span>Войти в зеркало</span>
            <svg className={styles.btnArrow} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>

        {/* Demo hint as sticky note */}
        <div className={styles.stickyNote}>
          <div className={styles.stickyTop}>┌─ DEMO ACCESS ──────────┐</div>
          <div className={styles.stickyBody}>│ password: demo123      │</div>
          <div className={styles.stickyBot}>└────────────────────────┘</div>
        </div>
      </div>
    </div>
  );
}
