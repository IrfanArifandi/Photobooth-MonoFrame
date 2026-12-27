import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Camera, Grid2x2, Sparkles, X } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { supportsWebGL, useIsMobile, usePrefersReducedMotion } from '../lib/webgl';
import { getFilterById, getFrameById } from '../lib/templates';
import type { StripTemplate } from '../types';
import type { VortexCardItem } from './VortexScene';
import { StaticVortexGrid } from './StaticVortexGrid';
import { StripArtwork } from './StripArtwork';

gsap.registerPlugin(ScrollTrigger);

const LazyVortexScene = lazy(() =>
  import('./VortexScene').then((mod) => ({ default: mod.VortexScene })),
);

interface VortexHeroProps {
  templates: StripTemplate[];
  onUseTemplate: (template: StripTemplate) => void;
  onStartQuick: () => void;
  onBrowseTemplates: () => void;
}

export function VortexHero({
  templates,
  onUseTemplate,
  onStartQuick,
  onBrowseTemplates,
}: VortexHeroProps) {
  const isMobile = useIsMobile(768);
  const prefersReducedMotion = usePrefersReducedMotion();
  const [hasWebGL, setHasWebGL] = useState<boolean>(() => supportsWebGL());
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hoveredInstanceId, setHoveredInstanceId] = useState<string | null>(null);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(true);

  const trackRef = useRef<HTMLElement>(null);

  // Fill the spiral tunnel gracefully by echoing the templates (12 cards desktop, 6 mobile for 6 templates)
  const spiralItems = useMemo<VortexCardItem[]>(() => {
    const targetCopies = templates.length >= 5 ? (isMobile ? 1 : 2) : isMobile ? 2 : 3;
    const out: VortexCardItem[] = [];
    for (let c = 0; c < targetCopies; c++) {
      templates.forEach((tpl, idx) => {
        out.push({
          instanceId: `${tpl.id}-${c}-${idx}`,
          template: tpl,
        });
      });
    }
    return out;
  }, [templates, isMobile]);

  const hoveredItem = useMemo(
    () => spiralItems.find((item) => item.instanceId === hoveredInstanceId) ?? null,
    [spiralItems, hoveredInstanceId],
  );

  const selectedItem = useMemo(
    () => spiralItems.find((item) => item.instanceId === selectedInstanceId) ?? null,
    [spiralItems, selectedInstanceId],
  );

  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || !hasWebGL || prefersReducedMotion) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.45,
      onUpdate: (self) => {
        setScrollProgress(self.progress);
      },
    });

    return () => {
      trigger.kill();
    };
  }, [hasWebGL, prefersReducedMotion, isMobile]);

  useEffect(() => {
    if (!selectedInstanceId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedInstanceId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedInstanceId]);

  if (!hasWebGL || prefersReducedMotion) {
    return (
      <StaticVortexGrid
        templates={templates}
        onSelectTemplate={(tpl) => onUseTemplate(tpl)}
        onStartQuick={onStartQuick}
        onBrowseTemplates={onBrowseTemplates}
      />
    );
  }

  return (
    <section
      ref={trackRef}
      className="vortex-scroll-track"
      aria-label="Beranda MonoFrame — gulir untuk masuk ke terowongan template"
    >
      <div className="vortex-sticky">
        {/* Keyboard-accessible chips for the 3 unique templates */}
        <div className="vortex-kbd-strip" role="group" aria-label="Pilih template strip lewat keyboard">
          {templates.map((tpl) => {
            const matching = spiralItems.find((it) => it.template.id === tpl.id);
            if (!matching) return null;
            return (
              <button
                key={tpl.id}
                type="button"
                className="vortex-kbd-chip"
                onFocus={() => setHoveredInstanceId(matching.instanceId)}
                onBlur={() =>
                  setHoveredInstanceId((prev) => (prev === matching.instanceId ? null : prev))
                }
                onClick={() => setSelectedInstanceId(matching.instanceId)}
              >
                {tpl.name} ({tpl.slotCount} foto)
              </button>
            );
          })}
        </div>

        <div className="vortex-canvas-layer">
          <Suspense
            fallback={
              <div className="vortex-loading" role="status" aria-label="Memuat terowongan 3D">
                <div className="flash-dot-core" />
              </div>
            }
          >
            <LazyVortexScene
              items={spiralItems}
              scrollProgress={scrollProgress}
              selectedInstanceId={selectedInstanceId}
              hoveredInstanceId={hoveredInstanceId}
              isVisible={isVisible}
              isMobile={isMobile}
              onHover={setHoveredInstanceId}
              onSelect={setSelectedInstanceId}
              onContextLost={() => setHasWebGL(false)}
            />
          </Suspense>
        </div>

        <div className="vortex-vignette" aria-hidden="true" />

        {hoveredItem && !selectedItem && (
          <div className="vortex-hover-pill" role="status" aria-live="polite">
            <span className="dot" aria-hidden="true" />
            <span>{hoveredItem.template.name}</span>
            <span style={{ color: 'var(--muted)', fontWeight: 500 }}>
              · {hoveredItem.template.slotCount} foto
            </span>
          </div>
        )}

        <div className="vortex-hero-overlay">
          <div className="scroll-cue" aria-hidden="true">
            <ArrowDown size={14} strokeWidth={2.2} />
            <span>Scroll untuk melihat {templates.length} template &amp; fitur</span>
            <span className="vortex-progress-bar">
              <span
                className="vortex-progress-fill"
                style={{
                  display: 'block',
                  transform: `scaleX(${Math.max(0.08, scrollProgress)})`,
                }}
              />
            </span>
          </div>

          <div className="vortex-headline-row">
            <h1 className="hero-title">Masuk, pose, jepret.</h1>

            <div className="vortex-cta-group">
              <p className="vortex-subnote">
                Klik satu kartu yang berpusar atau langsung mulai. Foto diproses di perangkat Anda.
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
        </div>
      </div>

      {selectedItem && (
        <div
          className="detached-card-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detached-template-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedInstanceId(null);
          }}
        >
          <div className="detached-card-panel">
            <StripArtwork template={selectedItem.template} altPrefix={selectedItem.template.name} />
            <div className="detached-card-info">
              <h2 id="detached-template-title" className="detached-card-title">
                {selectedItem.template.name}
              </h2>
              <p className="detached-card-meta">
                {selectedItem.template.slotCount} foto · Filter{' '}
                {getFilterById(selectedItem.template.defaultFilter).name} · Bingkai{' '}
                {getFrameById(selectedItem.template.defaultFrameId).name}
              </p>
              <p className="detached-card-tagline">{selectedItem.template.tagline}</p>

              <div className="detached-card-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    const tpl = selectedItem.template;
                    setSelectedInstanceId(null);
                    onUseTemplate(tpl);
                  }}
                >
                  <Sparkles size={17} strokeWidth={2.2} aria-hidden="true" />
                  <span>Pakai template ini</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setSelectedInstanceId(null)}
                >
                  <X size={17} strokeWidth={2} aria-hidden="true" />
                  <span>Tutup</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
