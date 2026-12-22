import React from 'react';
import { BuiltinIconId, HexCell } from '../types/desktop';

export interface IconCatalogItem {
  id: BuiltinIconId;
  name: string;
  category: 'system' | 'apps' | 'tools';
}

export const ICON_CATALOG: IconCatalogItem[] = [
  { id: 'v-studio', name: 'V 启动器', category: 'system' },
  { id: 'this-pc', name: '此电脑', category: 'system' },
  { id: 'camera', name: '相机', category: 'system' },
  { id: 'app-window', name: '窗口管理', category: 'system' },
  { id: 'recycle-bin', name: '回收站', category: 'system' },
  { id: 'explorer', name: '文件资源管理器', category: 'system' },
  { id: 'settings', name: '系统设置', category: 'system' },
  { id: 'chrome', name: 'Chrome 浏览器', category: 'apps' },
  { id: 'edge', name: 'Microsoft Edge', category: 'apps' },
  { id: 'intellij', name: 'IntelliJ IDEA', category: 'apps' },
  { id: 'vscode', name: 'VS Code', category: 'apps' },
  { id: 'bilibili', name: '哔哩哔哩', category: 'apps' },
  { id: 'wechat', name: '微信', category: 'apps' },
  { id: 'steam', name: 'Steam 游戏', category: 'apps' },
  { id: 'music', name: '云音乐', category: 'apps' },
  { id: 'terminal', name: '终端', category: 'tools' },
  { id: 'notes', name: '便签笔记', category: 'tools' },
  { id: 'photos', name: '相册', category: 'tools' },
  { id: 'folder', name: '常用文件夹', category: 'tools' },
  { id: 'browser', name: '快捷网页', category: 'tools' },
];

