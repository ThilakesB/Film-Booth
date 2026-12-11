import type { PaperId } from '../../shared/types';

export function getPaperBackgroundStyle(paper: PaperId): React.CSSProperties {
  switch (paper) {
    case 'classic':
      return {
        backgroundColor: '#FAF7F2',
        backgroundImage:
          'radial-gradient(rgba(20, 20, 19, 0.035) 1px, transparent 0)',
        backgroundSize: '12px 12px',
      };
    case 'roses': {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
        <rect width="160" height="160" fill="#F4EDE6"/>
        <path d="M12 24 C28 18, 44 28, 60 22 M95 18 C115 24, 130 14, 148 20 M16 120 C36 112, 52 124, 72 118 M88 134 C108 128, 128 138, 146 132" stroke="#C7BEB3" stroke-width="0.8" fill="none" opacity="0.6"/>
        <g transform="translate(36,46)" opacity="0.22" fill="none" stroke="#8A1B1E" stroke-width="1.2">
          <circle cx="0" cy="0" r="14"/>
          <path d="M-7 -3 C-2 -11, 8 -8, 6 2 C4 10, -8 9, -9 0"/>
          <path d="M10 10 C18 16, 22 24, 14 28" stroke="#4A4641"/>
        </g>
        <g transform="translate(122,98) rotate(22)" opacity="0.2" fill="none" stroke="#8A1B1E" stroke-width="1.2">
          <circle cx="0" cy="0" r="12"/>
          <path d="M-6 -2 C-1 -9, 7 -6, 5 2 C3 8, -6 7, -7 0"/>
          <path d="M-12 8 C-18 14, -22 22, -14 25" stroke="#4A4641"/>
        </g>
      </svg>`;
      return {
        backgroundColor: '#F4EDE6',
        backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
        backgroundSize: '160px 160px',
      };
    }
    case 'starry': {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
        <rect width="160" height="160" fill="#18191E"/>
        <circle cx="24" cy="28" r="1.2" fill="#EFECE6" opacity="0.75"/>
        <circle cx="78" cy="18" r="0.9" fill="#EFECE6" opacity="0.55"/>
        <circle cx="134" cy="42" r="1.4" fill="#EFECE6" opacity="0.8"/>
        <circle cx="48" cy="94" r="1" fill="#EFECE6" opacity="0.6"/>
        <circle cx="112" cy="118" r="1.3" fill="#EFECE6" opacity="0.75"/>
        <circle cx="144" cy="142" r="0.9" fill="#EFECE6" opacity="0.5"/>
        <circle cx="18" cy="138" r="1.1" fill="#EFECE6" opacity="0.65"/>
        <path d="M96 64 L98 70 L104 72 L98 74 L96 80 L94 74 L88 72 L94 70 Z" fill="#EFECE6" opacity="0.5"/>
        <path d="M36 58 L37 62 L41 63 L37 64 L36 68 L35 64 L31 63 L35 62 Z" fill="#EFECE6" opacity="0.4"/>
      </svg>`;
      return {
        backgroundColor: '#18191E',
        backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
        backgroundSize: '160px 160px',
      };
    }
    case 'postcard': {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
        <rect width="180" height="180" fill="#ECE4D6"/>
        <rect x="8" y="8" width="164" height="164" fill="none" stroke="#B6ACA0" stroke-width="0.75" stroke-dasharray="4 4"/>
        <circle cx="136" cy="40" r="18" fill="none" stroke="#76736C" stroke-width="0.9" opacity="0.35"/>
        <circle cx="136" cy="40" r="13" fill="none" stroke="#76736C" stroke-width="0.7" opacity="0.35"/>
        <path d="M98 34 Q112 28 124 34 T150 34 M98 42 Q112 36 124 42 T150 42" stroke="#76736C" stroke-width="0.7" fill="none" opacity="0.35"/>
        <line x1="22" y1="138" x2="86" y2="138" stroke="#9C9388" stroke-width="0.8" opacity="0.4"/>
        <line x1="22" y1="150" x2="72" y2="150" stroke="#9C9388" stroke-width="0.8" opacity="0.4"/>
      </svg>`;
      return {
        backgroundColor: '#ECE4D6',
        backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
        backgroundSize: '180px 180px',
      };
    }
  }
}

export function isDarkPaper(paper: PaperId): boolean {
  return paper === 'starry';
}

export function formatStripTimestamp(iso?: string | null): string {
  const date = iso ? new Date(iso) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const datePart = safeDate.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
  const timePart = safeDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart.toUpperCase()} · ${timePart.toUpperCase()}`;
}

export function generateSampleHalfFrame(poseIndex: number, side: 'left' | 'right'): string {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Rich silver-gelatin gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 360, 480);
  const baseTone = side === 'left' ? 38 + poseIndex * 5 : 46 + poseIndex * 4;
  bg.addColorStop(0, `rgb(${baseTone + 24}, ${baseTone + 24}, ${baseTone + 24})`);
  bg.addColorStop(1, `rgb(${baseTone - 12}, ${baseTone - 12}, ${baseTone - 12})`);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 360, 480);

  // Studio key-light vignette
  const lightX = side === 'left' ? 140 : 220;
  const rad = ctx.createRadialGradient(lightX, 175, 20, lightX, 200, 240);
  rad.addColorStop(0, 'rgba(245, 245, 245, 0.35)');
  rad.addColorStop(1, 'rgba(10, 10, 10, 0.45)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 360, 480);

  // Expressive silhouette variations per pose
  const tilt = (poseIndex % 2 === 0 ? 1 : -1) * (side === 'left' ? 0.06 : -0.06);
  const headX = side === 'left' ? 195 + poseIndex * 4 : 165 - poseIndex * 4;
  const headY = 178 + (poseIndex === 2 ? -10 : 0);

  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(tilt);

  // Shoulders
  ctx.fillStyle = '#181817';
  ctx.beginPath();
  ctx.ellipse(0, 195, 130, 145, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Neck & head
  ctx.fillStyle = '#DCDAD5';
  ctx.fillRect(-20, 46, 40, 56);
  ctx.beginPath();
  ctx.ellipse(0, 0, 54, 68, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair / shadow contour
  ctx.fillStyle = '#1A1A19';
  ctx.beginPath();
  ctx.ellipse(side === 'left' ? -6 : 6, -24, 58, 46, 0, Math.PI * 0.9, Math.PI * 2.1);
  ctx.fill();

  // Subtle facial shadow
  ctx.fillStyle = 'rgba(20, 20, 19, 0.14)';
  ctx.beginPath();
  ctx.ellipse(side === 'left' ? 18 : -18, 6, 26, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Film frame edge & grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 650; i++) {
    const gx = (i * 73) % 360;
    const gy = (i * 137) % 480;
    ctx.fillRect(gx, gy, 1.5, 1.5);
  }

  return canvas.toDataURL('image/jpeg', 0.86);
}
