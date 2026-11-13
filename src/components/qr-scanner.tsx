'use client';

import jsQR from 'jsqr';
import { CameraOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Spinner } from '@/components/ui/spinner';

/**
 * Reads a QR code from the device camera (back camera on phones). Calls `onResult` once per
 * code it sees; the parent decides what to do (and unmounts this to stop the camera).
 * USB/Bluetooth scanners don't need this: they type the code into the search box.
 */
export function QrScanner({
  onResult,
  labels,
}: {
  onResult: (text: string) => void;
  labels: { starting: string; denied: string; unsupported: string };
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onResultRef = useRef(onResult);
  // only ever rendered in the browser (inside an open dialog)
  const [state, setState] = useState<'starting' | 'running' | 'denied' | 'unsupported'>(() =>
    typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'
      ? 'starting'
      : 'unsupported',
  );

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    if (typeof navigator.mediaDevices?.getUserMedia !== 'function') return;
    let stream: MediaStream | null = null;
    let frame = 0;
    let last = 0;
    let lastText = '';
    let stopped = false;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const tick = (now: number) => {
      if (stopped) return;
      frame = requestAnimationFrame(tick);
      const video = videoRef.current;
      // ~6 reads a second is plenty and keeps phones cool
      if (!video || !ctx || video.readyState < 2 || now - last < 160) return;
      last = now;
      const scale = Math.min(1, 640 / video.videoWidth);
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' });
      if (code?.data && code.data !== lastText) {
        lastText = code.data;
        onResultRef.current(code.data);
      }
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((s) => {
        if (stopped) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const video = videoRef.current;
        if (video) {
          video.srcObject = s;
          void video.play();
        }
        setState('running');
        frame = requestAnimationFrame(tick);
      })
      .catch(() => setState('denied'));

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-neutral-900">
      <video ref={videoRef} muted playsInline className="size-full object-cover" />
      {state === 'running' ? (
        <div className="pointer-events-none absolute inset-[18%] rounded-2xl border-4 border-white/80" />
      ) : (
        <div className="absolute inset-0 grid place-items-center p-6 text-center text-body text-white">
          {state === 'starting' ? (
            <span className="flex items-center gap-2">
              <Spinner /> {labels.starting}
            </span>
          ) : (
            <span className="flex flex-col items-center gap-2">
              <CameraOff className="size-6" />
              {state === 'denied' ? labels.denied : labels.unsupported}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