export function BuiltinDesktopIcon({
  id,
  size = 44,
  className = '',
}: {
  id: BuiltinIconId;
  size?: number;
  className?: string;
}) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 64 64',
    fill: 'none',
    className,
    'aria-hidden': true as const,
  };

  switch (id) {
    case 'v-studio':
      return (
        <svg {...props}>
          <defs>
            <radialGradient id="v-bg" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#1b3447" />
              <stop offset="100%" stopColor="#091521" />
            </radialGradient>
            <linearGradient id="v-stroke" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="28" fill="url(#v-bg)" stroke="#234257" strokeWidth="1.5" />
          <path
            d="M19 20L32 45L45 20"
            stroke="url(#v-stroke)"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M27 20L32 30L37 20"
            stroke="#38bdf8"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
          />
        </svg>
      );

    case 'this-pc':
      return (
        <svg {...props}>
          <defs>
            <linearGradient id="pc-screen" x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#26a9e0" />
              <stop offset="55%" stopColor="#1173a8" />
              <stop offset="100%" stopColor="#0a4c7a" />
            </linearGradient>
          </defs>
          <rect x="7" y="10" width="50" height="34" rx="3" fill="#2c3e50" />
          <rect x="9.5" y="12.5" width="45" height="29" rx="1.5" fill="url(#pc-screen)" />
          <path d="M9.5 12.5H54.5V24C42 26 24 20 9.5 29V12.5Z" fill="#ffffff" opacity="0.12" />
          <rect x="27" y="44" width="10" height="6" fill="#7f8c8d" />
          <rect x="20" y="49" width="24" height="3.5" rx="1.5" fill="#95a5a6" />
        </svg>
      );

    case 'camera':
      return (
        <svg {...props}>
          <rect x="8" y="15" width="48" height="36" rx="4" fill="#d7dce2" />
          <rect x="14" y="11" width="14" height="5" rx="1.5" fill="#b4bec8" />
          <rect x="44" y="19" width="7" height="27" rx="1.5" fill="#d96b18" />
          <circle cx="27" cy="34" r="12.5" fill="#9ea8b3" />
          <circle cx="27" cy="34" r="9" fill="#d96b18" />
          <circle cx="27" cy="34" r="5" fill="#9e4308" />
          <circle cx="24.5" cy="31.5" r="2" fill="#fed7aa" opacity="0.8" />
          <circle cx="38.5" cy="22" r="2.8" fill="#ea580c" />
        </svg>
      );

    case 'app-window':
      return (
        <svg {...props}>
          <rect x="7" y="11" width="50" height="42" rx="3.5" fill="#d5dce3" />
          <rect x="7" y="11" width="50" height="7" rx="2" fill="#b8c4d0" />
          <rect x="21" y="21" width="22" height="28" rx="1.5" fill="#0d5ea6" />
          <rect x="10" y="22" width="8" height="2.5" rx="1" fill="#8b99a8" />
          <rect x="10" y="27" width="8" height="2.5" rx="1" fill="#8b99a8" />
          <rect x="10" y="32" width="8" height="2.5" rx="1" fill="#8b99a8" />
          <rect x="10" y="37" width="8" height="2.5" rx="1" fill="#8b99a8" />
          <rect x="10" y="42" width="8" height="2.5" rx="1" fill="#8b99a8" />
          <rect x="46" y="22" width="8" height="2.5" rx="1" fill="#8b99a8" />
          <rect x="46" y="27" width="8" height="2.5" rx="1" fill="#8b99a8" />
          <rect x="46" y="32" width="8" height="2.5" rx="1" fill="#8b99a8" />
          <rect x="46" y="37" width="8" height="2.5" rx="1" fill="#8b99a8" />
          <rect x="46" y="42" width="8" height="2.5" rx="1" fill="#8b99a8" />
        </svg>
      );

    case 'recycle-bin':
      return (
        <svg {...props}>
          <defs>
            <linearGradient id="bin-metal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="35%" stopColor="#cbd5e1" />
              <stop offset="70%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          <path d="M22 10L39 7L43 22L24 23Z" fill="#38bdf8" />
          <path d="M18 14L35 12L38 24L20 24Z" fill="#0284c7" />
          <path d="M17 20H47L44 54C44 56 39 58 32 58C25 58 20 56 20 54L17 20Z" fill="url(#bin-metal)" />
          <ellipse cx="32" cy="20" rx="15" ry="4" fill="#334155" stroke="#cbd5e1" strokeWidth="1.5" />
          <path
            d="M36 33C34.5 31.5 32.5 31 30.5 31.5C27.5 32.3 25.5 35.3 26.2 38.5C27 42 30.5 43.8 33.8 43C36 42.5 37.5 40.5 37.8 38.5H32.5"
            stroke="#0ea5e9"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'chrome':
      return (
        <svg {...props}>
          <circle cx="32" cy="32" r="26" fill="#ffffff" />
          <path d="M32 6A26 26 0 0 1 54.5 19H32A13 13 0 0 0 20.8 25.5L9.5 19A26 26 0 0 1 32 6Z" fill="#EA4335" />
          <path d="M54.5 19A26 26 0 0 1 32 58L43.2 38.5A13 13 0 0 0 32 19H54.5Z" fill="#FBBC05" />
          <path d="M32 58A26 26 0 0 1 9.5 19L20.8 38.5A13 13 0 0 0 43.2 38.5L32 58Z" fill="#34A853" />
          <circle cx="32" cy="32" r="12" fill="#ffffff" />
          <circle cx="32" cy="32" r="9.5" fill="#4285F4" />
        </svg>
      );

    case 'edge':
      return (
        <svg {...props}>
          <defs>
            <linearGradient id="edge-a" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
            <linearGradient id="edge-b" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="25" fill="url(#edge-a)" />
          <path
            d="M12 29C14 14 29 7 43 12C53 16 57 25 56 32C51 25 40 24 33 27C25 30 23 39 29 44C36 49 47 47 52 43C46 53 33 58 21 53C12 49 10 38 12 29Z"
            fill="url(#edge-b)"
          />
          <circle cx="33" cy="35" r="8" fill="#0f172a" opacity="0.22" />
        </svg>
      );

    case 'explorer':
      return (
        <svg {...props}>
          <defs>
            <linearGradient id="folder-body" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fcd34d" />
              <stop offset="100%" stopColor="#eab308" />
            </linearGradient>
          </defs>
          <path d="M8 17C8 14.8 9.8 13 12 13H25L30 18H52C54.2 18 56 19.8 56 22V48C56 50.2 54.2 52 52 52H12C9.8 52 8 50.2 8 48V17Z" fill="#d97706" />
          <path d="M8 23C8 20.8 9.8 19 12 19H52C54.2 19 56 20.8 56 23V48C56 50.2 54.2 52 52 52H12C9.8 52 8 50.2 8 48V23Z" fill="url(#folder-body)" />
          <rect x="22" y="45" width="20" height="7" rx="2" fill="#2563eb" />
          <rect x="26" y="47" width="12" height="3" rx="1" fill="#60a5fa" />
        </svg>
      );

    case 'intellij':
      return (
        <svg {...props}>
          <defs>
            <linearGradient id="ij-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fe315d" />
              <stop offset="50%" stopColor="#f97a12" />
              <stop offset="100%" stopColor="#087cfa" />
            </linearGradient>
          </defs>
          <rect x="7" y="7" width="50" height="50" rx="9" fill="url(#ij-grad)" />
          <rect x="15" y="15" width="34" height="34" rx="4" fill="#111318" />
          <path d="M22 22H28M25 22V34M22 34H28" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          <path d="M38 22V31C38 33.5 36.2 35 33.8 35C32.4 35 31.3 34.4 30.6 33.5" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          <line x1="21" y1="42" x2="34" y2="42" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'bilibili':
      return (
        <svg {...props}>
          <path d="M20 12L26 19M44 12L38 19" stroke="#00a1d6" strokeWidth="4" strokeLinecap="round" />
          <rect x="9" y="19" width="46" height="34" rx="9" stroke="#00a1d6" strokeWidth="4.5" fill="#ffffff" />
          <rect x="20" y="30" width="5" height="9" rx="2.5" fill="#00a1d6" />
          <rect x="39" y="30" width="5" height="9" rx="2.5" fill="#00a1d6" />
          <path d="M26 43C28 45.5 31 45.5 32 43C33 45.5 36 45.5 38 43" stroke="#00a1d6" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'wechat':
      return (
        <svg {...props}>
          <rect x="6" y="6" width="52" height="52" rx="13" fill="#07c160" />
          <ellipse cx="26" cy="29" rx="13" ry="10.5" fill="#ffffff" />
          <path d="M18 37L15 43L23 39Z" fill="#ffffff" />
          <circle cx="21.5" cy="27.5" r="2" fill="#07c160" />
          <circle cx="30" cy="27.5" r="2" fill="#07c160" />
          <ellipse cx="40" cy="38" rx="10.5" ry="8.5" fill="#e6f9ee" stroke="#07c160" strokeWidth="1.5" />
          <path d="M46 44L49 49L42 46Z" fill="#e6f9ee" />
          <circle cx="36.5" cy="37" r="1.6" fill="#07c160" />
          <circle cx="43.5" cy="37" r="1.6" fill="#07c160" />
        </svg>
      );

    case 'vscode':
      return (
        <svg {...props}>
          <path d="M44 9L54 14V50L44 55L13 32L44 9Z" fill="#007acc" />
          <path d="M44 9L24 32L44 55L54 50V14L44 9Z" fill="#1f9cf0" />
          <path d="M10 22L16 19L44 43V55L10 22Z" fill="#0065a9" />
          <path d="M10 42L16 45L44 21V9L10 42Z" fill="#29b6f6" />
        </svg>
      );

    case 'terminal':
      return (
        <svg {...props}>
          <rect x="7" y="11" width="50" height="42" rx="7" fill="#181c24" stroke="#475569" strokeWidth="2" />
          <path d="M18 24L27 32L18 40" stroke="#38bdf8" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="31" y1="40" x2="45" y2="40" stroke="#e2e8f0" strokeWidth="3.8" strokeLinecap="round" />
        </svg>
      );

    case 'music':
      return (
        <svg {...props}>
          <defs>
            <linearGradient id="music-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#e11d48" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="26" fill="url(#music-bg)" />
          <path d="M27 42V22L44 18V38" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="23" cy="42" r="5" fill="#ffffff" />
          <circle cx="40" cy="38" r="5" fill="#ffffff" />
        </svg>
      );

    case 'steam':
      return (
        <svg {...props}>
          <defs>
            <linearGradient id="steam-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b2838" />
              <stop offset="100%" stopColor="#125587" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="26" fill="url(#steam-bg)" />
          <circle cx="40" cy="24" r="7.5" stroke="#ffffff" strokeWidth="4" />
          <circle cx="40" cy="24" r="3" fill="#ffffff" />
          <circle cx="24" cy="40" r="6" stroke="#ffffff" strokeWidth="3.5" />
          <line x1="34" y1="29" x2="28" y2="35" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
          <line x1="9" y1="36" x2="22" y2="41" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
        </svg>
      );

    case 'notes':
      return (
        <svg {...props}>
          <rect x="11" y="8" width="42" height="48" rx="6" fill="#fef08a" />
          <rect x="11" y="8" width="42" height="11" rx="4" fill="#facc15" />
          <line x1="19" y1="28" x2="45" y2="28" stroke="#a16207" strokeWidth="3" strokeLinecap="round" />
          <line x1="19" y1="36" x2="45" y2="36" stroke="#a16207" strokeWidth="3" strokeLinecap="round" />
          <line x1="19" y1="44" x2="35" y2="44" stroke="#a16207" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'settings':
      return (
        <svg {...props}>
          <defs>
            <linearGradient id="gear-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="20" stroke="url(#gear-grad)" strokeWidth="10" strokeDasharray="8 7" />
          <circle cx="32" cy="32" r="14" fill="#64748b" />
          <circle cx="32" cy="32" r="7" fill="#0f172a" />
        </svg>
      );

    case 'photos':
      return (
        <svg {...props}>
          <rect x="8" y="12" width="48" height="40" rx="7" fill="#38bdf8" />
          <circle cx="22" cy="24" r="5" fill="#fde047" />
          <path d="M10 48L24 31L35 42L43 34L54 48H10Z" fill="#0284c7" />
          <path d="M10 48L22 36L31 48H10Z" fill="#0369a1" />
        </svg>
      );

    case 'folder':
      return (
        <svg {...props}>
          <path d="M8 18C8 15 10 13 13 13H26L31 18H51C54 18 56 20 56 23V47C56 50 54 52 51 52H13C10 52 8 50 8 47V18Z" fill="#3b82f6" />
          <path d="M8 24H56V47C56 50 54 52 51 52H13C10 52 8 50 8 47V24Z" fill="#60a5fa" />
        </svg>
      );

    case 'browser':
    default:
      return (
        <svg {...props}>
          <circle cx="32" cy="32" r="24" fill="#0ea5e9" />
          <ellipse cx="32" cy="32" rx="11" ry="24" stroke="#e0f2fe" strokeWidth="2.5" />
          <line x1="8" y1="32" x2="56" y2="32" stroke="#e0f2fe" strokeWidth="2.5" />
          <line x1="12" y1="21" x2="52" y2="21" stroke="#e0f2fe" strokeWidth="2" />
          <line x1="12" y1="43" x2="52" y2="43" stroke="#e0f2fe" strokeWidth="2" />
        </svg>
      );
  }
}

export function WindowsStartIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="win11-blue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60cdff" />
          <stop offset="100%" stopColor="#0078d4" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="9.3" height="9.3" rx="1.2" fill="url(#win11-blue)" />
      <rect x="12.7" y="2" width="9.3" height="9.3" rx="1.2" fill="url(#win11-blue)" />
      <rect x="2" y="12.7" width="9.3" height="9.3" rx="1.2" fill="url(#win11-blue)" />
      <rect x="12.7" y="12.7" width="9.3" height="9.3" rx="1.2" fill="url(#win11-blue)" />
    </svg>
  );
}

export function TaskViewIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="7" width="12" height="12" rx="2" fill="#1e293b" opacity="0.88" />
      <rect x="9" y="4" width="12" height="12" rx="2" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" opacity="0.92" />
    </svg>
  );
}

export function HexCellIconRenderer({
  cell,
  size,
}: {
  cell: HexCell;
  size: number;
}) {
  const scaled = Math.round(size * cell.iconScale);

  if (cell.iconType === 'empty') {
    return null;
  }

  if (cell.iconType === 'upload' && cell.customImageUrl) {
    return (
      <img
        src={cell.customImageUrl}
        alt={cell.label}
        referrerPolicy="no-referrer"
        style={{ width: scaled, height: scaled }}
        className="object-contain rounded-lg pointer-events-none select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
      />
    );
  }

  if (cell.iconType === 'emoji' && cell.emoji) {
    return (
      <span
        style={{ fontSize: Math.round(scaled * 0.78), lineHeight: 1 }}
        className="pointer-events-none select-none drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]"
      >
        {cell.emoji}
      </span>
    );
  }

  return (
    <div className="pointer-events-none select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]">
      <BuiltinDesktopIcon id={cell.builtinIcon || 'app-window'} size={scaled} />
    </div>
  );
}
