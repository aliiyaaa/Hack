import { useState, useRef, useCallback } from 'react';

export type RecState = 'idle' | 'recording' | 'processing';

const EL_BASE  = 'https://api.elevenlabs.io/v1';
const GROQ_STT = 'https://api.groq.com/openai/v1/audio/transcriptions';
const VOICE_ID = 'pNInz6obpgDQGcFmaJgB'; // Adam — deep male, works well in Russian

/** Pick best mime the current browser's MediaRecorder supports */
function pickMime(): string {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  return candidates.find(t => MediaRecorder.isTypeSupported(t)) ?? '';
}

function mimeToExt(mime: string): string {
  if (mime.includes('mp4'))  return 'mp4';
  if (mime.includes('ogg'))  return 'ogg';
  return 'webm';
}

function cleanForSpeech(text: string): string {
  return text
    .replace(/[━─—–]/g, ', ')        // dashes → pause
    .replace(/[«»""]/g, '')           // quotes → remove
    .replace(/[•·▸▶►]/g, '')         // bullets → remove
    .replace(/\*+([^*]+)\*+/g, '$1') // **bold** → plain
    .replace(/_+([^_]+)_+/g, '$1')   // _italic_ → plain
    .replace(/#{1,6}\s/g, '')         // headings → remove #
    .replace(/\s{2,}/g, ' ')          // collapse whitespace
    .trim();
}

export function useElevenLabs() {
  const [recState, setRecState] = useState<RecState>('idle');
  const [speaking, setSpeaking] = useState(false);

  const recRef    = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef  = useRef<HTMLAudioElement | null>(null);

  const elKey   = (import.meta.env.VITE_ELEVENLABS_API_KEY  as string | undefined) ?? '';
  const groqKey = (import.meta.env.VITE_GROQ_API_KEY        as string | undefined) ?? '';
  const voiceId = (import.meta.env.VITE_ELEVENLABS_VOICE_ID as string | undefined) ?? VOICE_ID;
  const hasStt  = groqKey.length > 0;
  const hasTts  = true; // browser SpeechSynthesis always available, ElevenLabs used when key present

  /* ─── STT ─────────────────────────────────────────────── */
  const startRecording = useCallback(async (
    onTranscript: (text: string) => void,
    onError:      (msg: string)  => void,
  ) => {
    if (!hasStt) { onError('Нет VITE_GROQ_API_KEY в .env'); return; }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    } catch {
      onError('Браузер не дал доступ к микрофону. Разреши в адресной строке.');
      return;
    }

    const mime = pickMime();
    const ext  = mimeToExt(mime);
    const rec  = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    chunksRef.current = [];

    rec.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };

    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      setRecState('processing');

      const blob = new Blob(chunksRef.current, { type: mime || 'audio/webm' });

      try {
        const fd = new FormData();
        fd.append('file', blob, `rec.${ext}`);
        fd.append('model', 'whisper-large-v3-turbo');
        fd.append('language', 'ru');
        fd.append('response_format', 'json');

        const res = await fetch(GROQ_STT, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${groqKey}` },
          body: fd,
        });

        if (!res.ok) {
          const body = await res.text().catch(() => '');
          throw new Error(`Groq STT ${res.status} — ${body.slice(0, 200)}`);
        }

        const json = await res.json() as { text?: string };
        const text = json.text?.trim() ?? '';
        if (text) onTranscript(text);
        else      onError('Речь не распознана — попробуй снова');

      } catch (e: unknown) {
        onError(e instanceof Error ? e.message : 'Ошибка STT');
      } finally {
        setRecState('idle');
      }
    };

    recRef.current = rec;
    rec.start(250); // chunk every 250ms so onstop gets all data
    setRecState('recording');
  }, [hasStt, groqKey]);

  const stopRecording = useCallback(() => {
    recRef.current?.requestData(); // flush last chunk
    recRef.current?.stop();
  }, []);

  const uttRef = useRef<SpeechSynthesisUtterance | null>(null);

  /* ─── TTS ─────────────────────────────────────────────── */
  const speak = useCallback(async (
    text:    string,
    onError?: (msg: string) => void,
  ) => {
    if (!text.trim()) return;
    text = cleanForSpeech(text);

    // stop previous
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    speechSynthesis.cancel();

    setSpeaking(true);

    // Use ElevenLabs if key is present
    if (elKey) {
      try {
        const res = await fetch(`${EL_BASE}/text-to-speech/${voiceId}`, {
          method: 'POST',
          headers: {
            'xi-api-key':   elKey,
            'Content-Type': 'application/json',
            'Accept':       'audio/mpeg',
          },
          body: JSON.stringify({
            text,
            model_id: 'eleven_multilingual_v2',
            voice_settings: { stability: 0.42, similarity_boost: 0.78, style: 0.2 },
          }),
        });

        if (!res.ok) {
          const body = await res.text().catch(() => '');
          throw new Error(`ElevenLabs TTS ${res.status} — ${body.slice(0, 200)}`);
        }

        const buf  = await res.arrayBuffer();
        const blob = new Blob([buf], { type: 'audio/mpeg' });
        const url  = URL.createObjectURL(blob);
        const aud  = new Audio(url);
        audioRef.current = aud;

        aud.onended = () => { setSpeaking(false); URL.revokeObjectURL(url); audioRef.current = null; };
        aud.onerror = () => { setSpeaking(false); URL.revokeObjectURL(url); audioRef.current = null; };

        await aud.play();
        return;
      } catch (e: unknown) {
        setSpeaking(false);
        onError?.(e instanceof Error ? e.message : 'Ошибка TTS');
        return;
      }
    }

    // Fallback: browser SpeechSynthesis (free, no key needed)
    const doSpeak = () => {
      const voices = speechSynthesis.getVoices();
      const ruVoices = voices.filter(v => v.lang.startsWith('ru'));
      const preferred = ruVoices.find(v => /milena|yuri|victoria|microsoft/i.test(v.name)) ?? ruVoices[0] ?? null;

      const utt = new SpeechSynthesisUtterance(text);
      utt.lang  = 'ru-RU';
      utt.rate  = 0.92;
      utt.pitch = 1.05;
      if (preferred) utt.voice = preferred;
      uttRef.current = utt;
      utt.onend   = () => { setSpeaking(false); uttRef.current = null; };
      utt.onerror = () => { setSpeaking(false); uttRef.current = null; };
      speechSynthesis.speak(utt);
    };

    // voices may not be loaded yet on first call
    if (speechSynthesis.getVoices().length > 0) {
      doSpeak();
    } else {
      speechSynthesis.addEventListener('voiceschanged', doSpeak, { once: true });
    }
  }, [elKey, voiceId]);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    speechSynthesis.cancel();
    uttRef.current = null;
    setSpeaking(false);
  }, []);

  return { recState, startRecording, stopRecording, speaking, speak, stopSpeaking, hasStt, hasTts };
}
