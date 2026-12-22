import React, { useRef } from 'react';
import { Minus, Square, X, Globe, FolderOpen, Terminal as TerminalIcon, Music2 } from 'lucide-react';
import { OpenWindowState } from '../types/desktop';

interface DemoWindowProps {
  win: OpenWindowState;
  isActive: boolean;
  onFocus: (id: string) => void;
  onClose: (id: string) => void;
  onMinimize: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
}

export function DemoWindow({
  win,
  isActive,
  onFocus,
  onClose,
  onMinimize,
  onMove,
}: DemoWindowProps) {
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);

  if (win.minimized) return null;

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    onFocus(win.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      ox: win.x,
      oy: win.y,
    };
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    onMove(win.id, d.ox + (e.clientX - d.startX), Math.max(44, d.oy + (e.clientY - d.startY)));
  };

  const handleHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
  };

  const isLightBrowser = win.appId === 'chrome' || win.appId === 'edge';

  return (
    <div
      onMouseDown={() => onFocus(win.id)}
      className={`fixed rounded-xl overflow-hidden shadow-2xl border flex flex-col transition-shadow ${
        isLightBrowser
          ? 'bg-white/96 text-slate-800 border-slate-300/80'
          : 'bg-slate-900/94 text-slate-100 border-white/15 backdrop-blur-xl'
      } ${isActive ? 'ring-1 ring-sky-400/40' : ''}`}
      style={{
        left: win.x,
        top: win.y,
        width: win.width,
        height: win.height,
        zIndex: isActive ? 32 : 22,
      }}
    >
      {/* Draggable Window Titlebar */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={handleHeaderPointerUp}
        className={`h-9 px-3 flex items-center justify-between cursor-grab active:cursor-grabbing border-b shrink-0 ${
          isLightBrowser
            ? 'bg-slate-100/95 border-slate-200 text-slate-700'
            : 'bg-slate-950/75 border-white/10 text-slate-200'
        }`}
      >
        <div className="flex items-center gap-2 text-xs font-medium truncate">
          {win.appId === 'explorer' ? (
            <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          ) : win.appId === 'terminal' ? (
            <TerminalIcon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          ) : win.appId === 'music' ? (
            <Music2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          ) : (
            <Globe className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          )}
          <span className="truncate">{win.title}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onMinimize(win.id)}
            aria-label="最小化"
            className={`w-6 h-6 rounded flex items-center justify-center transition-colors cursor-pointer ${
              isLightBrowser ? 'hover:bg-slate-200' : 'hover:bg-white/10'
            }`}
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => onFocus(win.id)}
            aria-label="窗口"
            className={`w-6 h-6 rounded flex items-center justify-center transition-colors cursor-pointer ${
              isLightBrowser ? 'hover:bg-slate-200' : 'hover:bg-white/10'
            }`}
          >
            <Square className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            onClick={() => onClose(win.id)}
            aria-label="关闭窗口"
            className="w-6 h-6 rounded flex items-center justify-center hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Window Content Body */}
      {isLightBrowser ? (
        <div className="flex-1 flex flex-col bg-white overflow-hidden">
          <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex items-center gap-2 text-xs text-slate-500">
            <div className="flex-1 px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-600 font-mono-nums truncate">
              https://hexdesk.local/preview
            </div>
          </div>
          <div className="flex-1 p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                任务栏透明穿透效果演示窗口
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                将此窗口拖至屏幕底部边缘，即可实时观察下方任务栏的「完全透明 / 亚克力 / 高斯模糊」穿透效果（如参考图二所示，窗口底部的白色内容会直接从透明任务栏图标后方透出）。
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs text-slate-600">
              <div className="font-medium text-slate-800">窗口底部穿透区域</div>
              <p className="mt-1 text-[11px] text-slate-500">
                切换右侧「任务栏」面板中的透明模式，查看无背景全透明与磨砂玻璃的实时对比。
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 p-4 text-xs text-slate-300 flex flex-col justify-between">
          <div>
            <div className="font-medium text-white mb-2">{win.title} · 模拟桌面窗口</div>
            {win.appId === 'terminal' ? (
              <div className="font-mono-nums text-[11px] bg-slate-950/90 border border-white/10 rounded-lg p-3 space-y-1 text-emerald-300">
                <div>PS C:\Users\Desktop&gt; hexdesk --apply-theme</div>
                <div className="text-slate-400">Loading honeycomb layout: 10 slots mapped.</div>
                <div className="text-slate-400">Applying TranslucentTB clear taskbar mode...</div>
                <div className="text-sky-300">Done. Desktop beautification active.</div>
              </div>
            ) : (
              <p className="leading-relaxed text-slate-400">
                点击蜂窝中的任意快捷方式或任务栏图标均可打开对应模拟窗口，支持自由拖拽移动、最小化到任务栏与窗口层级切换。
              </p>
            )}
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-between pt-3 border-t border-white/10">
            <span>拖动顶部标题栏可调整窗口位置</span>
            <span>ESC 切换纯净预览</span>
          </div>
        </div>
      )}
    </div>
  );
}
