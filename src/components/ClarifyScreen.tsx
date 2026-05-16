import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import styles from './ClarifyScreen.module.css';

interface Props {
  q1: string;
  q2: string;
  onSubmit: (a1: string, a2: string) => void;
}

export default function ClarifyScreen({ q1, q2, onSubmit }: Props) {
  const [a1, setA1] = useState('');
  const [a2, setA2] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [visible, setVisible] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 120);
    return () => clearTimeout(t);
  }, [step]);

  function advance() {
    if (step === 1) {
      if (!a1.trim()) return;
      setStep(2);
    } else {
      if (!a2.trim()) return;
      onSubmit(a1.trim(), a2.trim());
    }
  }

  function handleKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      advance();
    }
  }

  const current = step === 1 ? q1 : q2;
  const currentVal = step === 1 ? a1 : a2;
  const setCurrentVal = step === 1 ? setA1 : setA2;

  return (
    <div className={`${styles.screen} ${visible ? styles.screenVisible : ''}`}>
      <div className={styles.scanlines} />

      <div className={styles.inner}>
        <div className={styles.tag}>ЗЕРКАЛО · УТОЧНЯЕТ</div>

        <div className={styles.progress}>
          <div className={`${styles.dot} ${styles.dotDone}`} />
          <div className={styles.line} />
          <div className={`${styles.dot} ${step === 2 ? styles.dotActive : styles.dotWait}`} />
        </div>

        <div className={styles.counter}>{step} / 2</div>

        <p className={styles.question} key={step}>
          {current}
        </p>

        <div className={styles.inputWrap}>
          <textarea
            ref={inputRef}
            className={styles.input}
            value={currentVal}
            onChange={e => setCurrentVal(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Твой ответ…"
            rows={3}
          />
          <div className={styles.inputBar}>
            <span className={styles.hint}><kbd>⌘</kbd> + Enter — далее</span>
            <button
              className={styles.nextBtn}
              onClick={advance}
              disabled={!currentVal.trim()}
            >
              {step === 1 ? 'Далее →' : 'Запустить анализ →'}
            </button>
          </div>
        </div>

        {step === 2 && a1 && (
          <div className={styles.prevAnswer}>
            <span className={styles.prevLabel}>// вопрос 1</span>
            <span className={styles.prevText}>{a1}</span>
          </div>
        )}
      </div>
    </div>
  );
}
