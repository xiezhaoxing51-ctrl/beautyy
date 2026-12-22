import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  Download,
  FolderPlus,
  Hexagon,
  ImagePlus,
  Layers,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CollapseAnimationType,
  DesktopConfig,
  HexCell,
  HoneycombGroup,
  HoneycombStyleConfig,
  HoverEffectType,
  HubIdleEffect,
  TaskbarConfig,
  TaskbarMode,
  ThemePreset,
} from '../types/desktop';
import { ACCENT_SWATCHES, THEME_PRESETS } from '../data/presets';
import { BuiltinDesktopIcon, ICON_CATALOG } from './DesktopIcons';
import { WALLPAPER_OPTIONS } from './WallpaperBackdrop';
import {
  generateRainmeterIni,
  generateTranslucentTbJson,
  getDefaultWindowsTarget,
  triggerTextDownload,
} from '../utils/exporters';

type StudioTab = 'honeycomb' | 'animation' | 'taskbar' | 'themes';

interface StudioSidebarProps {
  config: DesktopConfig;
  selectedGroupId: string;
  selectedCellId: string | null;
  editMode: boolean;
  onToggleEditMode: () => void;
  onClose: () => void;
  onSelectGroup: (groupId: string) => void;
  onSelectCell: (groupId: string, cellId: string | null) => void;
  onUpdateGroup: (groupId: string, patch: Partial<HoneycombGroup>) => void;
  onAddGroup: () => void;
  onDeleteGroup: (groupId: string) => void;
  onUpdateCell: (groupId: string, cellId: string, patch: Partial<HexCell>) => void;
  onAddCellSlot: (groupId: string) => void;
  onDeleteCellSlot: (groupId: string, cellId: string) => void;
  onUpdateHexStyle: (patch: Partial<HoneycombStyleConfig>) => void;
  onUpdateTaskbar: (patch: Partial<TaskbarConfig>) => void;
  onApplyPreset: (preset: ThemePreset) => void;
  onSetWallpaper: (id: DesktopConfig['wallpaperId'], customUrl?: string) => void;
  onImportConfig: (next: DesktopConfig) => void;
  onResetDefault: () => void;
  onPreviewCollapseAnimation: (groupId: string) => void;
  onOpenDownloadModal: () => void;
}

const ANIMATION_OPTIONS: { id: CollapseAnimationType; name: string; desc: string }[] = [
  { id: 'converge', name: '蜂巢聚合', desc: '沿径向收拢至中心分类' },
  { id: 'spiral', name: '螺旋绽放', desc: '伴随轻微旋转展开与收起' },
  { id: 'ripple', name: '波纹扩散', desc: '由内而外逐圈涟漪浮现' },
  { id: 'elastic', name: '弹性弹出', desc: '轻快物理回弹缩放动效' },
  { id: 'flip', name: '折纸翻转', desc: '3D 卡片翻转式折叠显现' },
];

const HOVER_OPTIONS: { id: HoverEffectType; name: string }[] = [
  { id: 'float-glow', name: '微浮发光' },
  { id: 'pulse-scale', name: '磁性缩放' },
  { id: 'border-bright', name: '高亮描边' },
  { id: 'tilt-3d', name: '3D 倾斜' },
];

const IDLE_OPTIONS: { id: HubIdleEffect; name: string }[] = [
  { id: 'breathe', name: '呼吸光晕' },
  { id: 'matrix', name: '点阵脉动' },
  { id: 'static', name: '静止极简' },
];

const TASKBAR_MODES: { id: TaskbarMode; name: string; desc: string }[] = [
  { id: 'clear', name: '完全透明', desc: '零背景栏，壁纸与窗口直接透出' },
  { id: 'acrylic', name: '亚克力磨砂', desc: '高饱和毛玻璃质感' },
  { id: 'blur', name: '高斯模糊', desc: '纯净背景虚化无重色调' },
  { id: 'floating', name: '悬浮胶囊', desc: '底部离边圆角悬浮任务栏' },
  { id: 'normal', name: '原生半透', desc: 'Windows 11 默认浅透风格' },
];

