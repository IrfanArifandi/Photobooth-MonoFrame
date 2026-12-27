export interface PersonCutoutResult {
  canvas: HTMLCanvasElement;
  /** Normalized bounding box (0..1) of the segmented person inside canvas */
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  /** Fraction of pixels classified as person (0..1) */
  coverage: number;
}

type SegmenterLike = {
  segment: (image: TexImageSource | HTMLCanvasElement) => {
    confidenceMasks?: Array<{
      width: number;
      height: number;
      getAsFloat32Array: () => Float32Array;
      close: () => void;
    }>;
    close: () => void;
  };
};

const MAX_CACHE_ENTRIES = 24;
const MAX_CUTOUT_DIM = 960;

let segmenterPromise: Promise<SegmenterLike | null> | null = null;
const cutoutCache = new Map<string, Promise<PersonCutoutResult | null>>();

function getAssetBase(): string {
  const base = import.meta.env.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

async function loadSegmenter(): Promise<SegmenterLike | null> {
  if (typeof window === 'undefined') return null;

  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      try {
        const visionMod = await import('@mediapipe/tasks-vision');
        const assetBase = getAssetBase();
        const wasmRoot = `${assetBase}mediapipe/wasm`;
        const modelPath = `${assetBase}mediapipe/selfie_segmenter.tflite`;

        const fileset = await visionMod.FilesetResolver.forVisionTasks(wasmRoot);

        try {
          return await visionMod.ImageSegmenter.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath: modelPath,
              delegate: 'GPU',
            },
            runningMode: 'IMAGE',
            outputCategoryMask: false,
            outputConfidenceMasks: true,
          });
        } catch {
          // Graceful fallback to CPU when WebGL delegate isn't supported
          return await visionMod.ImageSegmenter.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath: modelPath,
              delegate: 'CPU',
            },
            runningMode: 'IMAGE',
            outputCategoryMask: false,
            outputConfidenceMasks: true,
          });
        }
      } catch {
        return null;
      }
    })();
  }

  return segmenterPromise;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Computes a clean RGBA cutout of the person(s) in an image completely on-device
 * using MediaPipe Selfie Segmenter bundled in /public/mediapipe.
 */
