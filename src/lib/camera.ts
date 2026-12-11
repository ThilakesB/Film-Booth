import type { FilterId, PaperId, StripSession } from '../../shared/types';
import { formatStripTimestamp } from './textures';

function getContrastAndBrightness(filter: FilterId): { contrast: number; brightness: number } {
  switch (filter) {
    case 'bw-silver':
      return { contrast: 1.05, brightness: 1.08 };
    case 'bw-high':
      return { contrast: 1.45, brightness: 0.96 };
    case 'bw-soft':
      return { contrast: 0.95, brightness: 1.06 };
    case 'bw-classic':
    default:
      return { contrast: 1.2, brightness: 1.02 };
  }
}

export function captureMonochromeFrame(
  source: HTMLVideoElement | HTMLCanvasElement,
  filter: FilterId,
  mirror = true
): string {
  const width = 360;
  const height = 480;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const srcW = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
  const srcH = source instanceof HTMLVideoElement ? source.videoHeight : source.height;

  if (srcW === 0 || srcH === 0) {
    return '';
  }

  // Center-crop to 3:4 portrait half-frame
  const targetRatio = width / height;
  const srcRatio = srcW / srcH;
  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcRatio > targetRatio) {
    sw = srcH * targetRatio;
    sx = (srcW - sw) / 2;
  } else {
    sh = srcW / targetRatio;
    sy = (srcH - sh) / 2;
  }

  ctx.save();
  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, width, height);
  ctx.restore();

  // Strictly monochrome silver-gelatin pixel conversion
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const { contrast, brightness } = getContrastAndBrightness(filter);

  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const adjusted = ((lum / 255 - 0.5) * contrast + 0.5) * 255 * brightness;
    const clamped = Math.max(0, Math.min(255, adjusted));
    data[i] = clamped;
    data[i + 1] = clamped;
    data[i + 2] = clamped;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.84);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawMonochromeCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const targetRatio = dw / dh;
  const srcRatio = img.width / img.height;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (srcRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.save();
  ctx.filter = 'grayscale(100%) contrast(120%) brightness(102%)';
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

function drawPaperBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, paper: PaperId) {
  if (paper === 'starry') {
    ctx.fillStyle = '#18191E';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(239, 236, 230, 0.7)';
    for (let i = 0; i < 120; i++) {
      const x = (i * 97) % w;
      const y = (i * 173) % h;
      const r = (i % 3) * 0.7 + 0.8;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (paper === 'roses') {
    ctx.fillStyle = '#F4EDE6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(138, 27, 30, 0.18)';
    ctx.lineWidth = 2;
    for (let y = 80; y < h; y += 260) {
      for (let x = 60; x < w; x += 260) {
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    return;
  }

  if (paper === 'postcard') {
    ctx.fillStyle = '#ECE4D6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(118, 115, 108, 0.4)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.setLineDash([]);
    return;
  }

  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, w, h);
}

export async function exportStripAsJpg(session: StripSession, paper: PaperId): Promise<void> {
  const width = 760;
  const padding = 40;
  const gap = 20;
  const frameW = width - padding * 2;
  const frameH = Math.round(frameW * 0.75); // 4:3
  const footerH = 108;
  const height = padding * 2 + frameH * 4 + gap * 4 + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawPaperBackdrop(ctx, width, height, paper);

  // Outer hairline border
  ctx.strokeStyle = paper === 'starry' ? '#4A4641' : '#C7C2B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  for (let i = 0; i < 4; i++) {
    const y = padding + i * (frameH + gap);
    const halfW = frameW / 2;

    ctx.fillStyle = '#141413';
    ctx.fillRect(padding, y, frameW, frameH);

    const leftSrc = session.framesA[i];
    const rightSrc = session.framesB[i];

    if (leftSrc) {
      const leftImg = await loadImage(leftSrc);
      drawMonochromeCover(ctx, leftImg, padding, y, halfW, frameH);
    }
    if (rightSrc) {
      const rightImg = await loadImage(rightSrc);
      drawMonochromeCover(ctx, rightImg, padding + halfW, y, halfW, frameH);
    }

    // Center seam & frame border
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(padding, y, frameW, frameH);
    ctx.beginPath();
    ctx.moveTo(padding + halfW, y);
    ctx.lineTo(padding + halfW, y + frameH);
    ctx.stroke();

    // Dashed heart on Pose 1
    if (i === 0) {
      ctx.save();
      ctx.translate(padding + halfW, y + frameH / 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.bezierCurveTo(-24, 2, -24, -18, -10, -18);
      ctx.bezierCurveTo(-3, -18, 0, -10, 0, -10);
      ctx.bezierCurveTo(0, -10, 3, -18, 10, -18);
      ctx.bezierCurveTo(24, -18, 24, 2, 0, 18);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Footer stamp box
  const footerY = padding + 4 * (frameH + gap);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(padding, footerY, frameW, footerH);
  ctx.strokeStyle = '#C7C2B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(padding, footerY, frameW, footerH);

  ctx.fillStyle = '#141413';
  ctx.font = '700 32px "Dancing Script", Georgia, serif';
  ctx.fillText('Filmbooth', padding + 24, footerY + 50);

  const cityStamp = `${session.cityA.toUpperCase()} × ${(session.cityB ?? 'PENDING').toUpperCase()} · B&W 35MM`;
  ctx.fillStyle = '#4A4641';
  ctx.font = '500 16px "Source Code Pro", monospace';
  const metrics = ctx.measureText(cityStamp);
  ctx.fillText(cityStamp, padding + frameW - metrics.width - 24, footerY + 46);

  const dateLine = formatStripTimestamp(session.completedAt ?? session.createdAt);
  ctx.fillStyle = '#625E58';
  ctx.font = '500 13px "Source Code Pro", monospace';
  ctx.fillText(dateLine, padding + 24, footerY + 82);

  const link = document.createElement('a');
  link.download = `filmbooth-${session.id}.jpg`;
  link.href = canvas.toDataURL('image/jpeg', 0.92);
  link.click();
}
