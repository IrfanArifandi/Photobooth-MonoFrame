import { useEffect, useState } from 'react';
import { SAMPLE_PHOTOS } from '../lib/templates';
import { renderStripToCanvas } from '../lib/canvasExport';
import type { FilterId, StripTemplate } from '../types';

interface StripArtworkProps {
  template: StripTemplate;
  altPrefix?: string;
  filterId?: FilterId;
  frameId?: string;
}

/**
 * Renders an exact miniature canvas preview so every card across the app
 * matches the real high-res PNG export 1:1.
 */
export function StripArtwork({ template, altPrefix, filterId, frameId }: StripArtworkProps) {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    const photos = template.sampleIndices.map((idx) => SAMPLE_PHOTOS[idx % SAMPLE_PHOTOS.length]);

    renderStripToCanvas({
      template,
      photos,
      filterId: filterId ?? template.defaultFilter,
      frameId: frameId ?? template.defaultFrameId,
      width: 320,
    })
      .then((canvas) => {
        if (!active) return;
        setSrc(canvas.toDataURL('image/jpeg', 0.88));
      })
      .catch(() => {
        // Leave placeholder frame
      });

    return () => {
      active = false;
    };
  }, [template, filterId, frameId]);

  return (
    <div className="strip-art-9x16">
      {src ? (
        <img src={src} alt={altPrefix ?? template.name} loading="lazy" decoding="async" />
      ) : (
        <div className="strip-art-skeleton" aria-hidden="true" />
      )}
    </div>
  );
}
