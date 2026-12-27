import * as THREE from 'three';
import { SAMPLE_PHOTOS } from './templates';
import { renderStripToCanvas } from './canvasExport';
import type { StripTemplate } from '../types';

/**
 * Generates crisp WebGL textures (max 288px wide / 512px tall, <= 512px limit per design.md)
 * directly from the exact 9:16 template Canvas renderer.
 */
export async function buildTemplateTexture(template: StripTemplate): Promise<THREE.CanvasTexture> {
  const photos = template.sampleIndices.map(
    (idx) => SAMPLE_PHOTOS[idx % SAMPLE_PHOTOS.length],
  );

  const canvas = await renderStripToCanvas({
    template,
    photos,
    filterId: template.defaultFilter,
    frameId: template.defaultFrameId,
    width: 320,
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function buildPlaceholderTexture(frameBg: string, border: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 180;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = frameBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
