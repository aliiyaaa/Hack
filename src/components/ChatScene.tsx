import { useState, useRef, useEffect, useCallback, KeyboardEvent } from 'react';
import type { ArchetypeResponse, QuestResponse, ChatMode, CompletedLevels } from '../types';
import { useMirrorChat } from '../hooks/useMirrorChat';
import { useElevenLabs } from '../hooks/useElevenLabs';
import VoiceOrb from './VoiceOrb';
import type { OrbState } from './VoiceOrb';
import styles from './ChatScene.module.css';

interface ChatSceneProps {
  archetype: ArchetypeResponse;
  quest: QuestResponse;
  userInput: string;
  completedLevels: CompletedLevels;
  onBack: () => void;
  onMessage?: () => void;
}

/* ── icons ── */
function IconArrowLeft() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
      <path d="M9 2L4 6.5 9 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconSend() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M2 8h12M9 3l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconMic() {
  return (
    <svg width="20" height="22" viewBox="0 0 20 22" fill="none">
      <rect x="6" y="1" width="8" height="13" rx="4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M2 11a8 8 0 0 0 16 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="10" y1="19" x2="10" y2="22" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
function IconStop() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="3" y="3" width="10" height="10" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
function IconSpeaker() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
      <path d="M2 5h3l4-3v10L5 9H2V5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M10 4.5a4 4 0 0 1 0 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function IconSpinner() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ animation: 'spin 1s linear infinite' }}>
      <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.25" />
      <path d="M9 2a7 7 0 0 1 7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default function ChatScene({ archetype, quest, userInput, completedLevels, onBack, onMessage }: ChatSceneProps) {
  const [mode, setMode] = useState<ChatMode>('text');
  const [inputVal, setInputVal] = useState('');
  const [sysError, setSysError] = useState<string | null>(null);
  const bottomRef   = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { messages, streaming, streamText, send, abort } = useMirrorChat(archetype, quest, userInput, completedLevels);
  const { recState, startRecording, stopRecording, speaking, speak, stopSpeaking, hasStt, hasTts } = useElevenLabs();

  const showError = useCallback((msg: string) => setSysError(msg), []);

  /* auto-scroll */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamText]);

  /* send text / handle TTS response */
  const handleSend = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || streaming || recState !== 'idle') return;
    setSysError(null);
    setInputVal('');
    onMessage?.();
    const reply = await send(trimmed);
    if (mode === 'sts' && reply) speak(reply, showError);
  }, [streaming, recState, send, mode, speak, showError, onMessage]);

  const handleTextKey = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend(inputVal);
    }
  }, [inputVal, handleSend]);

  /* mic toggle: idle → recording → (auto-stop sends) */
  const handleMicClick = useCallback(() => {
    if (recState === 'recording') {
      stopRecording();
      return;
    }
    if (recState === 'processing' || streaming) return;
    setSysError(null);
    startRecording(
      (transcript) => handleSend(transcript),
      (errMsg) => showError(errMsg),
    );
  }, [recState, streaming, startRecording, stopRecording, handleSend, showError]);

  const handleAbort = () => { abort(); stopSpeaking(); };

  const isVoiceMode = mode === 'stt' || mode === 'sts';
  const modeEnabled = (id: ChatMode) => id === 'text' || (id === 'stt' && hasStt) || (id === 'sts' && hasStt && hasTts);

  const orbState: OrbState =
    recState === 'recording'  ? 'recording' :
    recState === 'processing' ? 'processing' :
    speaking                  ? 'speaking'   : 'idle';

  /* mic button label */
  const micLabel =
    recState === 'recording'   ? 'Остановить' :
    recState === 'processing'  ? 'Обработка…' :
    streaming                  ? 'Генерация…' : 'Говорить';

  return (
    <div className={styles.scene}>

      {/* ── top bar ── */}
      <header className={styles.topBar}>
        <button className={styles.backBtn} onClick={onBack}>
          <IconArrowLeft /> К квесту
        </button>

        <div className={styles.topTitle}>
          <span className={styles.topDot} />
          MIRROR // ЧАТ
        </div>

        <div className={styles.modeSwitch}>
          {(
            [
              { id: 'text', label: 'TEXT',                                    tip: '' },
              { id: 'stt',  label: <><IconMic />→T</>,                        tip: 'Нужен VITE_GROQ_API_KEY' },
              { id: 'sts',  label: <><IconMic />→<IconSpeaker /></>,           tip: 'Нужен VITE_GROQ_API_KEY + VITE_ELEVENLABS_API_KEY' },
            ] as { id: ChatMode; label: React.ReactNode; tip: string }[]
          ).map(({ id, label, tip }) => {
            const enabled = modeEnabled(id);
            return (
              <button
                key={id}
                className={`${styles.modeBtn} ${mode === id ? styles.modeBtnActive : ''} ${!enabled ? styles.modeBtnDisabled : ''}`}
                onClick={() => enabled && setMode(id)}
                title={!enabled ? tip : undefined}
              >
                {label}
              </button>
            );
          })}
        </div>
      </header>

      {/* ── context strip ── */}
      <div className={styles.contextStrip}>
        <span className={styles.ctxArchetype}>{archetype.archetype_name}</span>
        <span className={styles.ctxSep}>//</span>
        <span className={styles.ctxPattern}>«{archetype.user_pattern}»</span>
        <span className={styles.ctxSep}>//</span>
        <span className={styles.ctxBoss}>⚔ {quest.boss.name}</span>
      </div>

      {/* ── messages ── */}
      <div className={styles.chatArea}>
        {messages.map(msg => {
          if (msg.role === 'insight') {
            return (
              <div key={msg.id} className={styles.insightMsg}>
                <p className={styles.insightText}>{msg.content}</p>
              </div>
            );
          }
          return (
            <div key={msg.id} className={msg.role === 'mirror' ? styles.mirrorMsg : styles.userMsg}>
              {msg.role === 'mirror' && <span className={styles.msgLabel}>● MIRROR</span>}
              <p className={styles.msgText}>{msg.content}</p>
              {msg.role === 'user' && <span className={styles.msgLabelUser}>ТЫ ●</span>}
            </div>
          );
        })}

        {/* streaming bubble */}
        {streaming && (
          <div className={styles.mirrorMsg}>
            <span className={styles.msgLabel}>● MIRROR</span>
            <p className={styles.msgText}>
              {streamText || <span className={styles.thinkingDots}><span /><span /><span /></span>}
              {streamText && <span className={styles.cursor} />}
            </p>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── input area ── */}
      <footer className={styles.inputArea}>

        {/* abort row */}
        {(streaming || speaking) && (
          <div className={styles.statusRow}>
            <span className={styles.statusLabel}>
              {speaking ? '// воспроизведение' : '// генерирует ответ'}
            </span>
            <button className={styles.abortBtn} onClick={handleAbort}>
              <IconStop /> Стоп
            </button>
          </div>
        )}

        {/* text input */}
        {!streaming && mode === 'text' && (
          <div className={styles.textRow}>
            <textarea
              ref={textareaRef}
              className={styles.textarea}
              placeholder="Напиши что-нибудь…"
              rows={2}
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={handleTextKey}
              autoFocus
            />
            <button
              className={styles.sendBtn}
              onClick={() => handleSend(inputVal)}
              disabled={!inputVal.trim()}
            >
              <IconSend />
            </button>
          </div>
        )}

        {/* voice input */}
        {!streaming && isVoiceMode && (
          <div className={styles.voiceRow}>
            {!hasStt && (
              <p className={styles.noKey}>
                Добавь <code>VITE_GROQ_API_KEY</code> в <code>.env</code>
              </p>
            )}

            {hasStt && mode === 'sts' && (
              <VoiceOrb
                state={orbState}
                onClick={handleMicClick}
                disabled={recState === 'processing' || streaming}
              />
            )}

            {hasStt && mode === 'stt' && (
              <>
                <button
                  className={`${styles.micBtn}
                    ${recState === 'recording'  ? styles.micBtnRecording  : ''}
                    ${recState === 'processing' ? styles.micBtnProcessing : ''}
                  `}
                  onClick={handleMicClick}
                  disabled={recState === 'processing' || streaming || speaking}
                >
                  {recState === 'processing' ? <IconSpinner /> : recState === 'recording' ? <IconStop /> : <IconMic />}
                </button>
                <span className={styles.micLabel}>{micLabel}</span>
              </>
            )}
          </div>
        )}

        {sysError && (
          <div className={styles.sysError}>
            ⚠ {sysError}
            <button className={styles.sysErrorClose} onClick={() => setSysError(null)}>✕</button>
          </div>
        )}

        <div className={styles.inputHint}>
          {mode === 'text' && '⌘ + Enter — отправить'}
          {mode === 'stt' && 'Нажми → говори → нажми стоп → MIRROR ответит текстом'}
          {mode === 'sts' && 'Нажми → говори → нажми стоп → MIRROR ответит голосом'}
        </div>
      </footer>
    </div>
  );
}
