import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  FolderPlus,
  Pencil,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  DesktopConfig,
  DesktopShortcut,
  HexCell,
  HoneycombGroup,
  HoneycombStyleConfig,
  OpenWindowState,
  TaskbarConfig,
  ThemePreset,
} from './types/desktop';
import { DEFAULT_DESKTOP_CONFIG } from './data/presets';
import { WallpaperBackdrop } from './components/WallpaperBackdrop';
import { HoneycombCluster } from './components/HoneycombCluster';
import { TransparentTaskbar } from './components/TransparentTaskbar';
import { DemoWindow } from './components/DemoWindow';
import { StudioSidebar } from './components/StudioSidebar';
import { DownloadAppModal } from './components/DownloadAppModal';
import { BuiltinDesktopIcon } from './components/DesktopIcons';

const STORAGE_KEY = 'hexdesk_desktop_config_v1';

/** Candidate axial slots ordered outward in 3 concentric rings from center hub (0, 0) */
const CANDIDATE_AXIAL_SLOTS: [number, number][] = [
  // Ring 1
  [1, 0],
  [0, -1],
  [1, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
  // Ring 2
  [2, -1],
  [2, 0],
  [1, 1],
  [-1, -1],
  [-2, 0],
  [-2, 1],
  [0, -2],
  [1, -2],
  [2, -2],
  [0, 2],
  [-1, 2],
  [-2, 2],
  // Ring 3
  [3, 0],
  [3, -1],
  [3, -2],
  [2, 1],
  [1, 2],
  [-3, 0],
  [-3, 1],
  [-3, 2],
  [-2, -1],
  [-1, -2],
];

const INITIAL_DESKTOP_SHORTCUTS: DesktopShortcut[] = [
  {
    id: 'desk-vscode',
    label: 'VS Code',
    iconType: 'builtin',
    builtinIcon: 'vscode',
    actionUrl: 'code',
    windowAppId: 'vscode',
    x: 42,
    y: 96,
  },
  {
    id: 'desk-steam',
    label: 'Steam 游戏',
    iconType: 'builtin',
    builtinIcon: 'steam',
    actionUrl: 'steam://open/main',
    windowAppId: 'chrome',
    x: 42,
    y: 196,
  },
];

function loadInitialConfig(): DesktopConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DESKTOP_CONFIG;
    const parsed = JSON.parse(raw) as DesktopConfig;
    if (parsed && Array.isArray(parsed.groups) && parsed.hexStyle && parsed.taskbar) {
      return parsed;
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_DESKTOP_CONFIG;
}

interface CellContextMenuState {
  x: number;
  y: number;
  groupId: string;
  cell: HexCell;
}

export default function App() {
  const [config, setConfig] = useState<DesktopConfig>(loadInitialConfig);
  const [studioOpen, setStudioOpen] = useState(true);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    () => config.groups[0]?.id || 'group-system'
  );
  const [selectedCellId, setSelectedCellId] = useState<string | null>(
    () => config.groups[0]?.cells[0]?.id || null
  );
  const [desktopShortcuts, setDesktopShortcuts] = useState<DesktopShortcut[]>(
    INITIAL_DESKTOP_SHORTCUTS
  );
  const [draggingShortcutId, setDraggingShortcutId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<CellContextMenuState | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  // Open desktop windows (Chrome window pre-positioned to demonstrate Reference Image 2's transparent taskbar pass-through)
  const [openWindows, setOpenWindows] = useState<OpenWindowState[]>(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const h = typeof window !== 'undefined' ? window.innerHeight : 900;
    return [
      {
        id: 'win-chrome-demo',
        appId: 'chrome',
        title: 'Google Chrome · 透明任务栏穿透演示',
        x: Math.max(360, Math.round(w * 0.36)),
        y: Math.max(360, h - 310),
        width: 520,
        height: 310,
        minimized: !loadInitialConfig().taskbar.showWindowBehindDemo,
      },
    ];
  });
  const [activeWindowId, setActiveWindowId] = useState<string | null>('win-chrome-demo');

  // Persist user configuration to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore quota errors
    }
  }, [config]);

  // Dismiss context menu on outside click / Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (contextMenu) {
          setContextMenu(null);
        } else if (editMode) {
          setEditMode(false);
        } else {
          setStudioOpen((prev) => !prev);
        }
      }
    };
    const onWindowClick = () => setContextMenu(null);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('click', onWindowClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('click', onWindowClick);
    };
  }, [editMode, contextMenu]);

  // Sync demo browser window visibility with taskbar.showWindowBehindDemo toggle
  const handleUpdateTaskbar = useCallback((patch: Partial<TaskbarConfig>) => {
    setConfig((prev) => ({
      ...prev,
      taskbar: { ...prev.taskbar, ...patch },
    }));

    if (typeof patch.showWindowBehindDemo === 'boolean') {
      const show = patch.showWindowBehindDemo;
      setOpenWindows((prev) => {
        const exists = prev.find((w) => w.id === 'win-chrome-demo');
        if (exists) {
          return prev.map((w) =>
            w.id === 'win-chrome-demo' ? { ...w, minimized: !show } : w
          );
        }
        if (show) {
          return [
            ...prev,
            {
              id: 'win-chrome-demo',
              appId: 'chrome',
              title: 'Google Chrome · 透明任务栏穿透演示',
              x: Math.max(320, Math.round(window.innerWidth * 0.36)),
              y: Math.max(360, window.innerHeight - 310),
              width: 520,
              height: 310,
              minimized: false,
            },
          ];
        }
        return prev;
      });
      if (show) setActiveWindowId('win-chrome-demo');
    }
  }, []);

  const handleToggleCollapse = useCallback((groupId: string) => {
    setConfig((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId ? { ...g, collapsed: !g.collapsed } : g
      ),
    }));
  }, []);

  const handleToggleAllGroups = useCallback(() => {
    setConfig((prev) => {
      const anyExpanded = prev.groups.some((g) => !g.collapsed);
      return {
        ...prev,
        groups: prev.groups.map((g) => ({ ...g, collapsed: anyExpanded })),
      };
    });
  }, []);

  const handleMoveGroup = useCallback((groupId: string, x: number, y: number) => {
    setConfig((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => (g.id === groupId ? { ...g, x, y } : g)),
    }));
  }, []);

  const handleMoveCell = useCallback(
    (groupId: string, cellId: string, targetQ: number, targetR: number) => {
      if (targetQ === 0 && targetR === 0) return;
      setConfig((prev) => ({
        ...prev,
        groups: prev.groups.map((g) => {
          if (g.id !== groupId) return g;
          const moving = g.cells.find((c) => c.id === cellId);
          if (!moving) return g;
          const occupant = g.cells.find(
            (c) => c.id !== cellId && c.q === targetQ && c.r === targetR
          );
          return {
            ...g,
            cells: g.cells.map((c) => {
              if (c.id === cellId) return { ...c, q: targetQ, r: targetR };
              if (occupant && c.id === occupant.id) {
                return { ...c, q: moving.q, r: moving.r };
              }
              return c;
            }),
          };
        }),
      }));
    },
    []
  );

  const handleUpdateGroup = useCallback(
    (groupId: string, patch: Partial<HoneycombGroup>) => {
      setConfig((prev) => ({
        ...prev,
        groups: prev.groups.map((g) => (g.id === groupId ? { ...g, ...patch } : g)),
      }));
    },
    []
  );

  const handleAddGroup = useCallback(() => {
    const newId = `group-${Date.now()}`;
    const offset = (config.groups.length % 4) * 55;
    const newGroup: HoneycombGroup = {
      id: newId,
      title: `新分类 ${config.groups.length + 1}`,
      x: 240 + offset,
      y: 220 + offset,
      collapsed: false,
      accentColor: '#38bdf8',
      hubDotMatrix: true,
      cells: [
        {
          id: `${newId}-c1`,
          q: 0,
          r: -1,
          label: 'Chrome',
          iconType: 'builtin',
          builtinIcon: 'chrome',
          iconScale: 0.95,
          windowAppId: 'chrome',
        },
        {
          id: `${newId}-c2`,
          q: 1,
          r: -1,
          label: 'VS Code',
          iconType: 'builtin',
          builtinIcon: 'vscode',
          iconScale: 0.95,
          windowAppId: 'vscode',
        },
        {
          id: `${newId}-c3`,
          q: 1,
          r: 0,
          label: '空位',
          iconType: 'empty',
          iconScale: 0.95,
        },
        {
          id: `${newId}-c4`,
          q: 0,
          r: 1,
          label: '音乐',
          iconType: 'builtin',
          builtinIcon: 'music',
          iconScale: 0.95,
          windowAppId: 'music',
        },
      ],
    };

    setConfig((prev) => ({
      ...prev,
      groups: [...prev.groups, newGroup],
    }));
    setSelectedGroupId(newId);
    setSelectedCellId(newGroup.cells[0].id);
  }, [config.groups.length]);

  const handleDeleteGroup = useCallback((groupId: string) => {
    setConfig((prev) => {
      if (prev.groups.length <= 1) return prev;
      const next = prev.groups.filter((g) => g.id !== groupId);
      setSelectedGroupId(next[0].id);
      setSelectedCellId(next[0].cells[0]?.id || null);
      return { ...prev, groups: next };
    });
  }, []);

  const handleUpdateCell = useCallback(
    (groupId: string, cellId: string, patch: Partial<HexCell>) => {
      setConfig((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id === groupId
            ? {
                ...g,
                cells: g.cells.map((c) =>
                  c.id === cellId ? { ...c, ...patch } : c
                ),
              }
            : g
        ),
      }));
    },
    []
  );

  /** Helper: inserts a new app into the first empty slot OR spawns a new adjacent hexagon slot */
  const addAppIntoGroup = useCallback(
    (
      groupId: string,
      appData: Omit<HexCell, 'id' | 'q' | 'r' | 'iconScale'> & { iconScale?: number }
    ) => {
      setConfig((prev) => {
        const target = prev.groups.find((g) => g.id === groupId);
        if (!target) return prev;

        // Prefer filling an existing empty slot first, otherwise allocate next nearest axial neighbor
        const emptySlot = target.cells.find((c) => c.iconType === 'empty');
        if (emptySlot) {
          setSelectedGroupId(groupId);
          setSelectedCellId(emptySlot.id);
          return {
            ...prev,
            groups: prev.groups.map((g) =>
              g.id === groupId
                ? {
                    ...g,
                    collapsed: false,
                    cells: g.cells.map((c) =>
                      c.id === emptySlot.id
                        ? { ...c, ...appData, iconScale: appData.iconScale ?? 0.96 }
                        : c
                    ),
                  }
                : g
            ),
          };
        }

        const occupied = new Set(target.cells.map((c) => `${c.q},${c.r}`));
        const nextSlot = CANDIDATE_AXIAL_SLOTS.find(
          ([q, r]) => !occupied.has(`${q},${r}`)
        );
        if (!nextSlot) return prev;

        const newCell: HexCell = {
          id: `cell-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          q: nextSlot[0],
          r: nextSlot[1],
          iconScale: appData.iconScale ?? 0.96,
          ...appData,
        };
        setSelectedGroupId(groupId);
        setSelectedCellId(newCell.id);
        return {
          ...prev,
          groups: prev.groups.map((g) =>
            g.id === groupId
              ? { ...g, collapsed: false, cells: [...g.cells, newCell] }
              : g
          ),
        };
      });
    },
    []
  );

  const handleDropShortcutIdToHub = useCallback(
    (groupId: string, shortcutId: string) => {
      const sc = desktopShortcuts.find((item) => item.id === shortcutId);
      if (!sc) return;

      addAppIntoGroup(groupId, {
        label: sc.label,
        iconType: sc.iconType,
        builtinIcon: sc.builtinIcon,
        customImageUrl: sc.customImageUrl,
        emoji: sc.emoji,
        actionUrl: sc.actionUrl,
        windowAppId: sc.windowAppId,
      });

      setDesktopShortcuts((prev) => prev.filter((item) => item.id !== shortcutId));
      setDraggingShortcutId(null);
      showToast(`已将「${sc.label}」自动收纳到蜂窝`);
    },
    [desktopShortcuts, addAppIntoGroup, showToast]
  );

  const handleDropFilesToHub = useCallback(
    (groupId: string, files: FileList) => {
      Array.from(files).forEach((file) => {
        const cleanName = file.name.replace(/\.[^.]+$/, '') || file.name;
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              addAppIntoGroup(groupId, {
                label: cleanName,
                iconType: 'upload',
                customImageUrl: reader.result,
                actionUrl: file.name,
              });
              showToast(`已将「${cleanName}」自动添加到蜂窝`);
            }
          };
          reader.readAsDataURL(file);
        } else {
          addAppIntoGroup(groupId, {
            label: cleanName,
            iconType: 'builtin',
            builtinIcon: file.name.toLowerCase().endsWith('.exe')
              ? 'app-window'
              : 'folder',
            actionUrl: file.name,
          });
          showToast(`已将「${cleanName}」自动添加到蜂窝`);
        }
      });
    },
    [addAppIntoGroup, showToast]
  );

  /** Release a honeycomb cell back onto the desktop as a free-floating icon and remove the cell */
  const handleReleaseCell = useCallback(
    (groupId: string, cell: HexCell) => {
      if (cell.iconType !== 'empty') {
        const nextIndex = desktopShortcuts.length;
        const col = Math.floor(nextIndex / 5);
        const row = nextIndex % 5;
        const released: DesktopShortcut = {
          id: `desk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label: cell.label,
          iconType: cell.iconType,
          builtinIcon: cell.builtinIcon,
          customImageUrl: cell.customImageUrl,
          emoji: cell.emoji,
          actionUrl: cell.actionUrl,
          windowAppId: cell.windowAppId,
          x: 42 + col * 92,
          y: 96 + row * 98,
        };
        setDesktopShortcuts((prev) => [...prev, released]);
        showToast(`已释放「${cell.label}」回桌面（可随时拖回中心再次收纳）`);
      }

      setConfig((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id === groupId
            ? { ...g, cells: g.cells.filter((c) => c.id !== cell.id) }
            : g
        ),
      }));
      setSelectedCellId((prev) => (prev === cell.id ? null : prev));
      setContextMenu(null);
    },
    [desktopShortcuts.length, showToast]
  );

  const handleAddCellSlot = useCallback((groupId: string) => {
    setConfig((prev) => {
      const target = prev.groups.find((g) => g.id === groupId);
      if (!target) return prev;
      const occupied = new Set(target.cells.map((c) => `${c.q},${c.r}`));
      const nextSlot = CANDIDATE_AXIAL_SLOTS.find(
        ([q, r]) => !occupied.has(`${q},${r}`)
      );
      if (!nextSlot) return prev;

      const newCell: HexCell = {
        id: `cell-${Date.now()}`,
        q: nextSlot[0],
        r: nextSlot[1],
        label: '空位',
        iconType: 'empty',
        iconScale: 0.95,
      };
      setSelectedCellId(newCell.id);
      return {
        ...prev,
        groups: prev.groups.map((g) =>
          g.id === groupId
            ? { ...g, collapsed: false, cells: [...g.cells, newCell] }
            : g
        ),
      };
    });
  }, []);

  const handleDeleteCellSlot = useCallback((groupId: string, cellId: string) => {
    setConfig((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId
          ? { ...g, cells: g.cells.filter((c) => c.id !== cellId) }
          : g
      ),
    }));
  }, []);

  const handleUpdateHexStyle = useCallback((patch: Partial<HoneycombStyleConfig>) => {
    setConfig((prev) => ({
      ...prev,
      hexStyle: { ...prev.hexStyle, ...patch },
    }));
  }, []);

  const handleApplyPreset = useCallback((preset: ThemePreset) => {
    setConfig((prev) => ({
      ...prev,
      wallpaperId: preset.config.wallpaperId,
      groups: prev.groups.map((g, idx) =>
        idx === 0 ? { ...g, accentColor: preset.config.groupAccent } : g
      ),
      hexStyle: { ...prev.hexStyle, ...preset.config.hexStyle },
      taskbar: { ...prev.taskbar, ...preset.config.taskbar },
    }));
  }, []);

  const handleSetWallpaper = useCallback(
    (wallpaperId: DesktopConfig['wallpaperId'], customWallpaperUrl?: string) => {
      setConfig((prev) => ({
        ...prev,
        wallpaperId,
        customWallpaperUrl:
          wallpaperId === 'custom'
            ? customWallpaperUrl ?? prev.customWallpaperUrl
            : prev.customWallpaperUrl,
      }));
    },
    []
  );

  const handlePreviewCollapseAnimation = useCallback((groupId: string) => {
    setConfig((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId ? { ...g, collapsed: true } : g
      ),
    }));
    window.setTimeout(() => {
      setConfig((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id === groupId ? { ...g, collapsed: false } : g
        ),
      }));
    }, 360);
  }, []);

  const handleToggleAppWindow = useCallback(
    (appId: string, title: string) => {
      setOpenWindows((prev) => {
        const existing = prev.find((w) => w.appId === appId);
        if (existing) {
          if (existing.minimized) {
            setActiveWindowId(existing.id);
            return prev.map((w) =>
              w.id === existing.id ? { ...w, minimized: false } : w
            );
          }
          if (activeWindowId === existing.id) {
            return prev.map((w) =>
              w.id === existing.id ? { ...w, minimized: true } : w
            );
          }
          setActiveWindowId(existing.id);
          return prev;
        }

        const id = `win-${appId}-${Date.now()}`;
        const offset = (prev.length % 4) * 32;
        setActiveWindowId(id);
        return [
          ...prev,
          {
            id,
            appId,
            title,
            x: Math.max(120, Math.round(window.innerWidth * 0.28) + offset),
            y: Math.max(110, Math.round(window.innerHeight * 0.22) + offset),
            width: 480,
            height: 300,
            minimized: false,
          },
        ];
      });
    },
    [activeWindowId]
  );

  const handleLaunchCell = useCallback(
    (cell: HexCell) => {
      if (cell.iconType === 'empty') return;
      handleToggleAppWindow(cell.windowAppId || cell.builtinIcon || 'explorer', cell.label);
    },
    [handleToggleAppWindow]
  );

  const handleResetDefault = useCallback(() => {
    setConfig(DEFAULT_DESKTOP_CONFIG);
    setDesktopShortcuts(INITIAL_DESKTOP_SHORTCUTS);
    setSelectedGroupId(DEFAULT_DESKTOP_CONFIG.groups[0].id);
    setSelectedCellId(DEFAULT_DESKTOP_CONFIG.groups[0].cells[0].id);
    window.localStorage.removeItem(STORAGE_KEY);
  }, []);

  const isLightWallpaper = config.wallpaperId === 'misty-horizon';

  return (
    <main className="relative w-screen h-screen overflow-hidden select-none">
      {/* Desktop Wallpaper Layer */}
      <WallpaperBackdrop
        wallpaperId={config.wallpaperId}
        customWallpaperUrl={config.customWallpaperUrl}
      />

      {/* Minimal Floating Top-Left Utility Bar */}
      <div className="fixed top-4 left-4 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setStudioOpen((prev) => !prev)}
          className="h-9 px-3.5 rounded-xl bg-slate-950/68 hover:bg-slate-950/85 border border-white/14 backdrop-blur-xl text-xs font-medium text-white flex items-center gap-2 shadow-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          {studioOpen ? (
            <>
              <Eye className="w-3.5 h-3.5 text-rose-400" />
              <span>纯净预览</span>
            </>
          ) : (
            <>
              <SlidersHorizontal className="w-3.5 h-3.5 text-rose-400" />
              <span>打开美化工作台</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setDownloadModalOpen(true)}
          className="h-9 px-3.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-xs font-semibold text-white flex items-center gap-1.5 shadow-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>下载 Windows 应用</span>
        </button>

        {!studioOpen && (
          <button
            type="button"
            onClick={handleAddGroup}
            className="h-9 px-3 rounded-xl bg-slate-950/62 hover:bg-slate-950/82 border border-white/12 backdrop-blur-xl text-xs font-medium text-slate-200 flex items-center gap-1.5 shadow-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>新建蜂窝</span>
          </button>
        )}

        {studioOpen && (
          <div className="hidden lg:flex items-center gap-2 h-9 px-3 rounded-xl bg-slate-950/48 border border-white/10 backdrop-blur-md text-[11px] text-slate-200/90 whitespace-nowrap">
            <span>拖任意蜂窝自由拼接</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span>拖图标到中心自动收纳</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span>右键蜂窝可释放</span>
          </div>
        )}
      </div>

      {/* Subtle Action Feedback Toast */}
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-950/88 border border-white/15 backdrop-blur-xl text-xs text-white shadow-2xl pointer-events-none">
          {toastMsg}
        </div>
      )}

      {/* Free-Floating Desktop Shortcuts (Drag onto any Honeycomb Center Hub to auto-add!) */}
      {desktopShortcuts.map((sc) => (
        <div
          key={sc.id}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData('application/x-hexdesk-shortcut', sc.id);
            e.dataTransfer.effectAllowed = 'move';
            setDraggingShortcutId(sc.id);
          }}
          onDragEnd={() => setDraggingShortcutId(null)}
          onDoubleClick={() =>
            handleToggleAppWindow(sc.windowAppId || sc.builtinIcon || 'explorer', sc.label)
          }
          title="拖动此图标到蜂窝中心可自动收纳进蜂窝"
          className="fixed z-15 w-20 py-2 px-1.5 rounded-xl flex flex-col items-center gap-1.5 cursor-grab active:cursor-grabbing hover:bg-white/12 transition-colors"
          style={{ left: sc.x, top: sc.y }}
        >
          {sc.iconType === 'upload' && sc.customImageUrl ? (
            <img
              src={sc.customImageUrl}
              alt={sc.label}
              referrerPolicy="no-referrer"
              className="w-11 h-11 object-contain rounded-lg pointer-events-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
            />
          ) : sc.iconType === 'emoji' && sc.emoji ? (
            <span className="text-3xl leading-none pointer-events-none">{sc.emoji}</span>
          ) : (
            <div className="pointer-events-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]">
              <BuiltinDesktopIcon id={sc.builtinIcon || 'app-window'} size={44} />
            </div>
          )}
          <span
            className={`text-[11px] font-medium text-center leading-tight line-clamp-2 max-w-full ${
              isLightWallpaper
                ? 'text-slate-900'
                : 'text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]'
            }`}
          >
            {sc.label}
          </span>
        </div>
      ))}

      {/* Simulated Desktop Preview Windows */}
      {openWindows.map((win) => (
        <DemoWindow
          key={win.id}
          win={win}
          isActive={activeWindowId === win.id}
          onFocus={(id) => setActiveWindowId(id)}
          onClose={(id) => {
            setOpenWindows((prev) => prev.filter((w) => w.id !== id));
            if (id === 'win-chrome-demo') {
              setConfig((prev) => ({
                ...prev,
                taskbar: { ...prev.taskbar, showWindowBehindDemo: false },
              }));
            }
          }}
          onMinimize={(id) => {
            setOpenWindows((prev) =>
              prev.map((w) => (w.id === id ? { ...w, minimized: true } : w))
            );
            if (id === 'win-chrome-demo') {
              setConfig((prev) => ({
                ...prev,
                taskbar: { ...prev.taskbar, showWindowBehindDemo: false },
              }));
            }
          }}
          onMove={(id, x, y) =>
            setOpenWindows((prev) =>
              prev.map((w) => (w.id === id ? { ...w, x, y } : w))
            )
          }
        />
      ))}

      {/* Interactive Honeycomb Groups Layer */}
      {config.groups.map((group) => (
        <HoneycombCluster
          key={group.id}
          group={group}
          styleConfig={config.hexStyle}
          isSelectedGroup={group.id === selectedGroupId}
          selectedCellId={selectedCellId}
          editMode={editMode}
          isDropTargetActive={draggingShortcutId !== null}
          onToggleCollapse={handleToggleCollapse}
          onMoveGroup={handleMoveGroup}
          onMoveCell={handleMoveCell}
          onSelectGroup={(gId) => {
            setSelectedGroupId(gId);
            const grp = config.groups.find((g) => g.id === gId);
            if (grp && !grp.cells.some((c) => c.id === selectedCellId)) {
              setSelectedCellId(grp.cells[0]?.id || null);
            }
          }}
          onSelectCell={(gId, cId) => {
            setSelectedGroupId(gId);
            setSelectedCellId(cId);
            if (!studioOpen) setStudioOpen(true);
          }}
          onLaunchCell={handleLaunchCell}
          onCellContextMenu={(e, gId, cell) => {
            setContextMenu({
              x: Math.min(window.innerWidth - 190, e.clientX),
              y: Math.min(window.innerHeight - 180, e.clientY),
              groupId: gId,
              cell,
            });
          }}
          onDropFilesToHub={handleDropFilesToHub}
          onDropShortcutIdToHub={handleDropShortcutIdToHub}
        />
      ))}

      {/* Right-Click Context Menu for Every Honeycomb Cell */}
      {contextMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed z-50 w-44 rounded-xl border border-white/15 bg-slate-950/92 backdrop-blur-2xl shadow-2xl py-1.5 text-xs text-slate-100"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <div className="px-3 py-1 text-[11px] text-slate-400 truncate border-b border-white/8 mb-1">
            {contextMenu.cell.label}
          </div>
          {contextMenu.cell.iconType !== 'empty' && (
            <button
              type="button"
              onClick={() => handleReleaseCell(contextMenu.groupId, contextMenu.cell)}
              className="w-full px-3 py-2 text-left hover:bg-rose-500/20 text-rose-200 flex items-center gap-2 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>释放到桌面</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSelectedGroupId(contextMenu.groupId);
              setSelectedCellId(contextMenu.cell.id);
              setStudioOpen(true);
              setContextMenu(null);
            }}
            className="w-full px-3 py-2 text-left hover:bg-white/10 text-slate-200 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>自定义图标与路径</span>
          </button>
          {contextMenu.cell.iconType !== 'empty' && (
            <button
              type="button"
              onClick={() => {
                handleUpdateCell(contextMenu.groupId, contextMenu.cell.id, {
                  iconType: 'empty',
                  label: '空位',
                });
                setContextMenu(null);
              }}
              className="w-full px-3 py-2 text-left hover:bg-white/10 text-slate-300 flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>清空为空位</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              handleDeleteCellSlot(contextMenu.groupId, contextMenu.cell.id);
              setContextMenu(null);
            }}
            className="w-full px-3 py-2 text-left hover:bg-rose-500/20 text-slate-400 hover:text-rose-200 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>删除此蜂窝格</span>
          </button>
        </div>
      )}

      {/* Collapsible Right Customization Studio */}
      {studioOpen && (
        <StudioSidebar
          config={config}
          selectedGroupId={selectedGroupId}
          selectedCellId={selectedCellId}
          editMode={editMode}
          onToggleEditMode={() => setEditMode((prev) => !prev)}
          onClose={() => setStudioOpen(false)}
          onSelectGroup={(gId) => {
            setSelectedGroupId(gId);
            const grp = config.groups.find((g) => g.id === gId);
            setSelectedCellId(grp?.cells[0]?.id || null);
          }}
          onSelectCell={(gId, cId) => {
            setSelectedGroupId(gId);
            setSelectedCellId(cId);
          }}
          onUpdateGroup={handleUpdateGroup}
          onAddGroup={handleAddGroup}
          onDeleteGroup={handleDeleteGroup}
          onUpdateCell={handleUpdateCell}
          onAddCellSlot={handleAddCellSlot}
          onDeleteCellSlot={handleDeleteCellSlot}
          onUpdateHexStyle={handleUpdateHexStyle}
          onUpdateTaskbar={handleUpdateTaskbar}
          onApplyPreset={handleApplyPreset}
          onSetWallpaper={handleSetWallpaper}
          onImportConfig={(next) => {
            setConfig(next);
            if (next.groups[0]) {
              setSelectedGroupId(next.groups[0].id);
              setSelectedCellId(next.groups[0].cells[0]?.id || null);
            }
          }}
          onResetDefault={handleResetDefault}
          onPreviewCollapseAnimation={handlePreviewCollapseAnimation}
          onOpenDownloadModal={() => setDownloadModalOpen(true)}
        />
      )}

      {/* Windows Standalone App Download Modal */}
      <DownloadAppModal
        open={downloadModalOpen}
        onClose={() => setDownloadModalOpen(false)}
        config={config}
        selectedGroup={
          config.groups.find((g) => g.id === selectedGroupId) || config.groups[0]
        }
      />

      {/* Windows 11 Transparent Taskbar */}
      <TransparentTaskbar
        config={config.taskbar}
        openWindows={openWindows}
        activeWindowId={activeWindowId}
        onToggleAppWindow={handleToggleAppWindow}
        onOpenStudio={() => setStudioOpen(true)}
        onToggleAllGroups={handleToggleAllGroups}
        isLightBackdrop={isLightWallpaper}
      />

      {/* Hidden accessibility hint */}
      {!studioOpen && (
        <button
          type="button"
          onClick={() => setStudioOpen(true)}
          aria-label="退出纯净预览"
          className="sr-only"
        >
          <EyeOff className="w-4 h-4" />
        </button>
      )}
    </main>
  );
}
