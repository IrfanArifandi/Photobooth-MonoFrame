import { formatIndonesianDate, getFilterById, getFrameById } from './templates';
import { getPersonCutout, type PersonCutoutResult } from './personCutout';
import type { FilterId, FrameOption, StripTemplate } from '../types';

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [17, 18, 22];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function isLightColor(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58;
}

function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp(r * factor);
  const ng = clamp(g * factor);
  const nb = clamp(b * factor);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

function getPairedStripTheme(frame: FrameOption) {
  switch (frame.id) {
    case 'gelap':
      return {
        leftBg: '#111216',
        leftText: '#F3F5FA',
        leftBorder: '#2B2E38',
        rightBg: '#ECEEF2',
        rightText: '#111216',
        rightBorder: '#111216',
      };
    case 'krem':
      return {
        leftBg: '#FAF2E4',
        leftText: '#5B141A',
        leftBorder: '#5B141A',
        rightBg: '#5B141A',
        rightText: '#FAF2E4',
        rightBorder: '#FFFFFF',
      };
    case 'galeri-putih':
      return {
        leftBg: '#F4F5F7',
        leftText: '#1D1F26',
        leftBorder: '#1D1F26',
        rightBg: '#1D1F26',
        rightText: '#F4F5F7',
        rightBorder: '#FFFFFF',
      };
    case 'koran':
      return {
        leftBg: '#ECE9E1',
        leftText: '#19191B',
        leftBorder: '#19191B',
        rightBg: '#2A2926',
        rightText: '#ECE9E1',
        rightBorder: '#ECE9E1',
      };
    case 'burgundy':
    default:
      return {
        leftBg: frame.bg,
        leftText: frame.text,
        leftBorder: '#FFFFFF',
        rightBg: '#FAF2E4',
        rightText: frame.bg,
        rightBorder: frame.bg,
      };
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

async function ensureFontsReady() {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200)),
      ]);
    } catch {
      // Proceed with fallback fonts if browser rejects
    }
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  radius: number,
  cssFilter: string,
) {
  ctx.save();
  if (radius > 0) {
    drawRoundedRect(ctx, dx, dy, dw, dh, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(dx, dy, dw, dh);
    ctx.clip();
  }

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const dstRatio = dw / Math.max(1, dh);

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > dstRatio) {
    sw = img.naturalHeight * dstRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / dstRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.filter = cssFilter === 'none' ? 'none' : cssFilter;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.filter = 'none';
  ctx.restore();
}

function drawBwBackgroundGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  images: (HTMLImageElement | null)[],
  cols: number,
  rows: number,
  brightness = 0.72,
  tintHex?: string,
  tintAlpha = 0,
) {
  ctx.fillStyle = tintHex ? shadeHex(tintHex, 0.45) : '#18181B';
  ctx.fillRect(0, 0, w, h);

  const valid = images.filter((im): im is HTMLImageElement => Boolean(im));
  if (valid.length === 0) return;

  const cellW = w / cols;
  const cellH = h / rows;

  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const img = valid[idx % valid.length];
      idx++;
      drawCoverImage(
        ctx,
        img,
        c * cellW,
        r * cellH,
        cellW + 1,
        cellH + 1,
        0,
        `grayscale(1) contrast(1.1) brightness(${brightness})`,
      );
    }
  }

  // Optional subtle color tint synced with selected frame color
  if (tintHex && tintAlpha > 0) {
    ctx.fillStyle = hexToRgba(tintHex, tintAlpha);
    ctx.fillRect(0, 0, w, h);
  }

  // Soft vignette for crisp foreground pop
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.15, w * 0.5, h * 0.5, h * 0.65);
  vig.addColorStop(0, 'rgba(0,0,0,0.04)');
  vig.addColorStop(1, 'rgba(0,0,0,0.44)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

/**
 * Draws a crisp stylized Spotify-style music waveform scan code bar
 */
function drawMusicScanBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  waveColor = '#FAF2E4',
) {
  ctx.save();
  ctx.fillStyle = color;

  // Left circular waveform disc icon
  const r = h * 0.44;
  const cx = x + r;
  const cy = y + h * 0.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Three curved sound waves inside circle
  ctx.strokeStyle = waveColor;
  ctx.lineCap = 'round';
  [0.52, 0.34, 0.17].forEach((scale, idx) => {
    ctx.lineWidth = Math.max(1.2, h * (0.095 - idx * 0.015));
    ctx.beginPath();
    ctx.arc(cx - r * 0.06, cy + r * (0.65 - idx * 0.18), r * scale * 1.4, Math.PI * 1.24, Math.PI * 1.78);
    ctx.stroke();
  });

  // Sound wave bars
  const heights = [0.22, 0.45, 0.72, 0.34, 0.88, 0.54, 0.38, 0.96, 0.6, 0.44, 0.82, 0.92, 0.5, 0.76, 0.36, 0.68, 0.42, 0.86, 0.52, 0.24];
  const barAreaX = x + r * 2.55;
  const barAreaW = w - r * 2.55;
  const step = barAreaW / heights.length;
  const barW = step * 0.56;

  heights.forEach((ratio, idx) => {
    const bh = Math.max(barW, h * 0.88 * ratio);
    const bx = barAreaX + idx * step;
    const by = cy - bh / 2;
    drawRoundedRect(ctx, bx, by, barW, bh, barW / 2);
    ctx.fill();
  });

  ctx.restore();
}

/**
 * Draws glossy illustrated black vinyl disc
 */
