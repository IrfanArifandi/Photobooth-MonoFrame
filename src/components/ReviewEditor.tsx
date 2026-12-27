import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { FILTERS, FRAMES } from '../lib/templates';
import { renderStripToCanvas } from '../lib/canvasExport';
import type { FilterId, StripTemplate } from '../types';

interface ReviewEditorProps {
  template: StripTemplate;
  photos: (string | null)[];
  filterId: FilterId;
  frameId: string;
  caption: string;
  doubleSheet: boolean;
  onChangeFilter: (filterId: FilterId) => void;
  onChangeFrame: (frameId: string) => void;
  onChangeCaption: (caption: string) => void;
  onChangeDoubleSheet: (value: boolean) => void;
  onRetakeSlot: (slotIndex: number) => void;
  onReplaceSlotFile: (slotIndex: number, file: File) => void;
  onFinish: () => void;
  onRetakeAll: () => void;
}

type SheetTab = 'filter' | 'frame' | null;

export function ReviewEditor({
  template,
  photos,
  filterId,
  frameId,
  caption,
  doubleSheet,
  onChangeFilter,
  onChangeFrame,
  onChangeCaption,
  onChangeDoubleSheet,
  onRetakeSlot,
  onReplaceSlotFile,
  onFinish,
  onRetakeAll,
}: ReviewEditorProps) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [activeSheet, setActiveSheet] = useState<SheetTab>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceIndexRef = useRef<number>(0);

  const filledCount = photos.filter(Boolean).length;

  useEffect(() => {
    let active = true;
    renderStripToCanvas({
      template,
      photos,
      filterId,
      frameId,
      caption,
      doubleSheet,
      width: doubleSheet && template.supportsDoubleSheet ? 440 : 640,
    })
      .then((canvas) => {
        if (!active) return;
        setPreviewUrl(canvas.toDataURL('image/jpeg', 0.9));
      })
      .catch(() => {
        // Ignore transient render error
      });

    return () => {
      active = false;
    };
  }, [template, photos, filterId, frameId, caption, doubleSheet]);

  const filterControls = (
    <div className="filter-grid" role="group" aria-label="Pilihan filter foto">
      {FILTERS.map((f) => {
        const selected = f.id === filterId;
        return (
          <button
            key={f.id}
            type="button"
            className={`filter-option-card${selected ? ' is-selected' : ''}`}
            onClick={() => onChangeFilter(f.id)}
            aria-pressed={selected}
          >
            <span className="filter-option-name">{f.name}</span>
            <span className="filter-option-desc">{f.description}</span>
          </button>
        );
      })}
    </div>
  );

  const frameControls = (
    <div className="frame-swatches" role="group" aria-label="Pilihan warna bingkai">
      {FRAMES.map((frame) => {
        const selected = frame.id === frameId;
        return (
          <button
            key={frame.id}
            type="button"
            className={`frame-swatch-btn${selected ? ' is-selected' : ''}`}
            onClick={() => onChangeFrame(frame.id)}
            aria-pressed={selected}
          >
            <span
              className="frame-swatch-dot"
              style={{ backgroundColor: frame.bg }}
              aria-hidden="true"
            />
            <span>{frame.name}</span>
            {selected && <Check size={15} strokeWidth={2.5} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );

  return (
    <main className="page-container">
      <div className="page-top-nav">
        <button type="button" className="btn-ghost" onClick={onRetakeAll} style={{ marginLeft: -12 }}>
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          <span>Ulangi semua</span>
        </button>
      </div>

      <div className="page-header">
        <h1 className="page-title">Tinjau strip Anda</h1>
        <p className="page-lead">
          Ulangi foto per kotak bila perlu, lalu pilih filter dan warna bingkai sebelum menyimpan.
        </p>
      </div>

      <div className="review-layout">
        <div className="review-preview-col">
          <div className={`strip-preview-canvas${doubleSheet && template.supportsDoubleSheet ? ' is-double' : ''}`}>
            {previewUrl ? (
              <img src={previewUrl} alt={`Pratinjau strip ${template.name}`} />
            ) : (
              <div style={{ aspectRatio: '1 / 2.2', backgroundColor: 'var(--panel)' }} />
            )}
          </div>

          {/* Mobile bottom sheet triggers */}
          <div className="mobile-sheet-trigger">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setActiveSheet('filter')}
            >
              <SlidersHorizontal size={18} strokeWidth={2} aria-hidden="true" />
              <span>Filter</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setActiveSheet('frame')}
            >
              <Palette size={18} strokeWidth={2} aria-hidden="true" />
              <span>Bingkai</span>
            </button>
          </div>
        </div>

        <div className="review-controls-col">
          <section className="control-section" aria-label="Foto yang diambil">
            <h2 className="control-heading">Foto ({filledCount}/{template.slotCount})</h2>
            <div className="retake-grid">
              {Array.from({ length: template.slotCount }).map((_, idx) => {
                const src = photos[idx];
                return (
                  <div key={idx} className="retake-tile">
                    <div className="retake-img-wrap">
                      {src ? (
                        <img src={src} alt={`Foto ${idx + 1}`} />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--muted)',
                            fontSize: '0.85rem',
                          }}
                        >
                          Kosong
                        </div>
                      )}
                    </div>
                    <div className="retake-actions">
                      <span className="retake-index">#{idx + 1}</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="mini-action-btn"
                          onClick={() => onRetakeSlot(idx)}
                          aria-label={`Ulangi foto ${idx + 1} dengan kamera`}
                          title="Ulangi via kamera"
                        >
                          <Camera size={14} strokeWidth={2} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="mini-action-btn"
                          onClick={() => {
                            replaceIndexRef.current = idx;
                            fileInputRef.current?.click();
                          }}
                          aria-label={`Ganti foto ${idx + 1} dengan file`}
                          title="Ganti dari file"
                        >
                          <Upload size={14} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onReplaceSlotFile(replaceIndexRef.current, file);
                  e.target.value = '';
                }
              }}
            />
          </section>

          <div className="review-desktop-controls" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <section className="control-section" aria-label="Pilih filter">
              <h2 className="control-heading">Filter</h2>
              {filterControls}
            </section>

            <section className="control-section" aria-label="Pilih warna bingkai">
              <h2 className="control-heading">Warna bingkai</h2>
              {frameControls}
            </section>
          </div>

          {template.supportsDoubleSheet && (
            <section className="control-section" aria-label="Format cetak">
              <h2 className="control-heading">Format cetak</h2>
              <div className="filter-pills" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className={`pill-btn${!doubleSheet ? ' is-active' : ''}`}
                  aria-pressed={!doubleSheet}
                  onClick={() => onChangeDoubleSheet(false)}
                >
                  1 strip
                </button>
                <button
                  type="button"
                  className={`pill-btn${doubleSheet ? ' is-active' : ''}`}
                  aria-pressed={doubleSheet}
                  onClick={() => onChangeDoubleSheet(true)}
                >
                  Rangkap 2 (side-by-side)
                </button>
              </div>
            </section>
          )}

          <section className="control-section" aria-label="Label bawah strip">
            <label htmlFor="strip-caption-input" className="control-heading">
              Judul di bawah strip
            </label>
            <input
              id="strip-caption-input"
              type="text"
              maxLength={24}
              value={caption}
              onChange={(e) => onChangeCaption(e.target.value)}
              placeholder={template.footerLabel}
              className="caption-input"
            />
          </section>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={onFinish}
              disabled={filledCount === 0}
            >
              <span>Lihat hasil</span>
              <ArrowRight size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>

            <button type="button" className="btn-secondary" onClick={onRetakeAll}>
              <RotateCcw size={17} strokeWidth={2} aria-hidden="true" />
              <span>Foto ulang semua</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile bottom sheet for Filter & Bingkai */}
      {activeSheet && (
        <div
          className="mobile-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activeSheet === 'filter' ? 'Pilih filter' : 'Pilih warna bingkai'}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveSheet(null);
          }}
        >
          <div className="mobile-sheet-panel">
            <div className="mobile-sheet-handle" aria-hidden="true" />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 className="control-heading">
                {activeSheet === 'filter' ? 'Pilih filter' : 'Pilih warna bingkai'}
              </h2>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setActiveSheet(null)}
                aria-label="Tutup panel"
              >
                <X size={20} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
            {activeSheet === 'filter' ? filterControls : frameControls}
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={() => setActiveSheet(null)}
            >
              <span>Selesai</span>
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
