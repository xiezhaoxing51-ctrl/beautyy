export type BuiltinIconId =
  | 'v-studio'
  | 'this-pc'
  | 'camera'
  | 'app-window'
  | 'recycle-bin'
  | 'chrome'
  | 'edge'
  | 'explorer'
  | 'intellij'
  | 'bilibili'
  | 'wechat'
  | 'vscode'
  | 'terminal'
  | 'music'
  | 'steam'
  | 'notes'
  | 'settings'
  | 'photos'
  | 'folder'
  | 'browser';

export type HexIconType = 'builtin' | 'upload' | 'emoji' | 'empty';

export interface HexCell {
  id: string;
  /** Axial coordinates relative to center hub (0, 0) */
  q: number;
  r: number;
  label: string;
  iconType: HexIconType;
  builtinIcon?: BuiltinIconId;
  customImageUrl?: string;
  emoji?: string;
  iconScale: number; // 0.6 - 1.35
  actionUrl?: string;
  windowAppId?: string;
}

export interface HoneycombGroup {
  id: string;
  title: string;
  subtitle?: string;
  /** Position of the center hub in viewport percentage or pixels */
  x: number;
  y: number;
  collapsed: boolean;
  accentColor: string;
  hubDotMatrix: boolean;
  cells: HexCell[];
}

export type CollapseAnimationType =
  | 'converge'
  | 'spiral'
  | 'ripple'
  | 'elastic'
  | 'flip';

export type HoverEffectType =
  | 'float-glow'
  | 'pulse-scale'
  | 'border-bright'
  | 'tilt-3d';

export type HubIdleEffect = 'breathe' | 'matrix' | 'static';

export interface HoneycombStyleConfig {
  hexSize: number; // Circumradius or width basis in px (72 - 124)
  gap: number; // 0 - 12 px
  fillColor: string; // hex color for interior
  fillOpacity: number; // 0 - 0.95
  backdropBlur: number; // 0 - 24 px
  borderWidth: number; // 1 - 4 px
  glowIntensity: number; // 0 - 1
  showEmptySlots: boolean;
  showLabelsOnHover: boolean;
  collapseAnimation: CollapseAnimationType;
  hoverEffect: HoverEffectType;
  hubIdleEffect: HubIdleEffect;
  animationDuration: number; // 0.2 - 0.9 seconds
  staggerMs: number; // 0 - 80 ms
}

export type TaskbarMode = 'clear' | 'acrylic' | 'blur' | 'floating' | 'normal';

export interface TaskbarConfig {
  mode: TaskbarMode;
  opacity: number; // 0 - 100
  blur: number; // 0 - 32
  tintColor: string;
  alignment: 'center' | 'left';
  showSearchBox: boolean;
  showTopBorder: boolean;
  height: number; // 44 - 58
  autoHide: boolean;
  showWindowBehindDemo: boolean;
}

export type WallpaperId =
  | 'twilight-sparkler'
  | 'alpine-aurora'
  | 'kyoto-dusk'
  | 'misty-horizon'
  | 'custom';

export interface DesktopConfig {
  wallpaperId: WallpaperId;
  customWallpaperUrl?: string;
  groups: HoneycombGroup[];
  hexStyle: HoneycombStyleConfig;
  taskbar: TaskbarConfig;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  accent: string;
  config: {
    wallpaperId: WallpaperId;
    hexStyle: Partial<HoneycombStyleConfig>;
    taskbar: Partial<TaskbarConfig>;
    groupAccent: string;
  };
}

export interface OpenWindowState {
  id: string;
  appId: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minimized: boolean;
}

export interface DesktopShortcut {
  id: string;
  label: string;
  iconType: HexIconType;
  builtinIcon?: BuiltinIconId;
  customImageUrl?: string;
  emoji?: string;
  actionUrl?: string;
  windowAppId?: string;
  x: number;
  y: number;
}
