import { useEffect, useState } from 'react';

type Status = 'loading' | 'ready' | 'error';

export function useBossImage(visualDescription: string): { src: string; status: Status } {
  const prompt = encodeURIComponent(
    visualDescription + ', dark fantasy art, dramatic lighting, detailed, no text'
  );
  const src = `https://image.pollinations.ai/prompt/${prompt}?width=512&height=512&nologo=true`;

  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    setStatus('loading');
    const img = new Image();
    img.onload = () => setStatus('ready');
    img.onerror = () => setStatus('error');
    img.src = src;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [src]);

  return { src, status };
}
