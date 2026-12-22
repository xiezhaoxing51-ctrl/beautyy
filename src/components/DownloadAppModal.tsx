import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Loader2,
  Monitor,
  Terminal,
  X,
} from 'lucide-react';
import { DesktopConfig, HoneycombGroup } from '../types/desktop';
import {
  generateRainmeterIni,
  generateTranslucentTbJson,
  generateWindowsBat,
  generateWindowsPs1,
  triggerTextDownload,
} from '../utils/exporters';
import { rasterizeGroupIcons } from '../utils/iconRasterizer';

interface DownloadAppModalProps {
  open: boolean;
  onClose: () => void;
  config: DesktopConfig;
  selectedGroup: HoneycombGroup;
}

export function DownloadAppModal({
  open,
  onClose,
  config,
  selectedGroup,
}: DownloadAppModalProps) {
  const [downloaded, setDownloaded] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [copiedPs1, setCopiedPs1] = useState(false);

  if (!open) return null;

  const markDone = (key: string) => {
    setDownloaded(key);
    window.setTimeout(() => setDownloaded(null), 2400);
  };

  const handleDownloadBat = async () => {
    setBusyKey('bat');
    try {
      const iconMap = await rasterizeGroupIcons(selectedGroup.cells);
      const bat = generateWindowsBat(selectedGroup, config, iconMap);
      triggerTextDownload('HexDesk_Windows桌面美化.bat', bat, 'application/octet-stream');
      markDone('bat');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownloadPs1 = async () => {
    setBusyKey('ps1');
    try {
      const iconMap = await rasterizeGroupIcons(selectedGroup.cells);
      const ps1 = generateWindowsPs1(selectedGroup, config, iconMap);
      triggerTextDownload('HexDesk_App.ps1', ps1, 'text/plain;charset=utf-8', true);
      markDone('ps1');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCopyPs1 = async () => {
    setBusyKey('copy');
    try {
      const iconMap = await rasterizeGroupIcons(selectedGroup.cells);
      await navigator.clipboard.writeText(generateWindowsPs1(selectedGroup, config, iconMap));
      setCopiedPs1(true);
      window.setTimeout(() => setCopiedPs1(false), 1800);
    } catch {
      // Ignore clipboard errors
    } finally {
      setBusyKey(null);
    }
  };

  const taskbarLabel =
    config.taskbar.mode === 'clear'
      ? '完全透明'
      : config.taskbar.mode === 'acrylic'
      ? '亚克力磨砂'
      : config.taskbar.mode === 'blur'
      ? '高斯模糊'
      : config.taskbar.mode === 'floating'
      ? '悬浮透明'
      : '原生半透';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/72 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-white/14 bg-slate-900/95 shadow-2xl overflow-hidden text-slate-100"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Monitor className="w-5 h-5 text-rose-400" />
            <div>
              <h2 className="text-base font-semibold text-white">
                下载 Windows 桌面端程序（已内置控制中心）
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                完整打包全彩蜂窝图标、发光六边形边框、本地控制窗口与 Win11 任务栏透明引擎
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭窗口"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Primary Option: Standalone Native Windows One-Click App */}
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/8 p-4 space-y-3">
            <div>
              <div className="text-sm font-semibold text-white">
                免安装独立版（Windows 10 / 11 · 当前分组「{selectedGroup.title}」· 任务栏「{taskbarLabel}」）
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                双击后会同时弹出<strong className="text-white">发光全彩蜂窝组件</strong>与<strong className="text-white">「HexDesk 控制中心」调节窗口</strong>（并在右下角托盘驻留图标），可直接在线调整边框颜色、尺寸、透明度、动画、更换本机 PNG/ICO/EXE 图标以及切换任务栏透明效果。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={handleDownloadBat}
                className="px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-2 transition-colors shadow-lg cursor-pointer"
              >
                {busyKey === 'bat' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>正在打包全彩图标...</span>
                  </>
                ) : downloaded === 'bat' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>已下载 HexDesk_Windows桌面美化.bat</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>一键下载新版 Windows 程序 (.bat)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={handleDownloadPs1}
                className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/16 disabled:opacity-60 text-slate-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>{downloaded === 'ps1' ? '已下载 .ps1' : '下载源码 (.ps1)'}</span>
              </button>

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={handleCopyPs1}
                className="px-3 py-2.5 rounded-xl bg-white/6 hover:bg-white/12 disabled:opacity-60 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedPs1 ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>复制脚本</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 3-Step Usage Guide */}
          <div className="space-y-2 text-xs text-slate-300">
            <div className="font-medium text-white">使用说明</div>
            <ol className="space-y-1.5 text-slate-400 list-decimal list-inside leading-relaxed">
              <li>
                下载新版 <span className="font-mono-nums text-slate-200">HexDesk_Windows桌面美化.bat</span> 双击运行（会自动关闭旧进程），同时打开全彩发光蜂窝与「HexDesk 控制中心」窗口。
              </li>
              <li>
                <span className="text-slate-200">自由拖动拼接 / 拖入收纳 / 右键释放：</span>按住任意单个蜂窝拖动即可实时磁吸拼接或互换位置；把桌面快捷方式或文件夹拖到中心蜂窝自动收纳；右键任意蜂窝可「释放」回桌面。
              </li>
              <li>
                <span className="text-slate-200">兼容自动隐藏任务栏：</span>新版已自动检测并避开系统自动隐藏任务栏；如果任务栏之前被旧版卡住常驻，点控制中心蓝色按钮「一键修复系统自动隐藏任务栏」即可立即恢复。
              </li>
            </ol>
          </div>

          {/* Secondary Option: Rainmeter + TranslucentTB */}
          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Code2 className="w-4 h-4 shrink-0" />
              <span>也可以导出为 Rainmeter + TranslucentTB 配置</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const ini = generateRainmeterIni(selectedGroup, config);
                  triggerTextDownload(`HexDesk_${selectedGroup.title}.ini`, ini);
                  markDone('ini');
                }}
                className="px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/14 text-xs text-slate-200 transition-colors cursor-pointer"
              >
                {downloaded === 'ini' ? '已下载 .ini' : 'Rainmeter (.ini)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const json = generateTranslucentTbJson(config);
                  triggerTextDownload(
                    'TranslucentTB_settings.json',
                    json,
                    'application/json;charset=utf-8'
                  );
                  markDone('tb');
                }}
                className="px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/14 text-xs text-slate-200 transition-colors cursor-pointer"
              >
                {downloaded === 'tb' ? '已下载 .json' : 'TranslucentTB (.json)'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
