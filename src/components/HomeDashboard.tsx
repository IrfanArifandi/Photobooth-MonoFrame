import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Download,
  Grid2x2,
  Images,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { FILTERS, FRAMES, getFilterById, getFrameById } from '../lib/templates';
import { formatIndonesianDate } from '../lib/templates';
import type { FilterId, SavedStrip, SlotCount, StripTemplate } from '../types';
import { StripArtwork } from './StripArtwork';

interface HomeDashboardProps {
  templates: StripTemplate[];
  gallery: SavedStrip[];
  onUseTemplate: (template: StripTemplate, preset?: { filterId?: FilterId; frameId?: string }) => void;
  onStartQuick: () => void;
  onOpenGallery: () => void;
}

type CountFilter = 'all' | SlotCount;

const COUNT_FILTERS: { value: CountFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 2, label: '2 foto' },
  { value: 3, label: '3 foto' },
  { value: 4, label: '4 foto' },
  { value: 5, label: '5 foto' },
];

export function HomeDashboard({
  templates,
  gallery,
  onUseTemplate,
  onStartQuick,
  onOpenGallery,
}: HomeDashboardProps) {
  const [countFilter, setCountFilter] = useState<CountFilter>('all');
  const [demoTemplateId, setDemoTemplateId] = useState<string>(
    templates.find((t) => t.id === 'galeri-semua')?.id ?? templates[0].id,
  );
  const [demoFrameId, setDemoFrameId] = useState<string>('burgundy');
  const [demoFilterId, setDemoFilterId] = useState<FilterId>('asli');

  const filteredTemplates = useMemo(
    () =>
      countFilter === 'all'
        ? templates
        : templates.filter((tpl) => tpl.slotCount === countFilter),
    [templates, countFilter],
  );

  const demoTemplate = useMemo(
    () => templates.find((t) => t.id === demoTemplateId) ?? templates[0],
    [templates, demoTemplateId],
  );

  const recentItems = gallery.slice(0, 4);

  return (
    <div className="dashboard-wrap">
      {/* Highlights Strip */}
      <section className="dashboard-stats-band" aria-label="Ringkasan fitur MonoFrame">
        <div className="dashboard-stat">
          <span className="dashboard-stat-value tabular-nums">{templates.length}</span>
          <span className="dashboard-stat-label">Template kurasi</span>
        </div>
        <div className="dashboard-stat">
          <span className="dashboard-stat-value tabular-nums">{FRAMES.length}</span>
          <span className="dashboard-stat-label">Warna bingkai</span>
        </div>
        <div className="dashboard-stat">
          <span className="dashboard-stat-value tabular-nums">{FILTERS.length}</span>
          <span className="dashboard-stat-label">Filter analog</span>
        </div>
        <div className="dashboard-stat">
          <span className="dashboard-stat-value">100%</span>
          <span className="dashboard-stat-label">Lokal &amp; privat</span>
        </div>
      </section>

      {/* Template Collection Showcase */}
      <section id="koleksi-template" className="dashboard-section" aria-label="Koleksi template photobooth">
        <div className="dashboard-section-head">
          <div>
            <p className="dashboard-eyebrow">
              <Grid2x2 size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Koleksi Template</span>
            </p>
            <h2 className="dashboard-heading">Pilih gaya strip favoritmu</h2>
            <p className="dashboard-sub">
              Mulai dari kolase film 35mm, polaroid benang merah, hingga kartu pop-out modern — semua siap diekspor tajam 9:16.
            </p>
          </div>
          <div className="filter-pills" style={{ marginBottom: 0 }} role="group" aria-label="Filter jumlah foto">
            {COUNT_FILTERS.map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                className={`pill-btn${countFilter === opt.value ? ' is-active' : ''}`}
                aria-pressed={countFilter === opt.value}
                onClick={() => setCountFilter(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="dashboard-template-grid">
          {filteredTemplates.map((tpl) => {
            const defaultFrame = getFrameById(tpl.defaultFrameId);
            return (
              <article key={tpl.id} className="dashboard-tpl-card">
                <button
                  type="button"
                  className="dashboard-tpl-hit"
                  onClick={() => onUseTemplate(tpl)}
                  aria-label={`Pakai template ${tpl.name} (${tpl.slotCount} foto)`}
                >
                  <div className="dashboard-tpl-art">
                    <StripArtwork template={tpl} altPrefix={tpl.name} />
                    {tpl.badge && <span className="dashboard-tpl-badge">{tpl.badge}</span>}
                  </div>
                  <div className="dashboard-tpl-body">
                    <div className="dashboard-tpl-row">
                      <h3 className="dashboard-tpl-title">{tpl.name}</h3>
                      <span className="dashboard-tpl-slots tabular-nums">{tpl.slotCount} foto</span>
                    </div>
                    <p className="dashboard-tpl-desc">{tpl.tagline}</p>
                    <div className="dashboard-tpl-foot">
                      <span className="dashboard-tpl-frame-meta">
                        <span
                          className="frame-swatch-dot"
                          style={{ backgroundColor: defaultFrame.bg, width: 12, height: 12 }}
                          aria-hidden="true"
                        />
                        <span>{defaultFrame.name}</span>
                        <span>·</span>
                        <span>{getFilterById(tpl.defaultFilter).name}</span>
                      </span>
                      <span className="dashboard-tpl-cta">
                        <span>Pakai</span>
                        <ArrowRight size={14} strokeWidth={2.4} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Interactive Customization Playground */}
      <section className="dashboard-section" aria-label="Uji coba warna bingkai dan filter">
        <div className="dashboard-playground">
          <div className="dashboard-playground-preview">
            <div className="dashboard-playground-art">
              <StripArtwork
                template={demoTemplate}
                altPrefix={`Pratinjau ${demoTemplate.name}`}
                filterId={demoFilterId}
                frameId={demoFrameId}
              />
            </div>
          </div>

          <div className="dashboard-playground-controls">
            <p className="dashboard-eyebrow">
              <Sparkles size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Coba Langsung</span>
            </p>
            <h2 className="dashboard-heading">Bebas atur warna &amp; nuansa</h2>
            <p className="dashboard-sub">
              Setiap template mendukung 5 warna bingkai dan 3 filter analog. Coba kombinasinya di bawah sebelum mulai foto.
            </p>

            <div className="dashboard-control-group">
              <span className="dashboard-control-label">Template pratinjau</span>
              <div className="dashboard-chip-row">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`pill-btn${demoTemplateId === tpl.id ? ' is-active' : ''}`}
                    style={{ minHeight: 38, padding: '0 14px', fontSize: '0.875rem' }}
                    aria-pressed={demoTemplateId === tpl.id}
                    onClick={() => setDemoTemplateId(tpl.id)}
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="dashboard-control-group">
              <span className="dashboard-control-label">
                <Palette size={14} strokeWidth={2} aria-hidden="true" />
                <span>Warna bingkai</span>
              </span>
              <div className="frame-swatches">
                {FRAMES.map((frame) => {
                  const selected = frame.id === demoFrameId;
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      className={`frame-swatch-btn${selected ? ' is-selected' : ''}`}
                      onClick={() => setDemoFrameId(frame.id)}
                      aria-pressed={selected}
                    >
                      <span
                        className="frame-swatch-dot"
                        style={{ backgroundColor: frame.bg }}
                        aria-hidden="true"
                      />
                      <span>{frame.name}</span>
                      {selected && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="dashboard-control-group">
              <span className="dashboard-control-label">
                <SlidersHorizontal size={14} strokeWidth={2} aria-hidden="true" />
                <span>Filter foto</span>
              </span>
              <div className="dashboard-chip-row">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`pill-btn${demoFilterId === f.id ? ' is-active' : ''}`}
                    style={{ minHeight: 40, padding: '0 16px', fontSize: '0.9rem' }}
                    aria-pressed={demoFilterId === f.id}
                    onClick={() => setDemoFilterId(f.id)}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 8 }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() =>
                  onUseTemplate(demoTemplate, {
                    filterId: demoFilterId,
                    frameId: demoFrameId,
                  })
                }
              >
                <Camera size={18} strokeWidth={2.2} aria-hidden="true" />
                <span>Gunakan kombinasi ini</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow Bento */}
      <section className="dashboard-section" aria-label="Cara menggunakan MonoFrame">
        <div className="dashboard-section-head" style={{ marginBottom: 'var(--space-4)' }}>
          <div>
            <p className="dashboard-eyebrow">Cara Kerja</p>
            <h2 className="dashboard-heading">Tiga langkah, langsung jadi</h2>
          </div>
        </div>
        <div className="dashboard-steps-grid">
          <div className="dashboard-step-card">
            <div className="dashboard-step-top">
              <span className="dashboard-step-num tabular-nums">01</span>
              <Grid2x2 size={20} strokeWidth={1.9} aria-hidden="true" />
            </div>
            <h3 className="dashboard-step-title">Pilih gaya strip</h3>
            <p className="dashboard-step-desc">
              Pilih dari {templates.length} template 2, 3, 4, atau 5 foto — termasuk kolase polaroid, strip ganda, dan efek pop-out.
            </p>
          </div>
          <div className="dashboard-step-card">
            <div className="dashboard-step-top">
              <span className="dashboard-step-num tabular-nums">02</span>
              <Camera size={20} strokeWidth={1.9} aria-hidden="true" />
            </div>
            <h3 className="dashboard-step-title">Pose &amp; jepret</h3>
            <p className="dashboard-step-desc">
              Gunakan kamera browser dengan timer 3, 5, atau 10 detik. Tidak ada kamera? Unggah foto langsung dari galeri perangkat.
            </p>
          </div>
          <div className="dashboard-step-card">
            <div className="dashboard-step-top">
              <span className="dashboard-step-num tabular-nums">03</span>
              <Download size={20} strokeWidth={1.9} aria-hidden="true" />
            </div>
            <h3 className="dashboard-step-title">Atur &amp; unduh PNG</h3>
            <p className="dashboard-step-desc">
              Ganti warna bingkai, filter, dan judul bawah strip, lalu unduh hasil resolusi penuh atau simpan otomatis ke galeri lokal.
            </p>
          </div>
        </div>
      </section>

      {/* Recent Local Gallery */}
      <section className="dashboard-section" aria-label="Galeri hasil terbaru">
        <div className="dashboard-section-head">
          <div>
            <p className="dashboard-eyebrow">
              <Images size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Galeri Lokal</span>
            </p>
            <h2 className="dashboard-heading">
              {recentItems.length > 0 ? 'Hasil jepretan terbarumu' : 'Ruang kenangan masih kosong'}
            </h2>
          </div>
          {recentItems.length > 0 && (
            <button type="button" className="btn-secondary" onClick={onOpenGallery}>
              <span>Lihat semua ({gallery.length})</span>
              <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        {recentItems.length > 0 ? (
          <div className="dashboard-recent-grid">
            {recentItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="dashboard-recent-card"
                onClick={onOpenGallery}
                aria-label={`Lihat hasil ${item.templateName}`}
              >
                <img src={item.dataUrl} alt={item.templateName} loading="lazy" />
                <div className="dashboard-recent-meta">
                  <span className="dashboard-recent-title">{item.templateName}</span>
                  <span className="dashboard-recent-date">{formatIndonesianDate(item.createdAt)}</span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty-gallery">
            <p className="dashboard-sub" style={{ maxWidth: '48ch' }}>
              Setiap strip foto yang selesai dibuat otomatis tersimpan aman di browser ini tanpa diunggah ke server.
            </p>
            <button type="button" className="btn-primary" onClick={onStartQuick}>
              <Camera size={18} strokeWidth={2.2} aria-hidden="true" />
              <span>Mulai sesi pertama</span>
            </button>
          </div>
        )}
      </section>

      {/* Closing CTA Banner */}
      <footer className="dashboard-footer-cta">
        <div>
          <h2 className="dashboard-footer-title">Siap buat strip fotomu sendiri?</h2>
          <p className="dashboard-footer-sub">
            <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
            <span>Semua foto diproses lokal di perangkatmu — cepat, gratis, dan privat.</span>
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={onStartQuick}>
          <Camera size={18} strokeWidth={2.2} aria-hidden="true" />
          <span>Mulai foto sekarang</span>
        </button>
      </footer>
    </div>
  );
}
