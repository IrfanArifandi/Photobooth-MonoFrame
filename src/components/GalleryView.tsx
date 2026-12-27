import { ArrowLeft, Camera, Download, Trash2 } from 'lucide-react';
import { formatIndonesianDate, getFilterById, getFrameById } from '../lib/templates';
import { triggerDownload } from '../lib/canvasExport';
import type { SavedStrip } from '../types';

interface GalleryViewProps {
  items: SavedStrip[];
  onDelete: (id: string) => void;
  onStartPhoto: () => void;
  onBack: () => void;
}

export function GalleryView({ items, onDelete, onStartPhoto, onBack }: GalleryViewProps) {
  return (
    <main className="page-container">
      <div className="page-top-nav">
        <button type="button" className="btn-ghost" onClick={onBack} style={{ marginLeft: -12 }}>
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          <span>Kembali ke beranda</span>
        </button>
      </div>

      <div className="page-header">
        <h1 className="page-title">Galeri perangkat</h1>
        <p className="page-lead">
          Semua strip di bawah tersimpan hanya di browser perangkat ini. Menghapus data browser akan mengosongkan galeri.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="gallery-empty">
          <p>
            Belum ada strip foto tersimpan. Ambil sesi foto pertama Anda dan hasilnya otomatis muncul di sini.
          </p>
          <button type="button" className="btn-primary" onClick={onStartPhoto}>
            <Camera size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Mulai foto</span>
          </button>
        </div>
      ) : (
        <div className="gallery-grid">
          {items.map((item) => {
            const filename = `monoframe-${item.templateId}-${item.createdAt}.png`;
            return (
              <article key={item.id} className="gallery-item">
                <div className="gallery-item-img">
                  <img src={item.dataUrl} alt={`Strip ${item.templateName}`} loading="lazy" />
                </div>
                <div className="gallery-item-meta">
                  <h2 className="gallery-item-title">{item.templateName}</h2>
                  <p className="gallery-item-date">
                    {formatIndonesianDate(item.createdAt)} · {item.slotCount} foto ·{' '}
                    {getFilterById(item.filterId).name} · {getFrameById(item.frameId).name}
                  </p>
                </div>
                <div className="gallery-item-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ flex: 1, padding: '0 12px' }}
                    onClick={() => triggerDownload(item.dataUrl, filename)}
                  >
                    <Download size={16} strokeWidth={2} aria-hidden="true" />
                    <span>Unduh</span>
                  </button>
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => onDelete(item.id)}
                    aria-label={`Hapus strip ${item.templateName}`}
                    title="Hapus"
                  >
                    <Trash2 size={17} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
