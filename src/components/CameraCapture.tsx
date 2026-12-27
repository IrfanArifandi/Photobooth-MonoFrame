import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FlipHorizontal2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type { StripTemplate } from '../types';
import { fileToNormalizedDataUrl } from '../lib/canvasExport';
import { usePrefersReducedMotion } from '../lib/webgl';

interface CameraCaptureProps {
  template: StripTemplate;
  stream: MediaStream | null;
  photos: (string | null)[];
  initialSlotIndex: number;
  retakeOnly: boolean;
  onCapturePhoto: (slotIndex: number, dataUrl: string) => void;
  onSwitchCamera: () => Promise<void>;
  canSwitchCamera: boolean;
  onComplete: () => void;
  onBack: () => void;
  onCameraLost: () => void;
}

const TIMER_OPTIONS = [3, 5, 10] as const;

export function CameraCapture({
  template,
  stream,
  photos,
  initialSlotIndex,
  retakeOnly,
  onCapturePhoto,
  onSwitchCamera,
  canSwitchCamera,
  onComplete,
  onBack,
  onCameraLost,
}: CameraCaptureProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const [timerSeconds, setTimerSeconds] = useState<number>(3);
  const [mirror, setMirror] = useState<boolean>(true);
  const [currentSlot, setCurrentSlot] = useState<number>(initialSlotIndex);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState<string>('');
  const [isFlashing, setIsFlashing] = useState<boolean>(false);
  const [isReady, setIsReady] = useState<boolean>(false);

  const totalSlots = template.slotCount;
  const filledCount = photos.filter(Boolean).length;

  useEffect(() => {
    setCurrentSlot(initialSlotIndex);
  }, [initialSlotIndex]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;

    video.srcObject = stream;
    const handleCanPlay = () => setIsReady(true);
    video.addEventListener('loadedmetadata', handleCanPlay);
    video.play().catch(() => {
      // Autoplay might wait briefly for user gesture on some mobile browsers
    });

    const tracks = stream.getVideoTracks();
    const onEnded = () => onCameraLost();
    tracks.forEach((track) => track.addEventListener('ended', onEnded));

    return () => {
      video.removeEventListener('loadedmetadata', handleCanPlay);
      tracks.forEach((track) => track.removeEventListener('ended', onEnded));
    };
  }, [stream, onCameraLost]);

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearCountdown, [clearCountdown]);

  const triggerFlash = useCallback(() => {
    setIsFlashing(true);
    window.setTimeout(() => setIsFlashing(false), 150);
  }, []);

  const captureFrame = useCallback(
    (slotIdx: number) => {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (mirror) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      triggerFlash();
      onCapturePhoto(slotIdx, dataUrl);
      setAnnouncement(`Foto ${slotIdx + 1} dari ${totalSlots} berhasil diambil.`);

      if (retakeOnly) {
        window.setTimeout(() => onComplete(), 260);
        return;
      }

      // Advance to the next empty slot or complete
      const nextEmptyAfter = photos.findIndex((p, i) => i > slotIdx && !p);
      const anyEmpty = nextEmptyAfter !== -1 ? nextEmptyAfter : photos.findIndex((p, i) => i !== slotIdx && !p);

      if (anyEmpty !== -1) {
        setCurrentSlot(anyEmpty);
      } else {
        window.setTimeout(() => onComplete(), 320);
      }
    },
    [mirror, onCapturePhoto, onComplete, photos, retakeOnly, totalSlots, triggerFlash],
  );

  const startShutter = useCallback(() => {
    if (countdown !== null || !isReady) return;
    clearCountdown();

    let remaining = timerSeconds;
    setCountdown(remaining);
    setAnnouncement(`Hitung mundur ${remaining} detik`);

    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearCountdown();
        setCountdown(null);
        captureFrame(currentSlot);
      } else {
        setCountdown(remaining);
        setAnnouncement(`${remaining}`);
      }
    }, 1000);
  }, [captureFrame, clearCountdown, countdown, currentSlot, isReady, timerSeconds]);

  const handleUploadSlot = async (file: File) => {
    try {
      const dataUrl = await fileToNormalizedDataUrl(file);
      onCapturePhoto(currentSlot, dataUrl);
      setAnnouncement(`Foto ${currentSlot + 1} dari ${totalSlots} diunggah.`);

      if (retakeOnly) {
        onComplete();
        return;
      }

      const nextEmpty = photos.findIndex((p, i) => i !== currentSlot && !p);
      if (nextEmpty !== -1) {
        setCurrentSlot(nextEmpty);
      } else {
        onComplete();
      }
    } catch {
      setAnnouncement('Gagal memuat gambar. Coba pilih file foto lain.');
    }
  };

  return (
    <main className="camera-screen">
      {/* Screen-reader countdown announcement */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* 150ms single flash overlay (hidden under prefers-reduced-motion; border glows instead) */}
      {isFlashing && !prefersReducedMotion && (
        <div className="camera-flash-overlay" aria-hidden="true" />
      )}

      <div className="camera-top-bar">
        <button type="button" className="btn-ghost" onClick={onBack} style={{ marginLeft: -12 }}>
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          <span>{retakeOnly ? 'Kembali ke tinjau' : 'Kembali'}</span>
        </button>

        <div className="camera-step-indicator">
          {retakeOnly
            ? `Ulangi foto ${currentSlot + 1} dari ${totalSlots}`
            : `Foto ${Math.min(currentSlot + 1, totalSlots)} dari ${totalSlots}`}
        </div>

        <div style={{ minWidth: 96, display: 'flex', justifyContent: 'flex-end' }}>
          {!retakeOnly && filledCount > 0 && (
            <button type="button" className="btn-secondary" onClick={onComplete}>
              <span>Tinjau ({filledCount})</span>
              <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="camera-stage">
        <div
          className={`camera-viewport${isFlashing && prefersReducedMotion ? ' is-flash-border' : ''}`}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`camera-video${mirror ? '' : ' no-mirror'}`}
          />

          {countdown !== null && (
            <div className="camera-countdown-overlay" aria-hidden="true">
              <span key={countdown} className="camera-countdown-number">
                {countdown}
              </span>
            </div>
          )}
        </div>

        {totalSlots > 1 && (
          <div className="camera-slot-rail" aria-label="Urutan slot foto">
            {Array.from({ length: totalSlots }).map((_, idx) => {
              const photo = photos[idx];
              const isCurrent = idx === currentSlot;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`camera-slot-thumb${isCurrent ? ' is-current' : ''}`}
                  onClick={() => countdown === null && setCurrentSlot(idx)}
                  aria-label={`Pilih slot foto ${idx + 1}${photo ? ' (sudah terisi)' : ''}`}
                >
                  {photo ? <img src={photo} alt={`Foto ${idx + 1}`} /> : <span>{idx + 1}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="camera-controls">
        <div className="camera-controls-row">
          <div className="camera-controls-left">
            <div className="timer-selector" role="group" aria-label="Timer jepret">
              {TIMER_OPTIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className={`timer-option${timerSeconds === sec ? ' is-active' : ''}`}
                  disabled={countdown !== null}
                  onClick={() => setTimerSeconds(sec)}
                  aria-pressed={timerSeconds === sec}
                  aria-label={`Timer ${sec} detik`}
                >
                  {sec}d
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="shutter-btn"
            onClick={startShutter}
            disabled={countdown !== null || !isReady}
            aria-label={countdown !== null ? 'Sedang menghitung mundur' : 'Jepret foto'}
          >
            <span className="shutter-btn-inner" />
          </button>

          <div className="camera-controls-right">
            <button
              type="button"
              className="btn-icon"
              onClick={() => setMirror((prev) => !prev)}
              aria-pressed={mirror}
              aria-label={mirror ? 'Matikan cermin kamera' : 'Aktifkan cermin kamera'}
              title={mirror ? 'Cermin aktif' : 'Cermin mati'}
            >
              <FlipHorizontal2 size={20} strokeWidth={2} aria-hidden="true" />
            </button>

            {canSwitchCamera && (
              <button
                type="button"
                className="btn-icon"
                onClick={onSwitchCamera}
                disabled={countdown !== null}
                aria-label="Ganti kamera depan atau belakang"
                title="Ganti kamera"
              >
                <RefreshCw size={19} strokeWidth={2} aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              className="btn-icon"
              onClick={() => uploadInputRef.current?.click()}
              disabled={countdown !== null}
              aria-label="Unggah foto untuk slot ini"
              title="Unggah foto"
            >
              <Upload size={19} strokeWidth={2} aria-hidden="true" />
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleUploadSlot(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
