import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { SlotCount, StripTemplate } from '../types';
import { getFilterById, getFrameById } from '../lib/templates';
import { StripArtwork } from './StripArtwork';

interface TemplatePickerProps {
  templates: StripTemplate[];
  selectedTemplate: StripTemplate;
  onSelect: (template: StripTemplate) => void;
  onContinue: () => void;
  onBack: () => void;
}

type CountFilter = 'all' | SlotCount;

const COUNT_OPTIONS: { value: CountFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 2, label: '2 foto' },
  { value: 3, label: '3 foto' },
  { value: 4, label: '4 foto' },
  { value: 5, label: '5 foto' },
];

export function TemplatePicker({
  templates,
  selectedTemplate,
  onSelect,
  onContinue,
  onBack,
}: TemplatePickerProps) {
  const [countFilter, setCountFilter] = useState<CountFilter>('all');

  const filtered = useMemo(
    () =>
      countFilter === 'all'
        ? templates
        : templates.filter((tpl) => tpl.slotCount === countFilter),
    [templates, countFilter],
  );

  return (
    <main className="page-container">
      <div className="page-top-nav">
        <button type="button" className="btn-ghost" onClick={onBack}>
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          <span>Kembali</span>
        </button>
      </div>

      <div className="page-header">
        <h1 className="page-title">Pilih template</h1>
        <p className="page-lead">
          Tentukan jumlah foto dan gaya bingkai awal. Warna bingkai serta filter tetap bisa diubah setelah berfoto.
        </p>
      </div>

      <div className="filter-pills" role="group" aria-label="Filter jumlah foto">
        {COUNT_OPTIONS.map((opt) => (
          <button
            key={String(opt.value)}
            type="button"
            className={`pill-btn${countFilter === opt.value ? ' is-active' : ''}`}
            onClick={() => setCountFilter(opt.value)}
            aria-pressed={countFilter === opt.value}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="template-grid" role="listbox" aria-label="Daftar template strip foto">
        {filtered.map((tpl) => {
          const isSelected = tpl.id === selectedTemplate.id;
          return (
            <button
              key={tpl.id}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={`template-card${isSelected ? ' is-selected' : ''}`}
              onClick={() => onSelect(tpl)}
            >
              {isSelected && (
                <span className="template-check" aria-hidden="true">
                  <Check size={16} strokeWidth={3} />
                </span>
              )}
              <div className="template-strip-box">
                <StripArtwork template={tpl} altPrefix={tpl.name} />
              </div>
              <div className="template-card-meta">
                <p className="template-card-title">{tpl.name}</p>
                <p className="template-card-desc">
                  {tpl.slotCount} foto · {getFilterById(tpl.defaultFilter).name} ·{' '}
                  {getFrameById(tpl.defaultFrameId).name}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="sticky-action-bar">
        <div>
          <p className="template-card-title">{selectedTemplate.name}</p>
          <p className="template-card-desc">
            {selectedTemplate.slotCount} foto · {getFrameById(selectedTemplate.defaultFrameId).name}
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={onContinue}>
          <span>Lanjut ke kamera</span>
          <ArrowRight size={18} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}
