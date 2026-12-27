import { Camera, Grid2x2 } from 'lucide-react';
import type { StripTemplate } from '../types';
import { StripArtwork } from './StripArtwork';

interface StaticVortexGridProps {
  templates: StripTemplate[];
  onSelectTemplate: (template: StripTemplate) => void;
  onStartQuick: () => void;
  onBrowseTemplates: () => void;
}

export function StaticVortexGrid({
  templates,
  onSelectTemplate,
  onStartQuick,
  onBrowseTemplates,
}: StaticVortexGridProps) {
  return (
    <section className="vortex-scroll-track is-static" aria-label="Galeri template MonoFrame">
      <div className="static-vortex-wrap">
        <div className="static-hero-head">
          <div>
            <h1 className="hero-title">Masuk, pose, jepret.</h1>
          </div>
          <div className="vortex-cta-group">
            <p className="vortex-subnote">
              Pilih satu strip foto di bawah, atur timer, lalu unduh hasilnya. Semua diproses langsung di perangkat Anda.
            </p>
            <div className="vortex-cta-buttons">
              <button type="button" className="btn-primary" onClick={onStartQuick}>
                <Camera size={18} strokeWidth={2.2} aria-hidden="true" />
                <span>Mulai foto</span>
              </button>
              <button type="button" className="btn-secondary" onClick={onBrowseTemplates}>
                <Grid2x2 size={18} strokeWidth={2} aria-hidden="true" />
                <span>Pilih template</span>
              </button>
            </div>
          </div>
        </div>

        <div className="static-strip-grid">
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className="static-strip-tile"
              onClick={() => onSelectTemplate(tpl)}
            >
              <StripArtwork template={tpl} altPrefix={tpl.name} />
              <span className="static-strip-name">{tpl.name}</span>
              <span className="static-strip-meta">{tpl.slotCount} foto</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