export function StudioSidebar({
  config,
  selectedGroupId,
  selectedCellId,
  editMode,
  onToggleEditMode,
  onClose,
  onSelectGroup,
  onSelectCell,
  onUpdateGroup,
  onAddGroup,
  onDeleteGroup,
  onUpdateCell,
  onAddCellSlot,
  onDeleteCellSlot,
  onUpdateHexStyle,
  onUpdateTaskbar,
  onApplyPreset,
  onSetWallpaper,
  onImportConfig,
  onResetDefault,
  onPreviewCollapseAnimation,
  onOpenDownloadModal,
}: StudioSidebarProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('honeycomb');
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const iconFileRef = useRef<HTMLInputElement>(null);
  const wallpaperFileRef = useRef<HTMLInputElement>(null);
  const importJsonRef = useRef<HTMLInputElement>(null);

  const selectedGroup =
    config.groups.find((g) => g.id === selectedGroupId) || config.groups[0];
  const selectedCell = selectedGroup?.cells.find((c) => c.id === selectedCellId) || null;

  const handleUploadCellIcon = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedGroup || !selectedCell) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateCell(selectedGroup.id, selectedCell.id, {
          iconType: 'upload',
          customImageUrl: reader.result,
          label: selectedCell.label === '空位' ? file.name.replace(/\.[^.]+$/, '') : selectedCell.label,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUploadWallpaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSetWallpaper('custom', reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && Array.isArray(parsed.groups) && parsed.hexStyle && parsed.taskbar) {
          onImportConfig(parsed as DesktopConfig);
        }
      } catch {
        // Ignore malformed JSON silently
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(key);
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <aside
      onClick={(e) => e.stopPropagation()}
      className="fixed top-4 right-4 z-45 w-[356px] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/12 bg-slate-950/82 backdrop-blur-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
      style={{ bottom: Math.max(64, config.taskbar.height + 18) }}
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Hexagon className="w-4 h-4 text-rose-400 shrink-0" />
          <h2 className="text-sm font-semibold tracking-tight text-white truncate">
            HexDesk 桌面美化
          </h2>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleEditMode}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              editMode
                ? 'bg-rose-500 text-white'
                : 'bg-white/8 text-slate-300 hover:bg-white/14 hover:text-white'
            }`}
          >
            {editMode ? '完成编辑' : '编辑图标'}
          </button>
          <button
            type="button"
            onClick={onClose}
            title="收起设置面板"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="px-3 py-2.5 border-b border-white/8 shrink-0">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-white/5">
          {[
            { id: 'honeycomb' as StudioTab, label: '蜂窝收纳', icon: Hexagon },
            { id: 'animation' as StudioTab, label: '动画特效', icon: Sparkles },
            { id: 'taskbar' as StudioTab, label: '任务栏', icon: Layers },
            { id: 'themes' as StudioTab, label: '主题导出', icon: Palette },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white/14 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto studio-scroll px-4 py-4 space-y-5">
        {/* ================= TAB 1: HONEYCOMB ================= */}
        {activeTab === 'honeycomb' && selectedGroup && (
          <>
            {/* Group Switcher */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">蜂窝分组</span>
                <button
                  type="button"
                  onClick={onAddGroup}
                  className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>新建分组</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {config.groups.map((grp) => {
                  const isSel = grp.id === selectedGroup.id;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => onSelectGroup(grp.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        isSel
                          ? 'bg-white/14 border-white/25 text-white'
                          : 'bg-white/4 border-white/8 text-slate-400 hover:text-slate-200 hover:bg-white/8'
                      }`}
                    >
                      {grp.title}
                      <span className="ml-1.5 text-[10px] opacity-65">
                        {grp.collapsed ? '已收纳' : '展开'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Group Name & Quick Actions */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={selectedGroup.title}
                  onChange={(e) =>
                    onUpdateGroup(selectedGroup.id, { title: e.target.value })
                  }
                  placeholder="中心分类名称"
                  className="flex-1 h-8 px-2.5 rounded-lg bg-white/6 border border-white/10 text-xs text-white focus:outline-none focus:border-white/30"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateGroup(selectedGroup.id, {
                      collapsed: !selectedGroup.collapsed,
                    })
                  }
                  className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  {selectedGroup.collapsed ? '展开' : '收纳'}
                </button>
                {config.groups.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteGroup(selectedGroup.id)}
                    title="删除此蜂窝组"
                    className="h-8 w-8 rounded-lg bg-white/6 hover:bg-rose-500/25 text-slate-400 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Accent Color Swatches */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-slate-400">边框发光色</span>
                <div className="flex items-center gap-1.5">
                  {ACCENT_SWATCHES.map((sw) => (
                    <button
                      key={sw.value}
                      type="button"
                      title={sw.name}
                      onClick={() =>
                        onUpdateGroup(selectedGroup.id, { accentColor: sw.value })
                      }
                      className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                        selectedGroup.accentColor.toLowerCase() === sw.value.toLowerCase()
                          ? 'scale-115 ring-2 ring-white ring-offset-1 ring-offset-slate-950'
                          : 'hover:scale-110'
                      }`}
                      style={{ backgroundColor: sw.value }}
                    />
                  ))}
                  <label
                    title="自定义颜色"
                    className="w-5 h-5 rounded-full border border-white/25 overflow-hidden cursor-pointer flex items-center justify-center bg-white/10"
                  >
                    <input
                      type="color"
                      value={selectedGroup.accentColor}
                      onChange={(e) =>
                        onUpdateGroup(selectedGroup.id, { accentColor: e.target.value })
                      }
                      className="w-8 h-8 opacity-0 cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </section>

            <div className="border-t border-white/8" />

            {/* Selected Cell Icon Customizer */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">
                  自定义图标
                  {selectedCell ? ` · ${selectedCell.label}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onAddCellSlot(selectedGroup.id)}
                  className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>新增蜂窝格</span>
                </button>
              </div>

              {selectedCell ? (
                <div className="space-y-3">
                  {/* Label + Upload + Clear */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={selectedCell.label}
                      onChange={(e) =>
                        onUpdateCell(selectedGroup.id, selectedCell.id, {
                          label: e.target.value,
                        })
                      }
                      placeholder="应用名称"
                      className="flex-1 h-8 px-2.5 rounded-lg bg-white/6 border border-white/10 text-xs text-white focus:outline-none focus:border-white/30"
                    />
                    <button
                      type="button"
                      onClick={() => iconFileRef.current?.click()}
                      className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/16 text-xs text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>上传图标</span>
                    </button>
                    <input
                      ref={iconFileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml,image/webp,image/x-icon"
                      onChange={handleUploadCellIcon}
                      className="hidden"
                    />
                  </div>

                  {/* Emoji / Empty / Delete row */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={selectedCell.iconType === 'emoji' ? selectedCell.emoji || '' : ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) {
                          onUpdateCell(selectedGroup.id, selectedCell.id, {
                            iconType: 'emoji',
                            emoji: val.slice(0, 2),
                          });
                        }
                      }}
                      placeholder="或输入 Emoji 图标"
                      className="flex-1 h-8 px-2.5 rounded-lg bg-white/6 border border-white/10 text-xs text-white focus:outline-none focus:border-white/30"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCell(selectedGroup.id, selectedCell.id, {
                          iconType: 'empty',
                          label: '空位',
                        })
                      }
                      className="h-8 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-xs text-slate-300 whitespace-nowrap cursor-pointer"
                    >
                      设为空位
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCellSlot(selectedGroup.id, selectedCell.id);
                        onSelectCell(selectedGroup.id, null);
                      }}
                      title="移除此蜂窝格"
                      className="h-8 w-8 rounded-lg bg-white/6 hover:bg-rose-500/25 text-slate-400 hover:text-rose-300 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Builtin Icon Picker Grid */}
                  <div className="grid grid-cols-5 gap-1.5 pt-1">
                    {ICON_CATALOG.map((item) => {
                      const active =
                        selectedCell.iconType === 'builtin' &&
                        selectedCell.builtinIcon === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.name}
                          onClick={() =>
                            onUpdateCell(selectedGroup.id, selectedCell.id, {
                              iconType: 'builtin',
                              builtinIcon: item.id,
                              label:
                                selectedCell.label === '空位'
                                  ? item.name
                                  : selectedCell.label,
                            })
                          }
                          className={`h-11 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
                            active
                              ? 'bg-white/16 border-white/40'
                              : 'bg-white/4 border-transparent hover:bg-white/10'
                          }`}
                        >
                          <BuiltinDesktopIcon id={item.id} size={26} />
                        </button>
                      );
                    })}
                  </div>

                  {/* Icon Scale Slider */}
                  <SliderRow
                    label="图标缩放"
                    value={Math.round(selectedCell.iconScale * 100)}
                    min={60}
                    max={135}
                    unit="%"
                    onChange={(v) =>
                      onUpdateCell(selectedGroup.id, selectedCell.id, {
                        iconScale: v / 100,
                      })
                    }
                  />

                  {/* Windows Launch Path / Command */}
                  {selectedCell.iconType !== 'empty' && (
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 block">
                        Windows 启动命令 / 程序路径
                      </label>
                      <input
                        type="text"
                        value={selectedCell.actionUrl ?? ''}
                        onChange={(e) =>
                          onUpdateCell(selectedGroup.id, selectedCell.id, {
                            actionUrl: e.target.value,
                          })
                        }
                        placeholder={getDefaultWindowsTarget(selectedCell.builtinIcon)}
                        className="w-full h-8 px-2.5 rounded-lg bg-white/6 border border-white/10 text-[11px] font-mono-nums text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-white/30"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 leading-relaxed">
                  点击桌面上的任意蜂窝格（含空位），即可在此更换内置图标、上传 PNG/SVG 自定义图标或调整缩放比例。
                </p>
              )}
            </section>

            <div className="border-t border-white/8" />

            {/* Geometry & Appearance Sliders */}
            <section className="space-y-3">
              <span className="text-xs font-medium text-slate-300">蜂窝外观参数</span>

              <SliderRow
                label="蜂窝尺寸"
                value={config.hexStyle.hexSize}
                min={72}
                max={124}
                unit="px"
                onChange={(v) => onUpdateHexStyle({ hexSize: v })}
              />
              <SliderRow
                label="网格间距"
                value={config.hexStyle.gap}
                min={0}
                max={12}
                unit="px"
                onChange={(v) => onUpdateHexStyle({ gap: v })}
              />
              <SliderRow
                label="底色不透明度"
                value={Math.round(config.hexStyle.fillOpacity * 100)}
                min={0}
                max={95}
                unit="%"
                onChange={(v) => onUpdateHexStyle({ fillOpacity: v / 100 })}
              />
              <SliderRow
                label="背景毛玻璃"
                value={config.hexStyle.backdropBlur}
                min={0}
                max={24}
                unit="px"
                onChange={(v) => onUpdateHexStyle({ backdropBlur: v })}
              />
              <SliderRow
                label="发光强度"
                value={Math.round(config.hexStyle.glowIntensity * 100)}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateHexStyle({ glowIntensity: v / 100 })}
              />

              <div className="space-y-2 pt-1">
                <ToggleRow
                  label="显示空蜂窝占位格"
                  checked={config.hexStyle.showEmptySlots}
                  onChange={(checked) => onUpdateHexStyle({ showEmptySlots: checked })}
                />
                <ToggleRow
                  label="中心分类点阵纹理"
                  checked={selectedGroup.hubDotMatrix}
                  onChange={(checked) =>
                    onUpdateGroup(selectedGroup.id, { hubDotMatrix: checked })
                  }
                />
                <ToggleRow
                  label="悬停显示应用名称"
                  checked={config.hexStyle.showLabelsOnHover}
                  onChange={(checked) =>
                    onUpdateHexStyle({ showLabelsOnHover: checked })
                  }
                />
              </div>
            </section>
          </>
        )}

        {/* ================= TAB 2: ANIMATION ================= */}
        {activeTab === 'animation' && selectedGroup && (
          <>
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">收纳与展开动效</span>
                <button
                  type="button"
                  onClick={() => onPreviewCollapseAnimation(selectedGroup.id)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-xs font-medium text-rose-200 transition-colors cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>演示动画</span>
                </button>
              </div>

              <div className="space-y-1.5">
                {ANIMATION_OPTIONS.map((opt) => {
                  const active = config.hexStyle.collapseAnimation === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onUpdateHexStyle({ collapseAnimation: opt.id });
                        onPreviewCollapseAnimation(selectedGroup.id);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white/12 border-white/28 text-white'
                          : 'bg-white/4 border-white/6 text-slate-300 hover:bg-white/8'
                      }`}
                    >
                      <div className="text-xs font-medium">{opt.name}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="border-t border-white/8" />

            <section className="space-y-2.5">
              <span className="text-xs font-medium text-slate-300">鼠标悬停反馈</span>
              <div className="grid grid-cols-2 gap-1.5">
                {HOVER_OPTIONS.map((opt) => {
                  const active = config.hexStyle.hoverEffect === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateHexStyle({ hoverEffect: opt.id })}
                      className={`py-2 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white/14 border-white/28 text-white'
                          : 'bg-white/4 border-white/6 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.name}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2.5">
              <span className="text-xs font-medium text-slate-300">中心分类待机光效</span>
              <div className="grid grid-cols-3 gap-1.5">
                {IDLE_OPTIONS.map((opt) => {
                  const active = config.hexStyle.hubIdleEffect === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateHexStyle({ hubIdleEffect: opt.id })}
                      className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white/14 border-white/28 text-white'
                          : 'bg-white/4 border-white/6 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.name}
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="border-t border-white/8" />

            <section className="space-y-3">
              <span className="text-xs font-medium text-slate-300">速率与节奏微调</span>
              <SliderRow
                label="动画时长"
                value={Math.round(config.hexStyle.animationDuration * 100)}
                min={20}
                max={90}
                unit="0ms"
                displayValue={`${config.hexStyle.animationDuration.toFixed(2)}s`}
                onChange={(v) => onUpdateHexStyle({ animationDuration: v / 100 })}
              />
              <SliderRow
                label="逐格错峰延迟"
                value={config.hexStyle.staggerMs}
                min={0}
                max={80}
                unit="ms"
                onChange={(v) => onUpdateHexStyle({ staggerMs: v })}
              />
            </section>
          </>
        )}

        {/* ================= TAB 3: TASKBAR ================= */}
        {activeTab === 'taskbar' && (
          <>
            <section className="space-y-2.5">
              <span className="text-xs font-medium text-slate-300">任务栏透明化模式</span>
              <div className="space-y-1.5">
                {TASKBAR_MODES.map((m) => {
                  const active = config.taskbar.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        const defaults: Partial<TaskbarConfig> =
                          m.id === 'clear'
                            ? { mode: 'clear', opacity: 0, blur: 0, showTopBorder: false }
                            : m.id === 'acrylic'
                            ? { mode: 'acrylic', opacity: 28, blur: 20, showTopBorder: true }
                            : m.id === 'blur'
                            ? { mode: 'blur', opacity: 12, blur: 18, showTopBorder: false }
                            : m.id === 'floating'
                            ? { mode: 'floating', opacity: 38, blur: 20, showTopBorder: true }
                            : { mode: 'normal', opacity: 78, blur: 16, showTopBorder: true };
                        onUpdateTaskbar(defaults);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white/12 border-white/28 text-white'
                          : 'bg-white/4 border-white/6 text-slate-300 hover:bg-white/8'
                      }`}
                    >
                      <div className="text-xs font-medium">{m.name}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{m.desc}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="border-t border-white/8" />

            <section className="space-y-3">
              <span className="text-xs font-medium text-slate-300">透明度与尺寸调节</span>
              <SliderRow
                label="背景不透明度"
                value={config.taskbar.opacity}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateTaskbar({ opacity: v })}
              />
              <SliderRow
                label="背景模糊度"
                value={config.taskbar.blur}
                min={0}
                max={32}
                unit="px"
                onChange={(v) => onUpdateTaskbar({ blur: v })}
              />
              <SliderRow
                label="任务栏高度"
                value={config.taskbar.height}
                min={44}
                max={58}
                unit="px"
                onChange={(v) => onUpdateTaskbar({ height: v })}
              />

              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">着色色调</span>
                <div className="flex items-center gap-2">
                  {['#0f172a', '#1e1b4b', '#0c2a3a', '#ffffff'].map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => onUpdateTaskbar({ tintColor: color })}
                      className={`w-5 h-5 rounded-full border border-white/25 cursor-pointer ${
                        config.taskbar.tintColor === color
                          ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-slate-950'
                          : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <label className="w-5 h-5 rounded-full border border-white/25 bg-white/10 overflow-hidden cursor-pointer">
                    <input
                      type="color"
                      value={config.taskbar.tintColor}
                      onChange={(e) => onUpdateTaskbar({ tintColor: e.target.value })}
                      className="w-8 h-8 opacity-0 cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </section>

            <div className="border-t border-white/8" />

            <section className="space-y-2.5">
              <span className="text-xs font-medium text-slate-300">布局与穿透演示</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateTaskbar({ alignment: 'center' })}
                  className={`py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    config.taskbar.alignment === 'center'
                      ? 'bg-white/14 border-white/28 text-white'
                      : 'bg-white/4 border-white/6 text-slate-400'
                  }`}
                >
                  居中对齐 (Win11)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateTaskbar({ alignment: 'left' })}
                  className={`py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    config.taskbar.alignment === 'left'
                      ? 'bg-white/14 border-white/28 text-white'
                      : 'bg-white/4 border-white/6 text-slate-400'
                  }`}
                >
                  靠左对齐
                </button>
              </div>

              <div className="space-y-2 pt-1">
                <ToggleRow
                  label="窗口穿透演示（图二效果）"
                  checked={config.taskbar.showWindowBehindDemo}
                  onChange={(checked) =>
                    onUpdateTaskbar({ showWindowBehindDemo: checked })
                  }
                />
                <ToggleRow
                  label="显示「搜索」栏"
                  checked={config.taskbar.showSearchBox}
                  onChange={(checked) => onUpdateTaskbar({ showSearchBox: checked })}
                />
                <ToggleRow
                  label="显示顶部边界细线"
                  checked={config.taskbar.showTopBorder}
                  onChange={(checked) => onUpdateTaskbar({ showTopBorder: checked })}
                />
                <ToggleRow
                  label="自动隐藏任务栏"
                  checked={config.taskbar.autoHide}
                  onChange={(checked) => onUpdateTaskbar({ autoHide: checked })}
                />
              </div>
            </section>
          </>
        )}

        {/* ================= TAB 4: THEMES & EXPORT ================= */}
        {activeTab === 'themes' && selectedGroup && (
          <>
            {/* Curated Theme Presets */}
            <section className="space-y-2.5">
              <span className="text-xs font-medium text-slate-300">一键美化预设</span>
              <div className="space-y-1.5">
                {THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className="w-full text-left px-3 py-2.5 rounded-xl border border-white/8 bg-white/4 hover:bg-white/10 transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <span
                      className="w-3 h-8 rounded-full shrink-0"
                      style={{ backgroundColor: preset.accent }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">
                        {preset.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {preset.description}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            <div className="border-t border-white/8" />

            {/* Wallpaper Selector */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">桌面壁纸</span>
                <button
                  type="button"
                  onClick={() => wallpaperFileRef.current?.click()}
                  className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>上传壁纸</span>
                </button>
                <input
                  ref={wallpaperFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadWallpaper}
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {WALLPAPER_OPTIONS.map((wp) => {
                  const active = config.wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onSetWallpaper(wp.id)}
                      className={`relative h-14 rounded-xl overflow-hidden border text-left p-2 flex items-end transition-all cursor-pointer ${
                        active
                          ? 'border-white ring-1 ring-white/40'
                          : 'border-white/12 opacity-85 hover:opacity-100'
                      }`}
                      style={{ background: wp.previewGradient }}
                    >
                      <span className="text-[11px] font-medium text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
                        {wp.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="border-t border-white/8" />

            {/* Export Real Windows App & Configs */}
            <section className="space-y-2.5">
              <span className="text-xs font-medium text-slate-300">
                安装到真实 Windows 桌面
              </span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                可直接下载免安装 Windows 桌面端程序（双击即用），或导出 Rainmeter + TranslucentTB 配置文件。
              </p>

              <button
                type="button"
                onClick={onOpenDownloadModal}
                className="w-full py-2.5 px-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors shadow-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>下载免安装 Windows 程序 (.bat)</span>
              </button>

              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const ini = generateRainmeterIni(selectedGroup, config);
                      triggerTextDownload(`HexDesk_${selectedGroup.title}.ini`, ini);
                    }}
                    className="flex-1 py-2 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-medium text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>下载蜂窝皮肤 (.ini)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyText('ini', generateRainmeterIni(selectedGroup, config))
                    }
                    title="复制 Rainmeter 配置"
                    className="py-2 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-slate-300 hover:text-white cursor-pointer"
                  >
                    {copiedType === 'ini' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const json = generateTranslucentTbJson(config);
                      triggerTextDownload(
                        'TranslucentTB_settings.json',
                        json,
                        'application/json;charset=utf-8'
                      );
                    }}
                    className="flex-1 py-2 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-medium text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>下载透明任务栏配置 (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText('tb', generateTranslucentTbJson(config))}
                    title="复制 TranslucentTB 配置"
                    className="py-2 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-slate-300 hover:text-white cursor-pointer"
                  >
                    {copiedType === 'tb' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Backup / Restore / Reset */}
              <div className="grid grid-cols-3 gap-1.5 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    triggerTextDownload(
                      'hexdesk-backup.json',
                      JSON.stringify(config, null, 2),
                      'application/json;charset=utf-8'
                    )
                  }
                  className="py-1.5 px-2 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-300 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>备份</span>
                </button>
                <button
                  type="button"
                  onClick={() => importJsonRef.current?.click()}
                  className="py-1.5 px-2 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-300 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  <span>导入</span>
                </button>
                <input
                  ref={importJsonRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={onResetDefault}
                  className="py-1.5 px-2 rounded-lg bg-white/5 hover:bg-rose-500/20 text-[11px] text-slate-300 hover:text-rose-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>重置</span>
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </aside>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  unit,
  displayValue,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  displayValue?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono-nums text-slate-200 text-[11px]">
          {displayValue ?? `${value}${unit}`}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 bg-white/12 rounded-lg appearance-none cursor-pointer accent-rose-400"
      />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer py-0.5">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-rose-500' : 'bg-white/15'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}
