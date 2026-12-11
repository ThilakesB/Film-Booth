import type { FilterId, PaperId, StripSession } from '../../shared/types';
import { formatStripTimestamp } from './textures';

export function captureCameraFrame(
  source: HTMLVideoElement | HTMLCanvasElement,
  _filter: FilterId = 'natural',
  mirror = true
): string {
  const width = 360;
  const height = 540;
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

  // Center-crop to 2:3 portrait half-frame matching the split viewfinder and strip slots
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

  return canvas.toDataURL('image/jpeg', 0.88);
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

function drawCoverImage(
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

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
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
  const size = 960;
  const width = size;
  const height = size;
  const padding = 36;
  const gap = 16;
  const footerH = 88;
  const gridW = width - padding * 2;
  const gridH = height - padding * 2 - footerH - gap;
  const cellW = (gridW - gap) / 2;
  const cellH = (gridH - gap) / 2;
  const halfW = cellW / 2;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawPaperBackdrop(ctx, width, height, paper);

  // Outer hairline border
  const darkPaper = paper === 'starry';
  ctx.strokeStyle = darkPaper ? '#4A4641' : '#C7C2B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  for (let i = 0; i < 4; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = padding + col * (cellW + gap);
    const y = padding + row * (cellH + gap);

    ctx.fillStyle = '#141413';
    ctx.fillRect(x, y, cellW, cellH);

    const leftSrc = session.framesA[i];
    const rightSrc = session.framesB[i];

    if (leftSrc) {
      const leftImg = await loadImage(leftSrc);
      drawCoverImage(ctx, leftImg, x, y, halfW, cellH);
    }
    if (rightSrc) {
      const rightImg = await loadImage(rightSrc);
      drawCoverImage(ctx, rightImg, x + halfW, y, halfW, cellH);
    }

    // Center seam & frame border
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, cellW, cellH);
    ctx.beginPath();
    ctx.moveTo(x + halfW, y);
    ctx.lineTo(x + halfW, y + cellH);
    ctx.stroke();

    // Dashed heart on Pose 1
    if (i === 0) {
      ctx.save();
      ctx.translate(x + halfW, y + cellH / 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.bezierCurveTo(-20, 2, -20, -15, -8, -15);
      ctx.bezierCurveTo(-2, -15, 0, -8, 0, -8);
      ctx.bezierCurveTo(0, -8, 2, -15, 8, -15);
      ctx.bezierCurveTo(20, -15, 20, 2, 0, 15);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Footer stamp box
  const footerY = padding + gridH + gap;
  ctx.fillStyle = darkPaper ? '#1E1B18' : '#FFFFFF';
  ctx.fillRect(padding, footerY, gridW, footerH);
  ctx.strokeStyle = darkPaper ? '#4A4641' : '#C7C2B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(padding, footerY, gridW, footerH);

  ctx.fillStyle = darkPaper ? '#EFECE6' : '#141413';
  ctx.font = '700 30px "Dancing Script", Georgia, serif';
  ctx.fillText('Filmbooth', padding + 22, footerY + 42);

  const filmStamp = '35MM FILM';
  ctx.fillStyle = darkPaper ? '#EFECE6' : '#4A4641';
  ctx.font = '500 15px "Source Code Pro", monospace';
  const metrics = ctx.measureText(filmStamp);
  ctx.fillText(filmStamp, padding + gridW - metrics.width - 22, footerY + 40);

  const dateLine = formatStripTimestamp(session.completedAt ?? session.createdAt);
  ctx.fillStyle = darkPaper ? '#C7C2B8' : '#625E58';
  ctx.font = '500 13px "Source Code Pro", monospace';
  ctx.fillText(dateLine, padding + 22, footerY + 70);

  const link = document.createElement('a');
  link.download = `filmbooth-${session.id}.jpg`;
  link.href = canvas.toDataURL('image/jpeg', 0.92);
  link.click();
}
