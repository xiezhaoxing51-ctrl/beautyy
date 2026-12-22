import React from 'react';
import { WallpaperId } from '../types/desktop';

export interface WallpaperOption {
  id: WallpaperId;
  name: string;
  previewGradient: string;
}

export const WALLPAPER_OPTIONS: WallpaperOption[] = [
  {
    id: 'twilight-sparkler',
    name: '黄昏星火',
    previewGradient: 'linear-gradient(180deg, #322c4a 0%, #7d4860 48%, #e07b5c 76%, #131829 100%)',
  },
  {
    id: 'alpine-aurora',
    name: '极光雪峰',
    previewGradient: 'linear-gradient(160deg, #071324 0%, #0f3a4a 45%, #1ea896 72%, #090e1a 100%)',
  },
  {
    id: 'kyoto-dusk',
    name: '暮色晴云',
    previewGradient: 'linear-gradient(180deg, #1d2b53 0%, #7e4b77 45%, #f59e8b 78%, #1e1b2e 100%)',
  },
  {
    id: 'misty-horizon',
    name: '晨雾极简',
    previewGradient: 'linear-gradient(180deg, #dbeafe 0%, #e2e8f0 52%, #cbd5e1 100%)',
  },
];

export function WallpaperBackdrop({
  wallpaperId,
  customWallpaperUrl,
}: {
  wallpaperId: WallpaperId;
  customWallpaperUrl?: string;
}) {
  if (wallpaperId === 'custom' && customWallpaperUrl) {
    return (
      <div className="absolute inset-0 overflow-hidden bg-slate-950">
        <img
          src={customWallpaperUrl}
          alt="自定义桌面壁纸"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover select-none pointer-events-none"
        />
      </div>
    );
  }

  if (wallpaperId === 'alpine-aurora') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <linearGradient id="aurora-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#040914" />
              <stop offset="48%" stopColor="#0b1f33" />
              <stop offset="78%" stopColor="#123847" />
              <stop offset="100%" stopColor="#060c17" />
            </linearGradient>
            <linearGradient id="aurora-ribbon-1" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0" />
              <stop offset="35%" stopColor="#34d399" stopOpacity="0.42" />
              <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="aurora-ribbon-2" x1="0" y1="0" x2="1" y2="0.2">
              <stop offset="0%" stopColor="#818cf8" stopOpacity="0" />
              <stop offset="45%" stopColor="#22d3ee" stopOpacity="0.28" />
              <stop offset="80%" stopColor="#10b981" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
            <filter id="aurora-blur">
              <feGaussianBlur stdDeviation="34" />
            </filter>
          </defs>
          <rect width="1920" height="1080" fill="url(#aurora-sky)" />
          {/* Stars */}
          <g fill="#e2e8f0" opacity="0.65">
            <circle cx="180" cy="140" r="1.5" />
            <circle cx="420" cy="95" r="1.2" />
            <circle cx="670" cy="180" r="1.8" />
            <circle cx="940" cy="110" r="1.3" />
            <circle cx="1220" cy="160" r="1.7" />
            <circle cx="1480" cy="90" r="1.4" />
            <circle cx="1710" cy="175" r="1.6" />
            <circle cx="310" cy="260" r="1.1" />
            <circle cx="1580" cy="240" r="1.2" />
          </g>
          {/* Aurora Curtains */}
          <path
            d="M-100 320 C340 120 720 420 1160 220 C1480 80 1760 280 2020 180 L2020 460 C1700 540 1440 340 1120 480 C680 650 320 380 -100 520 Z"
            fill="url(#aurora-ribbon-1)"
            filter="url(#aurora-blur)"
          />
          <path
            d="M120 220 C520 60 880 310 1320 140 C1620 40 1860 190 2020 120 L2020 340 C1760 400 1520 260 1220 370 C820 510 460 280 120 390 Z"
            fill="url(#aurora-ribbon-2)"
            filter="url(#aurora-blur)"
          />
          {/* Mountain ranges */}
          <path d="M0 780 L280 560 L520 690 L820 480 L1140 680 L1460 510 L1760 660 L1920 590 L1920 1080 L0 1080 Z" fill="#0a1626" />
          <path d="M0 840 L210 700 L480 810 L760 630 L1050 790 L1380 650 L1690 800 L1920 710 L1920 1080 L0 1080 Z" fill="#07101d" />
          {/* Reflective lake */}
          <rect x="0" y="840" width="1920" height="240" fill="#050b14" opacity="0.82" />
          <ellipse cx="960" cy="920" rx="540" ry="60" fill="#2dd4bf" opacity="0.09" filter="url(#aurora-blur)" />
        </svg>
      </div>
    );
  }

  if (wallpaperId === 'kyoto-dusk') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <linearGradient id="kyoto-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b264f" />
              <stop offset="35%" stopColor="#4c3a6e" />
              <stop offset="68%" stopColor="#c96b7c" />
              <stop offset="86%" stopColor="#f4a27e" />
              <stop offset="100%" stopColor="#261c33" />
            </linearGradient>
            <filter id="cloud-soft">
              <feGaussianBlur stdDeviation="18" />
            </filter>
          </defs>
          <rect width="1920" height="1080" fill="url(#kyoto-sky)" />
          <circle cx="1380" cy="680" r="140" fill="#ffd6a5" opacity="0.32" filter="url(#cloud-soft)" />
          <ellipse cx="420" cy="540" rx="340" ry="65" fill="#f9a88c" opacity="0.28" filter="url(#cloud-soft)" />
          <ellipse cx="1220" cy="430" rx="420" ry="75" fill="#e58ca1" opacity="0.24" filter="url(#cloud-soft)" />
          <ellipse cx="1640" cy="590" rx="280" ry="50" fill="#fed7aa" opacity="0.26" filter="url(#cloud-soft)" />
          {/* Distant pagoda & rooftops silhouette */}
          <path d="M0 860 L260 830 L520 855 L880 815 L1260 850 L1640 820 L1920 845 L1920 1080 L0 1080 Z" fill="#191628" />
          <path d="M1420 830 L1445 785 L1470 830 M1410 795 L1480 795 L1468 770 L1422 770 Z M1418 770 L1472 770 L1460 745 L1430 745 Z M1442 745 L1448 710" fill="#191628" stroke="#191628" strokeWidth="3" />
          {/* Power lines */}
          <path d="M0 420 Q960 510 1920 390" stroke="#1b1429" strokeWidth="1.5" fill="none" opacity="0.45" />
          <path d="M0 455 Q960 545 1920 430" stroke="#1b1429" strokeWidth="1.2" fill="none" opacity="0.35" />
        </svg>
      </div>
    );
  }

  if (wallpaperId === 'misty-horizon') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <linearGradient id="mist-sky" x1="0" y1="0" x2="0.2" y2="1">
              <stop offset="0%" stopColor="#c7d9ec" />
              <stop offset="45%" stopColor="#e2e8f0" />
              <stop offset="72%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
            <filter id="mist-blur">
              <feGaussianBlur stdDeviation="28" />
            </filter>
          </defs>
          <rect width="1920" height="1080" fill="url(#mist-sky)" />
          <ellipse cx="960" cy="480" rx="680" ry="180" fill="#ffffff" opacity="0.65" filter="url(#mist-blur)" />
          <path d="M0 720 Q480 640 960 700 T1920 670 L1920 1080 L0 1080 Z" fill="#94a3b8" opacity="0.32" />
          <path d="M0 800 Q540 730 1120 790 T1920 760 L1920 1080 L0 1080 Z" fill="#64748b" opacity="0.24" />
          <path d="M0 890 Q640 845 1280 895 T1920 870 L1920 1080 L0 1080 Z" fill="#475569" opacity="0.18" />
        </svg>
      </div>
    );
  }

  // Default: 'twilight-sparkler' — atmospheric dusk scene inspired by Reference Image 1
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        <defs>
          <linearGradient id="twilight-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#262845" />
            <stop offset="32%" stopColor="#46385c" />
            <stop offset="56%" stopColor="#944d63" />
            <stop offset="72%" stopColor="#e3765c" />
            <stop offset="82%" stopColor="#f6a06e" />
            <stop offset="100%" stopColor="#12182b" />
          </linearGradient>
          <radialGradient id="sparkler-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff7d6" stopOpacity="1" />
            <stop offset="28%" stopColor="#fbbf24" stopOpacity="0.72" />
            <stop offset="65%" stopColor="#f97316" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
          </radialGradient>
          <filter id="soft-cloud">
            <feGaussianBlur stdDeviation="24" />
          </filter>
          <filter id="spark-bloom">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        {/* Dusk gradient sky */}
        <rect width="1920" height="1080" fill="url(#twilight-sky)" />

        {/* Soft twilight clouds */}
        <ellipse cx="360" cy="470" rx="340" ry="62" fill="#c95d6e" opacity="0.45" filter="url(#soft-cloud)" />
        <ellipse cx="940" cy="540" rx="460" ry="70" fill="#e87966" opacity="0.42" filter="url(#soft-cloud)" />
        <ellipse cx="1520" cy="460" rx="360" ry="58" fill="#824565" opacity="0.4" filter="url(#soft-cloud)" />
        <ellipse cx="1220" cy="690" rx="520" ry="75" fill="#fb9d67" opacity="0.38" filter="url(#soft-cloud)" />

        {/* Distant wind turbines (left & mid) */}
        <g stroke="#1b1c30" strokeLinecap="round" opacity="0.72">
          {/* Turbine 1 */}
          <line x1="470" y1="820" x2="478" y2="330" strokeWidth="9" />
          <line x1="478" y1="330" x2="625" y2="205" strokeWidth="6.5" />
          <line x1="478" y1="330" x2="310" y2="275" strokeWidth="6.5" />
          <line x1="478" y1="330" x2="495" y2="510" strokeWidth="6.5" />
          {/* Turbine 2 */}
          <line x1="910" y1="840" x2="914" y2="545" strokeWidth="5.5" />
          <line x1="914" y1="545" x2="1015" y2="470" strokeWidth="4" />
          <line x1="914" y1="545" x2="810" y2="505" strokeWidth="4" />
          <line x1="914" y1="545" x2="925" y2="660" strokeWidth="4" />
        </g>

        {/* Left silhouette branch */}
        <path
          d="M0 900 C60 760 110 610 155 440 M105 630 C165 565 190 525 225 460 M85 690 C45 620 25 560 10 490"
          stroke="#19192b"
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          opacity="0.7"
        />

        {/* Silhouette figure on right holding a sparkler */}
        <g fill="#121629" opacity="0.92">
          {/* Head & flowing hair */}
          <circle cx="1310" cy="215" r="54" />
          <path d="M1260 225 C1245 310 1245 390 1265 440 L1350 430 C1365 360 1365 270 1350 220 Z" />
          {/* Torso & coat silhouette */}
          <path d="M1255 270 C1195 360 1185 520 1160 880 L1455 880 C1430 620 1405 420 1365 310 Z" />
          {/* Extended arm holding sparkler stick */}
          <path d="M1350 325 L1555 235 L1572 262 L1375 375 Z" />
          <line x1="1560" y1="248" x2="1672" y2="288" stroke="#121629" strokeWidth="5" strokeLinecap="round" />
        </g>

        {/* Sparkler burst glow */}
        <circle cx="1675" cy="292" r="145" fill="url(#sparkler-glow)" />
        <g stroke="#fde68a" strokeLinecap="round" opacity="0.95">
          <line x1="1675" y1="292" x2="1730" y2="255" strokeWidth="2.5" />
          <line x1="1675" y1="292" x2="1742" y2="305" strokeWidth="2" />
          <line x1="1675" y1="292" x2="1715" y2="352" strokeWidth="2.2" />
          <line x1="1675" y1="292" x2="1640" y2="345" strokeWidth="2" />
          <line x1="1675" y1="292" x2="1628" y2="262" strokeWidth="1.8" />
          <line x1="1675" y1="292" x2="1690" y2="228" strokeWidth="2.2" />
        </g>
        <g fill="#fef08a" filter="url(#spark-bloom)">
          <circle cx="1675" cy="292" r="16" />
        </g>
        <g fill="#fffbeb">
          <circle cx="1675" cy="292" r="6" />
          <circle cx="1748" cy="264" r="3" />
          <circle cx="1760" cy="318" r="2.6" />
          <circle cx="1726" cy="368" r="2.8" />
          <circle cx="1700" cy="396" r="2.2" />
          <circle cx="1778" cy="348" r="2" />
          <circle cx="1645" cy="366" r="2.2" />
          <circle cx="1712" cy="222" r="2.4" />
        </g>

        {/* Dark meadow hillside & tall grass silhouettes */}
        <path d="M0 830 Q480 790 980 835 T1920 805 L1920 1080 L0 1080 Z" fill="#0d1324" />
        <path d="M0 885 Q580 850 1160 895 T1920 865 L1920 1080 L0 1080 Z" fill="#080d1a" />

        {/* Subtle warm-lit grass blades along right horizon */}
        <g stroke="#d97757" strokeWidth="2.2" strokeLinecap="round" opacity="0.45">
          <path d="M1380 880 Q1390 830 1408 790" fill="none" />
          <path d="M1420 885 Q1425 835 1445 802" fill="none" />
          <path d="M1480 875 Q1472 820 1495 778" fill="none" />
          <path d="M1560 870 Q1570 818 1590 785" fill="none" />
          <path d="M1640 868 Q1630 810 1658 770" fill="none" />
          <path d="M1740 862 Q1750 815 1775 782" fill="none" />
        </g>
      </svg>
    </div>
  );
}
