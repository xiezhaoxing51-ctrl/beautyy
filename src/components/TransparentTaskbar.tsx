import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronUp,
  Search,
  Volume2,
  Wifi,
  Power,
  SlidersHorizontal,
} from 'lucide-react';
import { BuiltinIconId, OpenWindowState, TaskbarConfig } from '../types/desktop';
import {
  BuiltinDesktopIcon,
  TaskViewIcon,
  WindowsStartIcon,
} from './DesktopIcons';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(15, 23, 42, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface PinnedApp {
  id: string;
  name: string;
  icon: BuiltinIconId;
}

const PINNED_APPS: PinnedApp[] = [
  { id: 'edge', name: 'Microsoft Edge', icon: 'edge' },
  { id: 'explorer', name: '文件资源管理器', icon: 'explorer' },
  { id: 'intellij', name: 'IntelliJ IDEA', icon: 'intellij' },
  { id: 'bilibili', name: '哔哩哔哩', icon: 'bilibili' },
  { id: 'chrome', name: 'Google Chrome', icon: 'chrome' },
  { id: 'wechat', name: '微信', icon: 'wechat' },
];

interface TransparentTaskbarProps {
  config: TaskbarConfig;
  openWindows: OpenWindowState[];
  activeWindowId: string | null;
  onToggleAppWindow: (appId: string, title: string) => void;
  onOpenStudio: () => void;
  onToggleAllGroups: () => void;
  isLightBackdrop: boolean;
}

export function TransparentTaskbar({
  config,
  openWindows,
  activeWindowId,
  onToggleAppWindow,
  onOpenStudio,
  onToggleAllGroups,
  isLightBackdrop,
}: TransparentTaskbarProps) {
  const [now, setNow] = useState(() => new Date());
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoverReveal, setHoverReveal] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(timer);
  }, []);

  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const dateStr = `${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()}`;

  // Compute authentic taskbar surface styling based on selected mode
  const getTaskbarSurfaceStyle = (): React.CSSProperties => {
    const alpha = config.opacity / 100;
    switch (config.mode) {
      case 'clear':
        return {
          backgroundColor: 'transparent',
          backdropFilter: config.blur > 0 ? `blur(${config.blur}px)` : 'none',
          WebkitBackdropFilter: config.blur > 0 ? `blur(${config.blur}px)` : 'none',
          borderTop: config.showTopBorder ? '1px solid rgba(255,255,255,0.16)' : 'none',
        };
      case 'blur':
        return {
          backgroundColor: hexToRgba(config.tintColor, Math.min(0.18, alpha)),
          backdropFilter: `blur(${Math.max(12, config.blur)}px)`,
          WebkitBackdropFilter: `blur(${Math.max(12, config.blur)}px)`,
          borderTop: config.showTopBorder ? '1px solid rgba(255,255,255,0.18)' : 'none',
        };
      case 'acrylic':
        return {
          backgroundColor: hexToRgba(config.tintColor, Math.max(0.18, alpha)),
          backdropFilter: `blur(${Math.max(18, config.blur)}px) saturate(165%)`,
          WebkitBackdropFilter: `blur(${Math.max(18, config.blur)}px) saturate(165%)`,
          borderTop: config.showTopBorder ? '1px solid rgba(255,255,255,0.22)' : 'none',
        };
      case 'floating':
        return {
          backgroundColor: hexToRgba(config.tintColor, Math.max(0.26, alpha)),
          backdropFilter: `blur(${Math.max(18, config.blur)}px) saturate(150%)`,
          WebkitBackdropFilter: `blur(${Math.max(18, config.blur)}px) saturate(150%)`,
          border: config.showTopBorder ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.35)',
        };
      case 'normal':
      default:
        return {
          backgroundColor: hexToRgba(config.tintColor, Math.max(0.74, alpha)),
          backdropFilter: `blur(${Math.max(14, config.blur)}px)`,
          WebkitBackdropFilter: `blur(${Math.max(14, config.blur)}px)`,
          borderTop: '1px solid rgba(255,255,255,0.14)',
        };
    }
  };

  const isFloating = config.mode === 'floating';
  const hiddenByAutoHide = config.autoHide && !hoverReveal && !startMenuOpen;
  const trayTextClass =
    isLightBackdrop && (config.mode === 'clear' || config.opacity < 30)
      ? 'text-slate-900'
      : 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]';

  const filteredApps = searchQuery.trim()
    ? PINNED_APPS.filter((a) =>
        a.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : PINNED_APPS;

  return (
    <>
      {/* Bottom hover trigger zone when autoHide is active */}
      {config.autoHide && (
        <div
          className="fixed bottom-0 left-0 right-0 h-3 z-40"
          onMouseEnter={() => setHoverReveal(true)}
        />
      )}

      {/* Windows 11 Quick Start Menu Popup */}
      <AnimatePresence>
        {startMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed z-50 w-[340px] rounded-2xl border border-white/15 bg-slate-900/82 backdrop-blur-2xl shadow-2xl p-4 text-white ${
              config.alignment === 'left' ? 'left-3' : 'left-1/2 -translate-x-1/2'
            }`}
            style={{ bottom: config.height + (isFloating ? 20 : 12) }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-200">已固定应用</span>
              <button
                type="button"
                onClick={() => {
                  setStartMenuOpen(false);
                  onToggleAllGroups();
                }}
                className="text-[11px] text-sky-300 hover:text-sky-200 transition-colors cursor-pointer"
              >
                一键收纳/展开蜂窝
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {filteredApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    onToggleAppWindow(app.id, app.name);
                    setStartMenuOpen(false);
                  }}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <BuiltinDesktopIcon id={app.icon} size={30} />
                  <span className="text-[11px] text-slate-200 truncate max-w-full">
                    {app.name}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setStartMenuOpen(false);
                  onOpenStudio();
                }}
                className="flex items-center gap-2 text-xs text-slate-200 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>打开美化设置</span>
              </button>
              <button
                type="button"
                onClick={() => setStartMenuOpen(false)}
                title="关闭菜单"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Taskbar Container */}
      <footer
        onMouseEnter={() => setHoverReveal(true)}
        onMouseLeave={() => setHoverReveal(false)}
        className={`fixed z-40 transition-all duration-200 ${
          isFloating
            ? 'bottom-2.5 left-1/2 -translate-x-1/2 rounded-2xl px-4 max-w-[94vw]'
            : 'bottom-0 left-0 right-0 px-3'
        } ${hiddenByAutoHide ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}
        style={{
          height: config.height,
          ...getTaskbarSurfaceStyle(),
        }}
      >
        <div className="relative w-full h-full flex items-center justify-between">
          {/* Left spacer when centered */}
          {config.alignment === 'center' && !isFloating && (
            <div className="hidden md:flex items-center w-36" />
          )}

          {/* Primary Taskbar Icons Row (faithful to Reference Image 2) */}
          <div
            className={`flex items-center gap-1.5 ${
              config.alignment === 'center' && !isFloating
                ? 'mx-auto'
                : 'mr-auto'
            }`}
          >
            {/* Windows 11 Start Button */}
            <button
              type="button"
              onClick={() => setStartMenuOpen((prev) => !prev)}
              title="开始"
              className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                startMenuOpen ? 'bg-white/20' : 'hover:bg-white/15'
              }`}
            >
              <WindowsStartIcon size={22} />
            </button>

            {/* Windows 11 Search Box (matches "搜索" pill in Reference Image 2) */}
            {config.showSearchBox && (
              <div className="hidden sm:flex items-center gap-2 h-8 w-44 md:w-52 px-3 rounded-full bg-white/78 border border-slate-300/60 shadow-sm backdrop-blur-md">
                <Search className="w-4 h-4 text-slate-600 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!startMenuOpen && e.target.value.trim()) {
                      setStartMenuOpen(true);
                    }
                  }}
                  onFocus={() => setStartMenuOpen(true)}
                  placeholder="搜索"
                  aria-label="搜索应用"
                  className="w-full bg-transparent text-[13px] text-slate-700 placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            )}

            {/* Task View Button */}
            <button
              type="button"
              onClick={onToggleAllGroups}
              title="切换全部蜂窝展开/收纳"
              className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              <TaskViewIcon size={22} />
            </button>

            {/* Pinned App Icons (Edge, Explorer, IntelliJ, Bilibili, Chrome, WeChat) */}
            {PINNED_APPS.map((app) => {
              const win = openWindows.find((w) => w.appId === app.id);
              const isOpen = Boolean(win);
              const isActive = Boolean(win && !win.minimized && activeWindowId === win.id);

              return (
                <button
                  key={app.id}
                  type="button"
                  title={app.name}
                  onClick={() => onToggleAppWindow(app.id, app.name)}
                  className={`relative w-10 h-10 rounded-lg flex items-center justify-center transition-all cursor-pointer group ${
                    isActive
                      ? 'bg-white/25 shadow-sm ring-1 ring-white/25'
                      : 'hover:bg-white/15'
                  }`}
                >
                  <div className="transition-transform duration-150 group-hover:-translate-y-0.5 group-active:scale-90">
                    <BuiltinDesktopIcon id={app.icon} size={25} />
                  </div>
                  {/* Active / Open indicator pill underneath (matches cyan bar under Chrome in Image 2) */}
                  {isOpen && (
                    <span
                      className={`absolute bottom-0.5 rounded-full transition-all duration-200 ${
                        isActive
                          ? 'w-4 h-[3px] bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.85)]'
                          : 'w-1.5 h-[3px] bg-slate-300/90'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right System Tray (Hidden on compact floating mode if space tight) */}
          {!isFloating && (
            <div className={`hidden sm:flex items-center gap-2.5 text-xs pr-1 ${trayTextClass}`}>
              <button
                type="button"
                onClick={onOpenStudio}
                title="打开 HexDesk 设置面板"
                className="p-1.5 rounded-md hover:bg-white/15 transition-colors cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <span className="text-[12px] font-medium px-1">中</span>
              <div className="flex items-center gap-1.5 px-1.5 py-1 rounded-md hover:bg-white/15 transition-colors">
                <Wifi className="w-3.5 h-3.5" />
                <Volume2 className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col items-end leading-tight font-mono-nums text-[11px] pl-1">
                <span className="font-medium">{hours}:{minutes}</span>
                <span className="opacity-85 text-[10px]">{dateStr}</span>
              </div>
            </div>
          )}
        </div>
      </footer>
    </>
  );
}