async function computePersonCutout(img: HTMLImageElement): Promise<PersonCutoutResult | null> {
  const segmenter = await loadSegmenter();
  if (!segmenter) return null;

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (srcW <= 0 || srcH <= 0) return null;

  const scale = Math.min(1, MAX_CUTOUT_DIM / Math.max(srcW, srcH));
  const cw = Math.max(1, Math.round(srcW * scale));
  const ch = Math.max(1, Math.round(srcH * scale));

  // Prepare resized source canvas for crisp, consistent segmentation speed
  const workCanvas = document.createElement('canvas');
  workCanvas.width = cw;
  workCanvas.height = ch;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) return null;
  workCtx.drawImage(img, 0, 0, cw, ch);

  let result: ReturnType<SegmenterLike['segment']> | null = null;
  try {
    result = segmenter.segment(workCanvas);
    const masks = result.confidenceMasks;
    if (!masks || masks.length === 0) return null;

    // For binary selfie_segmenter, mask[0] is foreground/person probability.
    // For multiclass models (if ever swapped), mask[0] is background, so handle both.
    const isSingleMask = masks.length === 1;
    const rawMask = isSingleMask ? masks[0] : masks[0];
    const mw = rawMask.width;
    const mh = rawMask.height;
    const floats = rawMask.getAsFloat32Array();

    // Build low-res alpha canvas first, then upscale smoothly onto full cutout canvas
    const smallMaskCanvas = document.createElement('canvas');
    smallMaskCanvas.width = mw;
    smallMaskCanvas.height = mh;
    const smallCtx = smallMaskCanvas.getContext('2d');
    if (!smallCtx) return null;

    const maskImgData = smallCtx.createImageData(mw, mh);
    const mData = maskImgData.data;

    let fgSum = 0;
    for (let i = 0; i < floats.length; i++) {
      const p = isSingleMask ? floats[i] : 1 - floats[i];
      const alpha = smoothstep(0.36, 0.72, p);
      fgSum += alpha;
      const o = i * 4;
      mData[o] = 255;
      mData[o + 1] = 255;
      mData[o + 2] = 255;
      mData[o + 3] = Math.round(alpha * 255);
    }

    const avgRatio = fgSum / Math.max(1, floats.length);
    // Sanity check: ignore empty masks or masks covering literally everything
    if (avgRatio < 0.04) {
      return null;
    }

    smallCtx.putImageData(maskImgData, 0, 0);

    // Upscale mask with bilinear smoothing & subtle edge refinement
    const fullMaskCanvas = document.createElement('canvas');
    fullMaskCanvas.width = cw;
    fullMaskCanvas.height = ch;
    const fmCtx = fullMaskCanvas.getContext('2d');
    if (!fmCtx) return null;
    fmCtx.imageSmoothingEnabled = true;
    fmCtx.imageSmoothingQuality = 'high';
    fmCtx.filter = 'blur(1px)';
    fmCtx.drawImage(smallMaskCanvas, 0, 0, cw, ch);
    fmCtx.filter = 'none';

    // Tightly compute normalized bounding box from upscaled mask
    const fmData = fmCtx.getImageData(0, 0, cw, ch).data;
    let minX = cw;
    let minY = ch;
    let maxX = 0;
    let maxY = 0;
    let solidCount = 0;

    // Sample on a 2px stride for speed
    for (let y = 0; y < ch; y += 2) {
      const rowOffset = y * cw * 4;
      for (let x = 0; x < cw; x += 2) {
        const a = fmData[rowOffset + x * 4 + 3];
        if (a > 128) {
          solidCount++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (solidCount < 20 || maxX <= minX || maxY <= minY) {
      return null;
    }

    // Apply mask to source image via destination-in compositing
    const cutoutCanvas = document.createElement('canvas');
    cutoutCanvas.width = cw;
    cutoutCanvas.height = ch;
    const cCtx = cutoutCanvas.getContext('2d');
    if (!cCtx) return null;

    cCtx.drawImage(workCanvas, 0, 0, cw, ch);
    cCtx.globalCompositeOperation = 'destination-in';
    cCtx.drawImage(fullMaskCanvas, 0, 0, cw, ch);
    cCtx.globalCompositeOperation = 'source-over';

    return {
      canvas: cutoutCanvas,
      minX: minX / cw,
      minY: minY / ch,
      maxX: maxX / cw,
      maxY: maxY / ch,
      coverage: (solidCount * 4) / (cw * ch),
    };
  } catch {
    return null;
  } finally {
    if (result) {
      result.confidenceMasks?.forEach((m) => {
        try {
          m.close();
        } catch {
          // Ignore already closed mask
        }
      });
      try {
        result.close();
      } catch {
        // Ignore already closed result
      }
    }
  }
}

export function getPersonCutout(
  img: HTMLImageElement,
  cacheKey?: string,
): Promise<PersonCutoutResult | null> {
  const key = cacheKey || img.currentSrc || img.src;
  if (!key) {
    return computePersonCutout(img);
  }

  const cached = cutoutCache.get(key);
  if (cached) {
    // Refresh LRU order
    cutoutCache.delete(key);
    cutoutCache.set(key, cached);
    return cached;
  }

  const pending = computePersonCutout(img).then((res) => {
    // Don't keep transient null failures cached forever if segmenter failed temporarily
    if (!res) {
      cutoutCache.delete(key);
    }
    return res;
  });

  if (cutoutCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cutoutCache.keys().next().value;
    if (oldestKey !== undefined) {
      cutoutCache.delete(oldestKey);
    }
  }
  cutoutCache.set(key, pending);
  return pending;
}