function drawVinylDisc(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = radius * 0.3;
  ctx.shadowOffsetY = radius * 0.08;

  ctx.fillStyle = '#090A0D';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Grooves sheen
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  const sheen = ctx.createConicGradient(-0.6, cx, cy);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.12, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(0.24, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.62, 'rgba(255,255,255,0.18)');
  sheen.addColorStop(0.74, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  for (let i = 0.42; i < 0.96; i += 0.055) {
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = Math.max(0.8, radius * 0.012);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * i, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Cream label & center hole
  ctx.fillStyle = '#F2EFE8';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#18181B';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.075, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * TEMPLATE 1: "About You" (matching tamplate 1)
 * Editorial newspaper & album collage behind a tilted B&W 35mm film strip (4 photos)
 */
function drawFilmAboutTemplate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  loadedImages: (HTMLImageElement | null)[],
  options: ComposeStripOptions,
) {
  const filter = getFilterById(options.filterId);
  const frame = getFrameById(options.frameId);
  const isLightFrame = isLightColor(frame.bg);
  const ts = options.timestamp ?? Date.now();
  const d = new Date(ts);
  const stampText = `${String(d.getHours()).padStart(2, '0')} ${String(d.getMinutes()).padStart(2, '0')} 00`;

  // Backdrop follows selected frame color with subtle depth
  ctx.fillStyle = frame.id === 'gelap' ? '#25262A' : isLightFrame ? shadeHex(frame.bg, 0.88) : frame.bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle gingham bottom-left tint matching reference
  ctx.save();
  ctx.fillStyle = isLightFrame ? shadeHex(frame.bg, 0.96) : '#ECECE8';
  ctx.fillRect(0, h * 0.72, w * 0.55, h * 0.28);
  ctx.fillStyle = isLightFrame ? hexToRgba(frame.border, 0.6) : 'rgba(210, 212, 208, 0.55)';
  const tile = w * 0.06;
  for (let y = h * 0.72; y < h; y += tile * 2) {
    ctx.fillRect(0, y, w * 0.55, tile);
  }
  for (let x = 0; x < w * 0.55; x += tile * 2) {
    ctx.fillRect(x, h * 0.72, tile, h * 0.28);
  }
  ctx.restore();

  // Tilted white editorial newspaper background sheet
  ctx.save();
  ctx.translate(w * 0.36, h * 0.41);
  ctx.rotate(-0.075);
  const nw = w * 1.12;
  const nh = h * 0.88;
  ctx.fillStyle = frame.id === 'koran' ? frame.bg : '#F7F7F3';
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = w * 0.04;
  ctx.fillRect(-nw / 2, -nh / 2, nw, nh);
  ctx.shadowBlur = 0;

  const left = -nw / 2 + w * 0.09;
  const top = -nh / 2 + h * 0.025;
  const contentW = nw - w * 0.18;

  // Masthead bar
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = Math.max(1.2, w * 0.0028);
  ctx.beginPath();
  ctx.moveTo(left, top + h * 0.036);
  ctx.lineTo(left + contentW, top + h * 0.036);
  ctx.moveTo(left, top + h * 0.07);
  ctx.lineTo(left + contentW, top + h * 0.07);
  ctx.stroke();

  ctx.fillStyle = '#1F2024';
  ctx.font = `600 ${Math.round(w * 0.024)}px "Playfair Display", Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('HIT RECORDS', left, top + h * 0.053);
  ctx.textAlign = 'center';
  ctx.fillText('BEING FUNNY IN FOREIGN LANGUAGE', left + contentW * 0.48, top + h * 0.053);
  ctx.textAlign = 'right';
  ctx.fillText(formatIndonesianDate(ts), left + contentW, top + h * 0.053);

  // Giant headline "ABOUT YOU"
  ctx.fillStyle = '#111214';
  ctx.textAlign = 'left';
  ctx.font = `700 ${Math.round(w * 0.118)}px "Playfair Display", Georgia, serif`;
  ctx.fillText('ABOUT YOU', left, top + h * 0.125);

  // Mini monochrome album cover box (uses user's photo #1 if available)
  const miniBoxY = top + h * 0.175;
  const miniBoxW = w * 0.36;
  const miniBoxH = h * 0.25;
  ctx.fillStyle = '#E6E6E2';
  ctx.fillRect(left, miniBoxY, miniBoxW, miniBoxH);
  if (loadedImages[0]) {
    drawCoverImage(
      ctx,
      loadedImages[0],
      left + w * 0.018,
      miniBoxY + w * 0.03,
      miniBoxW - w * 0.036,
      miniBoxH * 0.62,
      0,
      'grayscale(1) contrast(1.2)',
    );
  }
  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(w * 0.028)}px "Figtree", sans-serif`;
  ctx.fillText('MONOFRAME', left + w * 0.02, miniBoxY + miniBoxH * 0.77);
  ctx.font = `400 ${Math.round(w * 0.018)}px "Figtree", sans-serif`;
  ctx.fillText('01. HAPPINESS  02. ABOUT YOU', left + w * 0.02, miniBoxY + miniBoxH * 0.85);
  ctx.fillText('03. MOMENT  04. FOREVER', left + w * 0.02, miniBoxY + miniBoxH * 0.91);

  // Second editorial B&W snippet peeking beside album cover
  if (loadedImages[1]) {
    drawCoverImage(
      ctx,
      loadedImages[1],
      left + miniBoxW + w * 0.02,
      miniBoxY,
      w * 0.28,
      miniBoxH,
      0,
      'grayscale(1) contrast(1.15) brightness(0.82)',
    );
  }

  // Quoted headline
  const lyricHeadY = miniBoxY + miniBoxH + h * 0.035;
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = Math.max(1, w * 0.0024);
  ctx.beginPath();
  ctx.moveTo(left, lyricHeadY - h * 0.018);
  ctx.lineTo(left + contentW * 0.65, lyricHeadY - h * 0.018);
  ctx.moveTo(left, lyricHeadY + h * 0.02);
  ctx.lineTo(left + contentW * 0.65, lyricHeadY + h * 0.02);
  ctx.stroke();

  ctx.fillStyle = '#141518';
  ctx.font = `700 ${Math.round(w * 0.031)}px "Figtree", sans-serif`;
  ctx.fillText('"DO YOU THINK I HAVE FORGOTTEN?"', left, lyricHeadY + h * 0.001);

  // Two-column lyric paragraph
  const bodyY = lyricHeadY + h * 0.048;
  ctx.fillStyle = '#26272B';
  ctx.font = `500 ${Math.round(w * 0.0255)}px "Playfair Display", Georgia, serif`;
  const leftLines = [
    'I know a place. It’s',
    'somewhere I go when I',
    'need to remember your',
    'face. We get married in',
    'our heads. Something to',
    'do while we try to recall',
    'how we met. Do you',
    'think I have forgotten?',
    'Do you think I have',
    'forgotten? You and I',
    'were alive (don’t let go).',
  ];
  const lineH = h * 0.0245;
  leftLines.forEach((line, idx) => {
    ctx.fillText(line, left, bodyY + idx * lineH);
  });

  const rightLines = [
    'Hold on and hope',
    'we’ll find our way',
    'in the end. Do you',
    'think I have',
    'forgotten about',
    'you? Nothing to',
    'do, I could lay',
    'and just look in',
    'your eyes. Wait,',
    'and pretend.',
  ];
  rightLines.forEach((line, idx) => {
    ctx.fillText(line, left + w * 0.34, bodyY + idx * lineH);
  });

  ctx.fillStyle = '#33343A';
  ctx.font = `600 ${Math.round(w * 0.022)}px "Playfair Display", Georgia, serif`;
  ctx.fillText('VOL. 1... NO. 1', left + w * 0.02, bodyY + h * 0.295);
  ctx.restore();

  // Bottom-left dark music player snippet
  ctx.save();
  ctx.translate(w * 0.02, h * 0.77);
  ctx.rotate(-0.07);
  const mpW = w * 0.48;
  const mpH = h * 0.25;
  ctx.fillStyle = '#4B4C4F';
  drawRoundedRect(ctx, 0, 0, mpW, mpH, w * 0.02);
  ctx.fill();
  ctx.fillStyle = '#F5F5F7';
  ctx.font = `700 ${Math.round(w * 0.04)}px "Figtree", sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText('About You', w * 0.045, h * 0.048);
  ctx.fillStyle = '#D5D6DA';
  ctx.font = `500 ${Math.round(w * 0.028)}px "Figtree", sans-serif`;
  ctx.fillText('The 1975', w * 0.045, h * 0.082);
  ctx.restore();

  // Bottom-right dark tilted lyric card
  ctx.save();
  ctx.translate(w * 0.88, h * 0.67);
  ctx.rotate(-0.22);
  ctx.fillStyle = '#141518';
  drawRoundedRect(ctx, -w * 0.28, -h * 0.2, w * 0.56, h * 0.4, w * 0.03);
  ctx.fill();
  if (loadedImages[2]) {
    drawCoverImage(ctx, loadedImages[2], -w * 0.22, -h * 0.16, w * 0.24, w * 0.24, 6, 'grayscale(1)');
  }
  ctx.fillStyle = '#F3F5FA';
  ctx.textAlign = 'left';
  ctx.font = `700 ${Math.round(w * 0.046)}px "Figtree", sans-serif`;
  ctx.fillText('you think', -w * 0.2, h * 0.02);
  ctx.fillText('forgotten?', -w * 0.2, h * 0.068);
  ctx.fillText('think about', -w * 0.2, h * 0.116);
  ctx.fillText('you?', -w * 0.2, h * 0.164);
  ctx.restore();

  // FOREGROUND CENTERPIECE: Tilted 35mm film strip with 4 photos
  ctx.save();
  ctx.translate(w * 0.6, h * 0.51);
  ctx.rotate(0.095);

  const stripW = w * 0.54;
  const stripH = h * 0.82;
  ctx.shadowColor = 'rgba(0,0,0,0.52)';
  ctx.shadowBlur = w * 0.055;
  ctx.shadowOffsetX = -w * 0.012;
  ctx.shadowOffsetY = w * 0.022;
  ctx.fillStyle = frame.id === 'gelap' ? '#0D0E10' : frame.bg;
  ctx.fillRect(-stripW / 2, -stripH / 2, stripW, stripH);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = frame.border;
  ctx.lineWidth = Math.max(1.5, w * 0.003);
  ctx.strokeRect(-stripW / 2, -stripH / 2, stripW, stripH);

  // Vertical side timestamp text matching film reel edges
  const sideTextPositions = [-0.39, -0.21, -0.03, 0.15, 0.33];
  ctx.fillStyle = frame.text;
  ctx.font = `600 ${Math.round(w * 0.021)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  sideTextPositions.forEach((ratio) => {
    const sy = stripH * ratio;
    ctx.save();
    ctx.translate(-stripW * 0.435, sy);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(stampText, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(stripW * 0.435, sy + stripH * 0.02);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(stampText, 0, 0);
    ctx.restore();
  });

  // 4 photo frames inside the film strip
  const slotW = stripW * 0.74;
  const slotX = -slotW / 2;
  const slotTop = -stripH / 2 + stripH * 0.03;
  const slotGap = stripH * 0.022;
  const slotH = (stripH * 0.82 - slotGap * 3) / 4;

  for (let i = 0; i < 4; i++) {
    const sy = slotTop + i * (slotH + slotGap);
    ctx.fillStyle = frame.slotBg;
    ctx.fillRect(slotX, sy, slotW, slotH);
    const img = loadedImages[i];
    if (img) {
      drawCoverImage(ctx, img, slotX, sy, slotW, slotH, 0, filter.cssFilter);
    }
  }

  // Bottom strip wordmark
  const brand = options.caption?.trim() || options.template.footerLabel || 'Click It';
  ctx.fillStyle = frame.text;
  ctx.font = `700 ${Math.round(w * 0.068)}px "Bricolage Grotesque", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(brand, 0, stripH * 0.42);
  ctx.restore();

  // Top-right glossy vinyl record overlapping corner
  drawVinylDisc(ctx, w * 0.79, h * 0.11, w * 0.14);

  // Subtle metallic chrome knot accent bottom-left of strip
  ctx.save();
  ctx.translate(w * 0.24, h * 0.905);
  ctx.rotate(-0.45);
  const grad = ctx.createLinearGradient(-w * 0.12, 0, w * 0.12, 0);
  grad.addColorStop(0, '#E8EAEE');
  grad.addColorStop(0.32, '#1A1C22');
  grad.addColorStop(0.65, '#FFFFFF');
  grad.addColorStop(1, '#585C66');
  ctx.fillStyle = grad;
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = w * 0.03;
  drawRoundedRect(ctx, -w * 0.055, -h * 0.045, w * 0.11, h * 0.09, w * 0.032);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-w * 0.055, 0);
  ctx.lineTo(-w * 0.12, -h * 0.035);
  ctx.lineTo(-w * 0.12, h * 0.035);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.055, 0);
  ctx.lineTo(w * 0.12, -h * 0.035);
  ctx.lineTo(w * 0.12, h * 0.035);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * TEMPLATE 2: "Fool For You" (matching tamplate 2)
 * Dual tilted burgundy & cream strips with music scan bar over B&W photo wall (3 foto)
 */
function drawDualFoolTemplate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  loadedImages: (HTMLImageElement | null)[],
  options: ComposeStripOptions,
) {
  const filter = getFilterById(options.filterId);
  const frame = getFrameById(options.frameId);
  const theme = getPairedStripTheme(frame);
  const isLightFrame = isLightColor(frame.bg);

  // Full-bleed B&W mosaic background using user's photos + subtle frame color wash
  drawBwBackgroundGrid(
    ctx,
    w,
    h,
    loadedImages,
    2,
    3,
    0.76,
    frame.bg,
    isLightFrame ? 0.12 : 0.24,
  );

  const stripW = w * 0.43;
  const stripH = h * 0.78;

  // LEFT STRIP — primary frame color tilted slightly CCW
  ctx.save();
  ctx.translate(w * 0.305, h * 0.505);
  ctx.rotate(-0.048);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = w * 0.045;
  ctx.shadowOffsetY = w * 0.02;
  ctx.fillStyle = theme.leftBg;
  ctx.fillRect(-stripW / 2, -stripH / 2, stripW, stripH);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Header brand
  const groupLabel = (options.caption?.trim() || options.template.footerLabel || 'MONOFRAME GROUP').toUpperCase();
  ctx.fillStyle = theme.leftText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(w * 0.026)}px "Playfair Display", Georgia, serif`;
  ctx.fillText(groupLabel, 0, -stripH * 0.452);

  // Left music scan bar
  drawMusicScanBar(
    ctx,
    -stripW * 0.38,
    -stripH * 0.415,
    stripW * 0.76,
    stripH * 0.056,
    theme.leftText,
    theme.leftBg,
  );

  // 3 bordered photos
  const lSlotW = stripW * 0.86;
  const lSlotH = stripH * 0.21;
  const lGap = stripH * 0.024;
  const lTop = -stripH * 0.335;

  for (let i = 0; i < 3; i++) {
    const sy = lTop + i * (lSlotH + lGap);
    ctx.fillStyle = theme.leftBorder;
    ctx.fillRect(-lSlotW / 2 - 4, sy - 4, lSlotW + 8, lSlotH + 8);
    const img = loadedImages[i % Math.max(1, loadedImages.length)];
    if (img) {
      drawCoverImage(ctx, img, -lSlotW / 2, sy, lSlotW, lSlotH, 0, filter.cssFilter);
    }
  }

  // Bottom editorial note
  ctx.fillStyle = theme.leftText;
  ctx.font = `italic 400 ${Math.round(w * 0.036)}px "Great Vibes", Georgia, serif`;
  ctx.fillText('i just wanna be yours', 0, stripH * 0.41);
  ctx.restore();

  // RIGHT STRIP — paired contrast color tilted slightly CW
  ctx.save();
  ctx.translate(w * 0.695, h * 0.545);
  ctx.rotate(0.045);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = w * 0.045;
  ctx.shadowOffsetY = w * 0.02;
  ctx.fillStyle = theme.rightBg;
  ctx.fillRect(-stripW / 2, -stripH / 2, stripW, stripH);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Decorative CD disc peeking top-right of right strip
  ctx.save();
  ctx.fillStyle = theme.rightText;
  ctx.beginPath();
  ctx.arc(stripW * 0.39, -stripH * 0.4, w * 0.072, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = theme.rightBg;
  ctx.beginPath();
  ctx.arc(stripW * 0.39, -stripH * 0.4, w * 0.02, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle decorative waves
  ctx.strokeStyle = hexToRgba(theme.rightText, 0.09);
  ctx.lineWidth = Math.max(2, w * 0.008);
  ctx.beginPath();
  ctx.moveTo(stripW * 0.32, -stripH * 0.3);
  ctx.bezierCurveTo(stripW * 0.1, -stripH * 0.1, stripW * 0.5, stripH * 0.15, stripW * 0.25, stripH * 0.42);
  ctx.stroke();

  const rOrder = [1, 2, 0];
  const rSlotW = stripW * 0.86;
  const rSlotH = stripH * 0.21;

  // Top 2 photos
  for (let i = 0; i < 2; i++) {
    const sy = -stripH * 0.46 + i * (rSlotH + stripH * 0.025);
    ctx.fillStyle = theme.rightBorder;
    ctx.fillRect(-rSlotW / 2 - 4, sy - 4, rSlotW + 8, rSlotH + 8);
    const img = loadedImages[rOrder[i]];
    if (img) {
      drawCoverImage(ctx, img, -rSlotW / 2, sy, rSlotW, rSlotH, 0, filter.cssFilter);
    }
  }

  // Right music scan bar between photo 2 and 3
  drawMusicScanBar(
    ctx,
    -stripW * 0.38,
    stripH * 0.015,
    stripW * 0.76,
    stripH * 0.056,
    theme.rightText,
    theme.rightBg,
  );

  // Photo 3
  const p3Y = stripH * 0.095;
  ctx.fillStyle = theme.rightBorder;
  ctx.fillRect(-rSlotW / 2 - 4, p3Y - 4, rSlotW + 8, rSlotH + 8);
  const p3Img = loadedImages[rOrder[2]];
  if (p3Img) {
    drawCoverImage(ctx, p3Img, -rSlotW / 2, p3Y, rSlotW, rSlotH, 0, filter.cssFilter);
  }

  // Iconic bold serif footer: "I'M SUCH A / FOOL / FOR YOU"
  ctx.fillStyle = theme.rightText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(w * 0.036)}px "Playfair Display", Georgia, serif`;
  ctx.fillText("I'M SUCH A", 0, stripH * 0.345);
  ctx.font = `700 ${Math.round(w * 0.112)}px "Playfair Display", Georgia, serif`;
  ctx.fillText('FOOL', 0, stripH * 0.405);
  ctx.font = `700 ${Math.round(w * 0.056)}px "Playfair Display", Georgia, serif`;
  ctx.fillText('FOR YOU', 0, stripH * 0.462);
  ctx.restore();
}

/**
 * Draws the iOS Photos segmented bar ("Tahun | Bulan | Semua")
 */
function drawGalleryToolbar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  cardW: number,
  showSortLeft: boolean,
  showCloseRight: boolean,
  frame: FrameOption,
) {
  const isLight = isLightColor(frame.bg);
  const barH = cardW * 0.125;
  const pillW = cardW * 0.62;
  const pillX = cx - pillW / 2;
  const surfaceFill = isLight
    ? shadeHex(frame.bg, 0.94)
    : hexToRgba('#FFFFFF', 0.14);
  const activeFill = isLight ? '#B8BBC4' : hexToRgba(frame.text, 0.28);
  const inkColor = isLight ? '#383B44' : frame.text;
  const activeInk = '#FFFFFF';

  ctx.save();
  ctx.fillStyle = surfaceFill;
  drawRoundedRect(ctx, pillX, y, pillW, barH, barH / 2);
  ctx.fill();

  // Active pill "Semua"
  const segW = pillW / 3;
  ctx.fillStyle = activeFill;
  drawRoundedRect(ctx, pillX + segW * 2 + 3, y + 3, segW - 6, barH - 6, (barH - 6) / 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(cardW * 0.036)}px "Figtree", system-ui, sans-serif`;
  ctx.fillStyle = inkColor;
  ctx.fillText('Tahun', pillX + segW * 0.5, y + barH / 2);
  ctx.fillText('Bulan', pillX + segW * 1.5, y + barH / 2);
  ctx.fillStyle = activeInk;
  ctx.fillText('Semua', pillX + segW * 2.5, y + barH / 2);

  if (showSortLeft) {
    const lx = pillX - barH * 0.72;
    ctx.fillStyle = surfaceFill;
    ctx.beginPath();
    ctx.arc(lx, y + barH / 2, barH * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = Math.max(1.5, cardW * 0.006);
    ctx.lineCap = 'round';
    const s = barH * 0.19;
    ctx.beginPath();
    ctx.moveTo(lx - s * 0.65, y + barH / 2 - s);
    ctx.lineTo(lx - s * 0.65, y + barH / 2 + s);
    ctx.moveTo(lx + s * 0.65, y + barH / 2 + s);
    ctx.lineTo(lx + s * 0.65, y + barH / 2 - s);
    ctx.moveTo(lx - s * 1.1, y + barH / 2 - s * 0.45);
    ctx.lineTo(lx - s * 0.65, y + barH / 2 - s);
    ctx.lineTo(lx - s * 0.2, y + barH / 2 - s * 0.45);
    ctx.moveTo(lx + s * 0.2, y + barH / 2 + s * 0.45);
    ctx.lineTo(lx + s * 0.65, y + barH / 2 + s);
    ctx.lineTo(lx + s * 1.1, y + barH / 2 + s * 0.45);
    ctx.stroke();
  }

  if (showCloseRight) {
    const rx = pillX + pillW + barH * 0.72;
    ctx.fillStyle = surfaceFill;
    ctx.beginPath();
    ctx.arc(rx, y + barH / 2, barH * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = Math.max(1.6, cardW * 0.007);
    ctx.lineCap = 'round';
    const s = barH * 0.16;
    ctx.beginPath();
    ctx.moveTo(rx - s, y + barH / 2 - s);
    ctx.lineTo(rx + s, y + barH / 2 + s);
    ctx.moveTo(rx + s, y + barH / 2 - s);
    ctx.lineTo(rx - s, y + barH / 2 + s);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws a photo inside the inner box (px, py, pw, ph) and layers the segmented
 * person cutout breaking out ABOVE the top card border like tamplate 3.
 */
function drawGalleryPopoutPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cutout: PersonCutoutResult | null,
  px: number,
  py: number,
  pw: number,
  ph: number,
  framePad: number,
  cssFilter: string,
  slotBg: string,
) {
  ctx.fillStyle = slotBg;
  ctx.fillRect(px, py, pw, ph);

  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (natW <= 0 || natH <= 0) return;

  if (!cutout) {
    drawCoverImage(ctx, img, px, py, pw, ph, 0, cssFilter);
    return;
  }

  // Compute placement so the person's head rises cleanly above the top card border
  // while the photo background completely fills the inner box with zero gaps.
  const baseScale = Math.max(pw / natW, ph / natH);
  const desiredPopAboveInner = framePad + ph * 0.11;
  const personToBottomFrac = Math.max(0.25, 1 - cutout.minY);
  const neededScaleForPop = (ph + desiredPopAboveInner) / (natH * personToBottomFrac);
  const scale = Math.min(baseScale * 1.5, Math.max(baseScale, neededScaleForPop));

  const drawW = natW * scale;
  const drawH = natH * scale;
  const drawX = px + (pw - drawW) / 2;

  const idealDrawY = py - desiredPopAboveInner - cutout.minY * drawH;
  // Clamp vertically so the inner photo rect [py, py + ph] is ALWAYS 100% covered
  const minDrawY = py + ph - drawH;
  const maxDrawY = py;
  const drawY = Math.max(minDrawY, Math.min(maxDrawY, idealDrawY));

  const appliedFilter = cssFilter === 'none' ? 'none' : cssFilter;

  // 1) Base photo clipped strictly inside inner photo rect
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();
  ctx.filter = appliedFilter;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.filter = 'none';
  ctx.restore();

  // 2) Pop-out person cutout rising above the top edge (py) and card border
  const headTopY = drawY + cutout.minY * drawH;
  if (headTopY < py - 2) {
    const clipTop = Math.min(drawY, headTopY) - framePad;
    const clipH = py - clipTop + 3;

    // Soft drop shadow behind only the popped-out upper body/head
    ctx.save();
    ctx.beginPath();
    ctx.rect(px - framePad * 0.25, clipTop, pw + framePad * 0.5, clipH);
    ctx.clip();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = Math.max(6, pw * 0.032);
    ctx.shadowOffsetY = Math.max(2, pw * 0.012);
    ctx.filter = appliedFilter;
    ctx.drawImage(cutout.canvas, drawX, drawY, drawW, drawH);
    ctx.filter = 'none';
    ctx.restore();
  }
}

/**
 * TEMPLATE 3: "Galeri Semua" (matching tamplate 3)
 * Floating iOS Tahun/Bulan/Semua photo cards with person pop-out over B&W contact-sheet wall (2 foto)
 */
function drawGalleryCardTemplate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  loadedImages: (HTMLImageElement | null)[],
  cutouts: (PersonCutoutResult | null)[],
  options: ComposeStripOptions,
) {
  const filter = getFilterById(options.filterId);
  const frame = getFrameById(options.frameId);
  const isLightFrame = isLightColor(frame.bg);

  // B&W tiled background collage from user's photos + subtle frame color wash
  drawBwBackgroundGrid(
    ctx,
    w,
    h,
    loadedImages,
    2,
    3,
    0.76,
    frame.bg,
    isLightFrame ? 0.1 : 0.26,
  );

  // Tiny "Love" magazine clipping peeking behind top-left card
  ctx.save();
  ctx.translate(w * 0.235, h * 0.19);
  ctx.rotate(-0.08);
  const clipW = w * 0.24;
  const clipH = h * 0.14;
  ctx.fillStyle = isLightFrame ? frame.bg : '#F7F6F1';
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = w * 0.025;
  ctx.fillRect(-clipW / 2, -clipH / 2, clipW, clipH);
  ctx.shadowBlur = 0;
  ctx.fillStyle = isLightFrame ? frame.text : '#141518';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `700 ${Math.round(w * 0.068)}px "Playfair Display", Georgia, serif`;
  ctx.fillText(options.caption?.trim() || 'Love', -clipW * 0.43, -clipH * 0.44);
  ctx.fillStyle = isLightFrame ? frame.muted : '#3B3C42';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(-clipW * 0.41, -clipH * 0.02 + i * (clipH * 0.07), clipW * 0.52, Math.max(1.5, w * 0.004));
  }
  ctx.restore();

  // TOP CARD — straight frame with photo #1 + person pop-out + Tahun/Bulan/Semua + close button
  const cardW = w * 0.62;
  const framePad = cardW * 0.058;
  const photoH = cardW * 0.78;
  const barH = cardW * 0.125;
  const cardH = framePad + photoH + framePad * 0.7 + barH + framePad * 0.7;

  ctx.save();
  ctx.translate(w * 0.565, h * 0.34);
  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = w * 0.05;
  ctx.shadowOffsetY = w * 0.02;
  ctx.fillStyle = frame.bg;
  drawRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, w * 0.016);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = frame.border;
  ctx.lineWidth = Math.max(1, w * 0.0022);
  ctx.stroke();

  if (loadedImages[0]) {
    drawGalleryPopoutPhoto(
      ctx,
      loadedImages[0],
      cutouts[0] ?? null,
      -cardW / 2 + framePad,
      -cardH / 2 + framePad,
      cardW - framePad * 2,
      photoH,
      framePad,
      filter.cssFilter,
      frame.slotBg,
    );
  } else {
    ctx.fillStyle = frame.slotBg;
    ctx.fillRect(-cardW / 2 + framePad, -cardH / 2 + framePad, cardW - framePad * 2, photoH);
  }
  drawGalleryToolbar(ctx, 0, -cardH / 2 + framePad + photoH + framePad * 0.7, cardW, false, true, frame);
  ctx.restore();

  // BOTTOM CARD — tilted -6 deg overlapping card #1 with photo #2 + person pop-out + sort + Tahun/Bulan/Semua
  ctx.save();
  ctx.translate(w * 0.445, h * 0.625);
  ctx.rotate(-0.105);
  ctx.shadowColor = 'rgba(0,0,0,0.46)';
  ctx.shadowBlur = w * 0.055;
  ctx.shadowOffsetY = w * 0.025;
  ctx.fillStyle = frame.bg;
  drawRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, w * 0.016);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = frame.border;
  ctx.lineWidth = Math.max(1, w * 0.0022);
  ctx.stroke();

  const secondImg = loadedImages[1] ?? loadedImages[0];
  const secondCutout = loadedImages[1] ? cutouts[1] ?? null : cutouts[0] ?? null;
  if (secondImg) {
    drawGalleryPopoutPhoto(
      ctx,
      secondImg,
      secondCutout,
      -cardW / 2 + framePad,
      -cardH / 2 + framePad,
      cardW - framePad * 2,
      photoH,
      framePad,
      filter.cssFilter,
      frame.slotBg,
    );
  } else {
    ctx.fillStyle = frame.slotBg;
    ctx.fillRect(-cardW / 2 + framePad, -cardH / 2 + framePad, cardW - framePad * 2, photoH);
  }
  drawGalleryToolbar(ctx, 0, -cardH / 2 + framePad + photoH + framePad * 0.7, cardW, true, false, frame);
  ctx.restore();
}

function drawRedPushpin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  // Drop shadow cast on polaroid
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.28, y + r * 0.36, r * 1.02, r * 0.85, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Metallic needle base
  ctx.fillStyle = '#33363E';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // Glossy red pin head
  const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.12, x, y, r);
  grad.addColorStop(0, '#FF6B6B');
  grad.addColorStop(0.45, '#C91D22');
  grad.addColorStop(1, '#6C080B');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Specular glint
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.34, y - r * 0.36, r * 0.28, r * 0.16, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRedYarnSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + Math.abs(x2 - x1) * 0.045;
  ctx.save();
  ctx.lineCap = 'round';
  // Subtle string shadow
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = width * 1.15;
  ctx.beginPath();
  ctx.moveTo(x1 + 2, y1 + 4);
  ctx.quadraticCurveTo(mx + 2, my + 4, x2 + 2, y2 + 4);
  ctx.stroke();

  // Base red yarn
  ctx.strokeStyle = '#B81C22';
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();

  // Highlight twist strand
  ctx.strokeStyle = 'rgba(255, 130, 125, 0.52)';
  ctx.lineWidth = width * 0.32;
  ctx.setLineDash([width * 1.1, width * 1.1]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawRetroCameraSticker(ctx: CanvasRenderingContext2D, cx: number, cy: number, cw: number, angle = -0.1) {
  const ch = cw * 0.58;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = cw * 0.08;
  ctx.shadowOffsetY = cw * 0.04;

  // Body silver top
  ctx.fillStyle = '#D9DBDE';
  drawRoundedRect(ctx, -cw / 2, -ch / 2, cw, ch, cw * 0.08);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Brown leather lower wrap
  ctx.fillStyle = '#7A4B2E';
  drawRoundedRect(ctx, -cw / 2, -ch * 0.2, cw, ch * 0.7, cw * 0.06);
  ctx.fill();

  // Top flash & dial
  ctx.fillStyle = '#2B2D33';
  ctx.fillRect(cw * 0.12, -ch * 0.38, cw * 0.24, ch * 0.14);
  ctx.fillStyle = '#B7BAC1';
  ctx.fillRect(-cw * 0.36, -ch * 0.58, cw * 0.18, ch * 0.1);

  // Lens ring
  const lr = ch * 0.34;
  ctx.fillStyle = '#C8CBD0';
  ctx.beginPath();
  ctx.arc(cw * 0.02, ch * 0.08, lr, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#18191D';
  ctx.beginPath();
  ctx.arc(cw * 0.02, ch * 0.08, lr * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#313D52';
  ctx.beginPath();
  ctx.arc(cw * 0.02, ch * 0.08, lr * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(cw * 0.02 - lr * 0.2, ch * 0.08 - lr * 0.2, lr * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSilverClip(ctx: CanvasRenderingContext2D, cx: number, cy: number, cw: number, angle = 0) {
  const ch = cw * 0.75;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,0.34)';
  ctx.shadowBlur = cw * 0.18;
  ctx.shadowOffsetY = cw * 0.1;

  // Main brushed metal body
  const metal = ctx.createLinearGradient(-cw / 2, 0, cw / 2, 0);
  metal.addColorStop(0, '#8A8F99');
  metal.addColorStop(0.28, '#E4E7EC');
  metal.addColorStop(0.55, '#AEB4BE');
  metal.addColorStop(0.82, '#F0F2F5');
  metal.addColorStop(1, '#717680');
  ctx.fillStyle = metal;
  drawRoundedRect(ctx, -cw / 2, -ch * 0.15, cw, ch * 0.68, cw * 0.14);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Top curved handle & hole
  ctx.strokeStyle = '#D5D9DF';
  ctx.lineWidth = Math.max(2, cw * 0.1);
  ctx.beginPath();
  ctx.arc(0, -ch * 0.28, cw * 0.26, 0, Math.PI * 2);
  ctx.stroke();

  // Inner grip slit
  ctx.fillStyle = '#4B505A';
  drawRoundedRect(ctx, -cw * 0.3, ch * 0.12, cw * 0.6, ch * 0.14, cw * 0.06);
  ctx.fill();
  ctx.restore();
}

function drawKissStamp(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, angle = -0.35) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = size * 0.12;
  const w = size;
  const h = size * 0.56;

  // Upper lip
  ctx.fillStyle = '#A81320';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.bezierCurveTo(-w * 0.34, -h * 0.58, -w * 0.12, -h * 0.62, 0, -h * 0.22);
  ctx.bezierCurveTo(w * 0.12, -h * 0.62, w * 0.34, -h * 0.58, w * 0.5, 0);
  ctx.bezierCurveTo(w * 0.24, -h * 0.06, -w * 0.24, -h * 0.06, -w * 0.5, 0);
  ctx.closePath();
  ctx.fill();

  // Lower lip
  ctx.fillStyle = '#BD1A28';
  ctx.beginPath();
  ctx.moveTo(-w * 0.48, h * 0.08);
  ctx.bezierCurveTo(-w * 0.26, h * 0.68, w * 0.26, h * 0.68, w * 0.48, h * 0.08);
  ctx.bezierCurveTo(w * 0.2, h * 0.2, -w * 0.2, h * 0.2, -w * 0.48, h * 0.08);
  ctx.closePath();
  ctx.fill();

  // Gloss highlights
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-w * 0.18, h * 0.32, w * 0.12, h * 0.055, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w * 0.18, -h * 0.26, w * 0.09, h * 0.04, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color = '#FFFFFF') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = size * 0.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx, cy, cx + size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + size);
  ctx.quadraticCurveTo(cx, cy, cx - size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * TEMPLATE 4: "Red String" (matching tamplate 4)
 * Vintage scrapbook polaroids connected with red yarn string & glossy 3D pushpins (4 foto)
 */
function drawRedStringPolaroidTemplate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  loadedImages: (HTMLImageElement | null)[],
  options: ComposeStripOptions,
) {
  const filter = getFilterById(options.filterId);
  const frame = getFrameById(options.frameId);
  const isLightFrame = isLightColor(frame.bg);

  // Subtle B&W backdrop photo behind vintage paper collage
  drawBwBackgroundGrid(
    ctx,
    w,
    h,
    loadedImages,
    2,
    2,
    0.72,
    frame.bg,
    isLightFrame ? 0.16 : 0.28,
  );

  // Top-left vintage 1957 April calendar page
  ctx.save();
  ctx.translate(w * 0.31, h * 0.2);
  ctx.rotate(-0.14);
  const calW = w * 0.56;
  const calH = h * 0.22;
  ctx.fillStyle = '#F3ECD6';
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = w * 0.03;
  ctx.fillRect(-calW / 2, -calH / 2, calW, calH);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#B82B2B';
  ctx.font = `700 ${Math.round(w * 0.034)}px "Playfair Display", Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('1957', -calW * 0.46, -calH * 0.44);
  ctx.textAlign = 'center';
  ctx.font = `italic 700 ${Math.round(w * 0.044)}px "Playfair Display", Georgia, serif`;
  ctx.fillText('April', 0, -calH * 0.45);
  ctx.textAlign = 'right';
  ctx.font = `700 ${Math.round(w * 0.034)}px "Playfair Display", Georgia, serif`;
  ctx.fillText('1957', calW * 0.46, -calH * 0.44);
  ctx.strokeStyle = '#3B352D';
  ctx.lineWidth = Math.max(1, w * 0.002);
  for (let r = 0; r < 5; r++) {
    const gy = -calH * 0.22 + r * (calH * 0.14);
    ctx.beginPath();
    ctx.moveTo(-calW * 0.46, gy);
    ctx.lineTo(calW * 0.46, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Top-right "Times" vintage newspaper sheet
  ctx.save();
  ctx.translate(w * 0.72, h * 0.22);
  ctx.rotate(0.05);
  const tsW = w * 0.42;
  const tsH = h * 0.15;
  ctx.fillStyle = '#EAE2CF';
  ctx.fillRect(-tsW / 2, -tsH / 2, tsW, tsH);
  ctx.fillStyle = '#1D1A16';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(w * 0.095)}px "Playfair Display", Georgia, serif`;
  ctx.fillText('Times', 0, -tsH * 0.12);
  ctx.restore();

  // Center aged newspaper article sheet
  ctx.save();
  ctx.translate(w * 0.5, h * 0.54);
  const artW = w * 0.84;
  const artH = h * 0.58;
  ctx.fillStyle = '#ECE1C7';
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = w * 0.02;
  ctx.fillRect(-artW / 2, -artH / 2, artW, artH);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#3A3229';
  ctx.font = `400 ${Math.round(w * 0.022)}px "Playfair Display", Georgia, serif`;
  ctx.textAlign = 'left';
  for (let i = 0; i < 20; i++) {
    const lineY = -artH * 0.44 + i * (artH * 0.045);
    ctx.fillRect(-artW * 0.44, lineY, artW * (0.35 + ((i * 7) % 10) * 0.01), Math.max(1.5, w * 0.004));
    ctx.fillRect(artW * 0.04, lineY, artW * (0.32 + ((i * 3) % 9) * 0.012), Math.max(1.5, w * 0.004));
  }
  ctx.restore();

  // Right cream receipt ticket ("950855" / "Thank You!")
  ctx.save();
  ctx.translate(w * 0.72, h * 0.34);
  ctx.fillStyle = '#F5EFE0';
  ctx.shadowColor = 'rgba(0,0,0,0.2)';
  ctx.shadowBlur = w * 0.02;
  ctx.fillRect(-w * 0.2, -h * 0.09, w * 0.4, h * 0.18);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#C93A32';
  ctx.textAlign = 'right';
  ctx.font = `700 ${Math.round(w * 0.036)}px ui-monospace, Menlo, monospace`;
  ctx.fillText('950855', w * 0.16, -h * 0.055);
  ctx.fillStyle = '#2A4E99';
  ctx.textAlign = 'center';
  ctx.font = `italic 700 ${Math.round(w * 0.052)}px "Playfair Display", Georgia, serif`;
  ctx.fillText('Thank You!', 0, h * 0.012);
  ctx.restore();

  // Bottom-right vintage postcard ("KUNST 1979") — fillable photo slot #4
  ctx.save();
  ctx.translate(w * 0.74, h * 0.76);
  ctx.rotate(-0.04);
  const pcW = w * 0.36;
  const pcH = h * 0.28;
  ctx.fillStyle = isLightFrame ? '#E8DEC6' : frame.bg;
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = w * 0.025;
  ctx.fillRect(-pcW / 2, -pcH / 2, pcW, pcH);
  ctx.shadowBlur = 0;
  if (!isLightFrame) {
    ctx.strokeStyle = frame.border;
    ctx.lineWidth = Math.max(1, w * 0.0022);
    ctx.strokeRect(-pcW / 2, -pcH / 2, pcW, pcH);
  }
  ctx.fillStyle = isLightFrame ? '#332C24' : frame.text;
  ctx.textAlign = 'left';
  ctx.font = `600 ${Math.round(w * 0.022)}px "Figtree", sans-serif`;
  ctx.fillText('KUNST', -pcW * 0.44, -pcH * 0.42);
  ctx.textAlign = 'right';
  ctx.fillText('1979', pcW * 0.44, -pcH * 0.42);
  const kunstX = -pcW * 0.42;
  const kunstY = -pcH * 0.34;
  const kunstW = pcW * 0.84;
  const kunstH = pcH * 0.72;
  ctx.fillStyle = frame.slotBg;
  ctx.fillRect(kunstX, kunstY, kunstW, kunstH);
  const kunstImg = loadedImages[3];
  if (kunstImg) {
    drawCoverImage(ctx, kunstImg, kunstX, kunstY, kunstW, kunstH, 0, filter.cssFilter);
  }
  ctx.restore();

  // Helper to draw a Polaroid frame with selected frame color
  const drawPolaroid = (
    cx: number,
    cy: number,
    pw: number,
    ph: number,
    rot: number,
    img: HTMLImageElement | null,
  ) => {
    const pad = pw * 0.055;
    const bottomPad = pw * 0.14;
    const outerW = pw + pad * 2;
    const outerH = ph + pad + bottomPad;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.44)';
    ctx.shadowBlur = w * 0.04;
    ctx.shadowOffsetY = w * 0.016;
    ctx.fillStyle = frame.bg;
    ctx.fillRect(-outerW / 2, -outerH / 2, outerW, outerH);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = frame.border;
    ctx.lineWidth = Math.max(1, w * 0.0022);
    ctx.strokeRect(-outerW / 2, -outerH / 2, outerW, outerH);

    ctx.fillStyle = frame.slotBg;
    ctx.fillRect(-pw / 2, -outerH / 2 + pad, pw, ph);
    if (img) {
      drawCoverImage(ctx, img, -pw / 2, -outerH / 2 + pad, pw, ph, 0, filter.cssFilter);
    }
    ctx.restore();
  };

  // Retro camera peeking between Polaroid 1 & 3
  drawRetroCameraSticker(ctx, w * 0.25, h * 0.4, w * 0.25, -0.14);

  // 4 Polaroids + KUNST card (#4) placed in zigzag layout matching tamplate 4
  drawPolaroid(w * 0.31, h * 0.255, w * 0.46, h * 0.185, -0.04, loadedImages[0]);
  drawPolaroid(w * 0.74, h * 0.465, w * 0.46, h * 0.185, -0.09, loadedImages[1]);
  drawPolaroid(w * 0.22, h * 0.59, w * 0.32, h * 0.24, -0.01, loadedImages[2]);
  drawPolaroid(w * 0.31, h * 0.865, w * 0.44, h * 0.175, 0.04, loadedImages[4]);

  // Red yarn string connecting the 4 pushpin points
  const pins = [
    { x: w * 0.5, y: h * 0.15 },
    { x: w * 0.79, y: h * 0.36 },
    { x: w * 0.26, y: h * 0.45 },
    { x: w * 0.72, y: h * 0.65 },
    { x: w * 0.26, y: h * 0.785 },
  ];
  const yarnW = Math.max(4, w * 0.011);
  for (let i = 0; i < pins.length - 1; i++) {
    drawRedYarnSegment(ctx, pins[i].x, pins[i].y, pins[i + 1].x, pins[i + 1].y, yarnW);
  }
  const pinR = w * 0.036;
  pins.forEach((p) => drawRedPushpin(ctx, p.x, p.y, pinR));

  // Torn paper script labels on bottom-left edge
  const labels = [
    'time flies',
    'but memories',
    options.caption?.trim() || options.template.footerLabel || 'last forever',
  ];
  labels.forEach((text, i) => {
    ctx.save();
    ctx.translate(w * 0.185, h * (0.715 + i * 0.036));
    ctx.rotate(i % 2 === 0 ? -0.04 : 0.03);
    ctx.font = `italic 700 ${Math.round(w * 0.033)}px "Playfair Display", Georgia, serif`;
    const tw = ctx.measureText(text).width;
    const lw = tw + w * 0.038;
    const lh = h * 0.027;
    ctx.fillStyle = isLightFrame ? '#F4F1EA' : frame.bg;
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = w * 0.016;
    ctx.fillRect(-lw / 2, -lh / 2, lw, lh);
    ctx.shadowBlur = 0;
    ctx.fillStyle = isLightFrame ? '#B81C22' : frame.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1);
    ctx.restore();
  });
}

/**
 * TEMPLATE 5: "Double Strip" (matching tamplate 5)
 * Side-by-side 2x4 studio strip with vinyl disc, binder clip & red kiss stamp (4 foto)
 */
function drawDoubleStripVinylTemplate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  loadedImages: (HTMLImageElement | null)[],
  options: ComposeStripOptions,
) {
  const filter = getFilterById(options.filterId);
  const frame = getFrameById(options.frameId);
  const isLightFrame = isLightColor(frame.bg);
  const isDouble = options.doubleSheet ?? true;

  // Atmospheric studio background wall built from user photos
  ctx.fillStyle = shadeHex(frame.bg, 0.35);
  ctx.fillRect(0, 0, w, h);
  const valid = loadedImages.filter((im): im is HTMLImageElement => Boolean(im));
  if (valid.length > 0) {
    const bgCells = [
      { img: valid[0], y: 0, h: h * 0.3 },
      { img: valid[1 % valid.length], y: h * 0.3, h: h * 0.4 },
      { img: valid[2 % valid.length], y: h * 0.7, h: h * 0.3 },
    ];
    bgCells.forEach((cell) => {
      drawCoverImage(ctx, cell.img, 0, cell.y, w, cell.h + 2, 0, 'brightness(0.76) contrast(1.06) saturate(0.95)');
    });
  }

  // Subtle warm vignette synced with frame color
  ctx.fillStyle = hexToRgba(frame.bg, isLightFrame ? 0.14 : 0.24);
  ctx.fillRect(0, 0, w, h);
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.18, w * 0.5, h * 0.5, h * 0.65);
  vig.addColorStop(0, 'rgba(0,0,0,0.04)');
  vig.addColorStop(1, 'rgba(0,0,0,0.46)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Decorative studio vinyls peeking in corners
  drawVinylDisc(ctx, w * 0.16, h * 0.08, w * 0.075);
  drawVinylDisc(ctx, w * 0.87, h * 0.16, w * 0.082);

  // Mini tilted photo card peeking right behind vinyl
  if (loadedImages[1]) {
    ctx.save();
    ctx.translate(w * 0.86, h * 0.48);
    ctx.rotate(-0.18);
    ctx.fillStyle = frame.bg;
    ctx.fillRect(-w * 0.13, -h * 0.1, w * 0.26, h * 0.2);
    drawCoverImage(ctx, loadedImages[1], -w * 0.115, -h * 0.09, w * 0.23, h * 0.165, 0, filter.cssFilter);
    ctx.restore();
  }

  // FOREGROUND: Side-by-side double strip (or single centered strip)
  const totalStripW = isDouble ? w * 0.66 : w * 0.42;
  const stripH = h * 0.58;
  const sx = (w - totalStripW) / 2;
  const sy = (h - stripH) / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.52)';
  ctx.shadowBlur = w * 0.055;
  ctx.shadowOffsetY = w * 0.024;
  ctx.fillStyle = frame.bg;
  ctx.fillRect(sx, sy, totalStripW, stripH);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = frame.border;
  ctx.lineWidth = Math.max(1.2, w * 0.0025);
  ctx.strokeRect(sx, sy, totalStripW, stripH);

  const cols = isDouble ? 2 : 1;
  const colW = totalStripW / cols;
  const padX = colW * 0.055;
  const padTop = stripH * 0.028;
  const gapY = stripH * 0.015;
  const footerH = stripH * 0.11;
  const slotH = (stripH - padTop - footerH - gapY * 3) / 4;
  const slotW = colW - padX * 2;
  const brand = options.caption?.trim() || options.template.footerLabel || 'OURstudio';

  for (let c = 0; c < cols; c++) {
    const cx = sx + c * colW;
    // Center perforation divider line for double sheet
    if (c === 1) {
      ctx.strokeStyle = hexToRgba(frame.text, 0.24);
      ctx.lineWidth = Math.max(1, w * 0.002);
      ctx.beginPath();
      ctx.moveTo(cx, sy);
      ctx.lineTo(cx, sy + stripH);
      ctx.stroke();
    }

    for (let r = 0; r < 4; r++) {
      const slotY = sy + padTop + r * (slotH + gapY);
      ctx.fillStyle = frame.slotBg;
      ctx.fillRect(cx + padX, slotY, slotW, slotH);
      const photoIdx = isDouble && c === 1 ? (r + 1) % 4 : r;
      const img = loadedImages[photoIdx] ?? loadedImages[r % Math.max(1, loadedImages.length)];
      if (img) {
        drawCoverImage(ctx, img, cx + padX, slotY, slotW, slotH, 0, filter.cssFilter);
      }
    }

    // Bottom wordmark per column
    ctx.fillStyle = frame.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(colW * 0.115)}px "Bricolage Grotesque", sans-serif`;
    ctx.fillText(brand, cx + colW / 2, sy + stripH - footerH * 0.52);
  }
  ctx.restore();

  // Accent pink/coral binder clip top-right of strip
  ctx.save();
  ctx.translate(sx + totalStripW - w * 0.02, sy + h * 0.008);
  ctx.rotate(0.55);
  ctx.fillStyle = isLightFrame ? frame.text : '#C65368';
  ctx.shadowColor = 'rgba(0,0,0,0.38)';
  ctx.shadowBlur = w * 0.022;
  drawRoundedRect(ctx, -w * 0.055, -w * 0.025, w * 0.11, w * 0.05, w * 0.012);
  ctx.fill();
  ctx.fillStyle = isLightFrame ? frame.bg : '#F7C9D2';
  ctx.beginPath();
  ctx.arc(0, -w * 0.045, w * 0.028, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isLightFrame ? frame.text : '#C65368';
  ctx.beginPath();
  ctx.arc(0, -w * 0.045, w * 0.012, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Kiss mark stamp middle-left overlapping strip edge
  drawKissStamp(ctx, sx - w * 0.01, sy + stripH * 0.28, w * 0.16, -0.45);

  // Glossy black vinyl disc middle-right overlapping strip edge
  drawVinylDisc(ctx, sx + totalStripW + w * 0.08, sy + stripH * 0.78, w * 0.13);

  // Subtle corner glints
  drawSparkle(ctx, sx + w * 0.04, sy - h * 0.02, w * 0.022, '#FFF1C9');
  drawSparkle(ctx, sx + totalStripW - w * 0.04, sy + stripH + h * 0.02, w * 0.018, '#FFF1C9');
}

/**
 * TEMPLATE 6: "Another Day" (matching tamplate 6)
 * Blurred atmospheric room background, bold editorial headline, 3 silver-clipped cards
 * with real MediaPipe person pop-out rising above the front card (3 foto)
 */
function drawJustAnotherDayTemplate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  loadedImages: (HTMLImageElement | null)[],
  cutouts: (PersonCutoutResult | null)[],
  options: ComposeStripOptions,
) {
  const filter = getFilterById(options.filterId);
  const frame = getFrameById(options.frameId);
  const isLightFrame = isLightColor(frame.bg);

  // Atmospheric blurred room background using photo #1
  ctx.fillStyle = '#181A20';
  ctx.fillRect(0, 0, w, h);
  const bgImg = loadedImages[0] ?? loadedImages[1] ?? loadedImages[2];
  if (bgImg) {
    ctx.save();
    ctx.filter = 'blur(10px) brightness(0.62) contrast(1.06)';
    drawCoverImage(ctx, bgImg, -20, -20, w + 40, h + 40, 0, 'none');
    ctx.filter = 'none';
    ctx.restore();
  }

  // Subtle frame-tinted atmospheric overlay
  ctx.fillStyle = hexToRgba(frame.bg, isLightFrame ? 0.1 : 0.28);
  ctx.fillRect(0, 0, w, h);

  // Floating blurred retro camera silhouette top-left
  ctx.save();
  ctx.globalAlpha = 0.85;
  drawRetroCameraSticker(ctx, w * 0.12, h * 0.05, w * 0.26, -0.35);
  ctx.restore();

  // Floating film clapperboard silhouette top-right
  ctx.save();
  ctx.translate(w * 0.88, h * 0.065);
  ctx.rotate(0.28);
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = '#121318';
  drawRoundedRect(ctx, -w * 0.14, -h * 0.04, w * 0.28, h * 0.09, 6);
  ctx.fill();
  ctx.fillStyle = '#F2F3F7';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * w * 0.052, -h * 0.04);
    ctx.lineTo(i * w * 0.052 + w * 0.025, -h * 0.04);
    ctx.lineTo(i * w * 0.052 + w * 0.01, -h * 0.012);
    ctx.lineTo(i * w * 0.052 - w * 0.015, -h * 0.012);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Editorial floating headline
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = w * 0.04;
  ctx.font = `700 ${Math.round(w * 0.094)}px "Bricolage Grotesque", sans-serif`;
  ctx.fillText('Just another day', w * 0.5, h * 0.165);

  const subText = options.caption?.trim() || options.template.footerLabel || 'with the squad';
  ctx.font = `italic 700 ${Math.round(w * 0.068)}px "Playfair Display", Georgia, serif`;
  ctx.fillText(subText, w * 0.53, h * 0.218);

  // Subtle pill caption below
  ctx.shadowBlur = 0;
  ctx.font = `600 ${Math.round(w * 0.026)}px "Figtree", sans-serif`;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText('Sosok Aseli...', w * 0.5, h * 0.27);
  ctx.restore();

  drawSparkle(ctx, w * 0.105, h * 0.138, w * 0.03, '#FFFFFF');
  drawSparkle(ctx, w * 0.855, h * 0.215, w * 0.024, '#FFF1C9');

  // Helper to draw a clipped tilted white photo card
  const drawClippedCard = (
    cx: number,
    cy: number,
    cw: number,
    ch: number,
    rot: number,
    img: HTMLImageElement | null,
    clipPosX: number,
  ) => {
    const pad = cw * 0.045;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.46)';
    ctx.shadowBlur = w * 0.045;
    ctx.shadowOffsetY = w * 0.02;
    ctx.fillStyle = frame.bg;
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = frame.border;
    ctx.lineWidth = Math.max(1, w * 0.0022);
    ctx.strokeRect(-cw / 2, -ch / 2, cw, ch);

    ctx.fillStyle = frame.slotBg;
    ctx.fillRect(-cw / 2 + pad, -ch / 2 + pad, cw - pad * 2, ch - pad * 2);
    if (img) {
      drawCoverImage(ctx, img, -cw / 2 + pad, -ch / 2 + pad, cw - pad * 2, ch - pad * 2, 0, filter.cssFilter);
    }

    drawSilverClip(ctx, cw * clipPosX, -ch / 2 - cw * 0.02, cw * 0.14, 0);
    ctx.restore();
  };

  // Back two clipped cards
  drawClippedCard(w * 0.24, h * 0.48, w * 0.46, h * 0.24, -0.09, loadedImages[0], -0.2);
  drawClippedCard(w * 0.74, h * 0.51, w * 0.48, h * 0.23, 0.09, loadedImages[1] ?? loadedImages[0], 0.12);

  // Front large bottom card with person pop-out rising above top border!
  const fcW = w * 0.78;
  const fcH = h * 0.36;
  const fcPad = fcW * 0.036;
  const frontImg = loadedImages[2] ?? loadedImages[1] ?? loadedImages[0];
  const frontCutout = loadedImages[2] ? cutouts[2] ?? null : loadedImages[1] ? cutouts[1] ?? null : cutouts[0] ?? null;

  ctx.save();
  ctx.translate(w * 0.49, h * 0.775);
  ctx.rotate(-0.02);
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = w * 0.055;
  ctx.shadowOffsetY = w * 0.025;
  ctx.fillStyle = frame.bg;
  ctx.fillRect(-fcW / 2, -fcH / 2, fcW, fcH);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = frame.border;
  ctx.lineWidth = Math.max(1.2, w * 0.0024);
  ctx.strokeRect(-fcW / 2, -fcH / 2, fcW, fcH);

  if (frontImg) {
    drawGalleryPopoutPhoto(
      ctx,
      frontImg,
      frontCutout,
      -fcW / 2 + fcPad,
      -fcH / 2 + fcPad,
      fcW - fcPad * 2,
      fcH - fcPad * 2,
      fcPad,
      filter.cssFilter,
      frame.slotBg,
    );
  } else {
    ctx.fillStyle = frame.slotBg;
    ctx.fillRect(-fcW / 2 + fcPad, -fcH / 2 + fcPad, fcW - fcPad * 2, fcH - fcPad * 2);
  }
  ctx.restore();
}

export interface ComposeStripOptions {
  template: StripTemplate;
  photos: (string | null)[];
  filterId: FilterId;
  frameId: string;
  width?: number;
  timestamp?: number;
  caption?: string;
  doubleSheet?: boolean;
}

export async function renderStripToCanvas(options: ComposeStripOptions): Promise<HTMLCanvasElement> {
  await ensureFontsReady();

  const width = options.width ?? 1080;
  const height = Math.round(width * (16 / 9));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas tidak tersedia di browser ini.');
  }

  const loadedImages = await Promise.all(
    Array.from({ length: options.template.slotCount }, async (_, idx) => {
      const src = options.photos[idx];
      if (!src) return null;
      try {
        return await loadImage(src);
      } catch {
        return null;
      }
    }),
  );

  if (options.template.layout === 'film-about') {
    drawFilmAboutTemplate(ctx, width, height, loadedImages, options);
  } else if (options.template.layout === 'dual-fool') {
    drawDualFoolTemplate(ctx, width, height, loadedImages, options);
  } else if (options.template.layout === 'red-string-polaroid') {
    drawRedStringPolaroidTemplate(ctx, width, height, loadedImages, options);
  } else if (options.template.layout === 'double-strip-vinyl') {
    drawDoubleStripVinylTemplate(ctx, width, height, loadedImages, options);
  } else if (options.template.layout === 'just-another-day') {
    const frontIdx = loadedImages[2] ? 2 : loadedImages[1] ? 1 : 0;
    const cutouts: (PersonCutoutResult | null)[] = loadedImages.map(() => null);
    if (loadedImages[frontIdx]) {
      cutouts[frontIdx] = await getPersonCutout(
        loadedImages[frontIdx]!,
        options.photos[frontIdx] ?? undefined,
      );
    }
    drawJustAnotherDayTemplate(ctx, width, height, loadedImages, cutouts, options);
  } else {
    const cutouts = await Promise.all(
      loadedImages.map(async (img, idx) => {
        if (!img) return null;
        return getPersonCutout(img, options.photos[idx] ?? undefined);
      }),
    );
    drawGalleryCardTemplate(ctx, width, height, loadedImages, cutouts, options);
  }

  return canvas;
}

export async function exportStripPng(options: ComposeStripOptions): Promise<{
  dataUrl: string;
  blob: Blob;
  filename: string;
}> {
  const canvas = await renderStripToCanvas({ ...options, width: options.width ?? 1080 });
  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Gagal membuat file PNG.'));
    }, 'image/png');
  });

  const stamp = new Date(options.timestamp ?? Date.now())
    .toISOString()
    .slice(0, 19)
    .replace(/[:T]/g, '-');
  const filename = `monoframe-${options.template.id}-${stamp}.png`;
  return { dataUrl, blob, filename };
}

export function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || 'image/png' });
}

export function fileToNormalizedDataUrl(file: File, maxDim = 1440): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = async () => {
      try {
        const img = await loadImage(String(reader.result));
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas tidak tersedia.');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsDataURL(file);
  });
}
