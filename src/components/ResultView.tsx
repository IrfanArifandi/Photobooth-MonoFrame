import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Images,
  RotateCcw,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { dataUrlToFile, triggerDownload } from '../lib/canvasExport';
import { getFilterById, getFrameById } from '../lib/templates';
import type { FilterId, StripTemplate } from '../types';

interface ResultViewProps {
  template: StripTemplate;
  filterId: FilterId;
  frameId: string;
  finalDataUrl: string;
  finalFilename: string;
  onBackToReview: () => void;
  onPhotoAgain: () => void;
  onOpenGallery: () => void;
}

export function ResultView({
  template,
  filterId,
  frameId,
  finalDataUrl,
  finalFilename,
  onBackToReview,
  onPhotoAgain,
  onOpenGallery,
}: ResultViewProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 3200);
  };

  const handleDownload = () => {
    triggerDownload(finalDataUrl, finalFilename);
    showNotice('Foto PNG mulai diunduh.');
  };

  const handleShare = async () => {
    setIsSharing(true);
    try {
      const file = await dataUrlToFile(finalDataUrl, finalFilename);
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `MonoFrame — ${template.name}`,
          text: 'Strip foto dari MonoFrame Photobooth',
        });
        showNotice('Berhasil dibagikan.');
      } else {
        triggerDownload(finalDataUrl, finalFilename);
        showNotice('Perangkat ini tidak mendukung bagikan langsung. Foto otomatis diunduh.');
      }
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        showNotice('Gagal membagikan. Silakan gunakan tombol Unduh foto.');
      }
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <main className="page-container">
      <div className="page-top-nav">
        <button type="button" className="btn-ghost" onClick={onBackToReview} style={{ marginLeft: -12 }}>
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          <span>Ubah filter atau bingkai</span>
        </button>
      </div>

      <div className="result-layout">
        <div className="review-preview-col">
          <div className="strip-preview-canvas">
            <img src={finalDataUrl} alt={`Hasil strip foto ${template.name}`} />
          </div>
        </div>

        <div className="result-actions-col">
          <div>
            <h1 className="page-title">Siap disimpan</h1>
            <p className="page-lead" style={{ marginTop: 10 }}>
              Template <strong style={{ color: 'var(--text)' }}>{template.name}</strong> · Filter{' '}
              {getFilterById(filterId).name} · Bingkai {getFrameById(frameId).name}. Hasil ini juga
              tersimpan otomatis di Galeri perangkat Anda.
            </p>
          </div>

          <div className="result-btn-stack">
            <button type="button" className="btn-primary" onClick={handleDownload}>
              <Download size={18} strokeWidth={2.2} aria-hidden="true" />
              <span>Unduh foto</span>
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={handleShare}
              disabled={isSharing}
            >
              <Share2 size={18} strokeWidth={2} aria-hidden="true" />
              <span>{isSharing ? 'Menyiapkan...' : 'Bagikan'}</span>
            </button>

            <button type="button" className="btn-secondary" onClick={onPhotoAgain}>
              <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
              <span>Foto lagi</span>
            </button>
          </div>

          <div>
            <button type="button" className="btn-ghost" onClick={onOpenGallery} style={{ marginLeft: -12 }}>
              <Images size={18} strokeWidth={2} aria-hidden="true" />
              <span>Lihat di Galeri</span>
            </button>
          </div>

          {notice && (
            <div className="toast-notice" role="status" aria-live="polite">
              <Check size={17} strokeWidth={2.4} aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          <p className="privacy-note">
            <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
            <span>Foto diproses di perangkat dan tidak diunggah ke server.</span>
          </p>
        </div>
      </div>
    </main>
  );
}
