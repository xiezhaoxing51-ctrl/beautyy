import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Pencil, Plus } from 'lucide-react';
import {
  HexCell,
  HoneycombGroup,
  HoneycombStyleConfig,
} from '../types/desktop';
import { HexCellIconRenderer } from './DesktopIcons';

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
  if (Number.isNaN(num)) return `rgba(14, 10, 18, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function pixelToAxialRounded(
  px: number,
  py: number,
  dx: number,
  dy: number
): { q: number; r: number } {
  const rf = py / dy;
  const qf = px / dx - 0.5 * rf;
  const xc = qf;
  const zc = rf;
  const yc = -xc - zc;

  let rx = Math.round(xc);
  let ry = Math.round(yc);
  let rz = Math.round(zc);

  const xDiff = Math.abs(rx - xc);
  const yDiff = Math.abs(ry - yc);
  const zDiff = Math.abs(rz - zc);

  if (xDiff > yDiff && xDiff > zDiff) {
    rx = -ry - rz;
  } else if (yDiff > zDiff) {
    ry = -rx - rz;
  } else {
    rz = -rx - ry;
  }

  return { q: rx, r: rz };
}

interface HoneycombClusterProps {
  group: HoneycombGroup;
  styleConfig: HoneycombStyleConfig;
  isSelectedGroup: boolean;
  selectedCellId: string | null;
  editMode: boolean;
  isDropTargetActive?: boolean;
  onToggleCollapse: (groupId: string) => void;
  onMoveGroup: (groupId: string, x: number, y: number) => void;
  onMoveCell: (groupId: string, cellId: string, q: number, r: number) => void;
  onSelectGroup: (groupId: string) => void;
  onSelectCell: (groupId: string, cellId: string) => void;
  onLaunchCell: (cell: HexCell) => void;
  onCellContextMenu: (
    e: React.MouseEvent,
    groupId: string,
    cell: HexCell
  ) => void;
  onDropFilesToHub: (groupId: string, files: FileList) => void;
  onDropShortcutIdToHub: (groupId: string, shortcutId: string) => void;
}

export function HoneycombCluster({
  group,
  styleConfig,
  isSelectedGroup,
  selectedCellId,
  editMode,
  isDropTargetActive = false,
  onToggleCollapse,
  onMoveGroup,
  onMoveCell,
  onSelectGroup,
  onSelectCell,
  onLaunchCell,
  onCellContextMenu,
  onDropFilesToHub,
  onDropShortcutIdToHub,
}: HoneycombClusterProps) {
  const [hoveredCellId, setHoveredCellId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isDragOverHub, setIsDragOverHub] = useState(false);
  const [draggingCell, setDraggingCell] = useState<{
    id: string;
    x: number;
    y: number;
    snapQ: number;
    snapR: number;
  } | null>(null);
  const cellDragRef = useRef<{
    cell: HexCell;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const W = styleConfig.hexSize;
  const H = W * (2 / Math.sqrt(3)); // ~1.1547 * W for exact pointy-top regular hex
  const dx = W + styleConfig.gap;
  const dy = 0.75 * H + styleConfig.gap * (Math.sqrt(3) / 2);

  const visibleCells = group.cells.filter(
    (cell) => cell.iconType !== 'empty' || styleConfig.showEmptySlots || editMode
  );

  const filledCount = group.cells.filter((c) => c.iconType !== 'empty').length;

  const handleHubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: group.x,
      originY: group.y,
      moved: false,
    };
  };

  const handleHubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds) return;
    const deltaX = e.clientX - ds.startX;
    const deltaY = e.clientY - ds.startY;
    if (!ds.moved && Math.hypot(deltaX, deltaY) > 6) {
      ds.moved = true;
      setIsDragging(true);
    }
    if (ds.moved) {
      const nextX = Math.max(60, Math.min(window.innerWidth - 60, ds.originX + deltaX));
      const nextY = Math.max(60, Math.min(window.innerHeight - 90, ds.originY + deltaY));
      onMoveGroup(group.id, nextX, nextY);
    }
  };

  const handleHubPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasDrag = ds.moved;
    dragStateRef.current = null;
    setIsDragging(false);

    if (!wasDrag) {
      onSelectGroup(group.id);
      onToggleCollapse(group.id);
    }
  };

  const handleHubDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOverHub) setIsDragOverHub(true);
  };

  const handleHubDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverHub(false);
  };

  const handleHubDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverHub(false);

    const shortcutId = e.dataTransfer.getData('application/x-hexdesk-shortcut');
    if (shortcutId) {
      onDropShortcutIdToHub(group.id, shortcutId);
      return;
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onDropFilesToHub(group.id, e.dataTransfer.files);
    }
  };

  const getCellAnimationVariants = (offsetX: number, offsetY: number, orderIndex: number) => {
    const delay = (orderIndex * styleConfig.staggerMs) / 1000;
    const dur = styleConfig.animationDuration;

    switch (styleConfig.collapseAnimation) {
      case 'spiral':
        return {
          initial: { x: 0, y: 0, scale: 0.22, rotate: -85, opacity: 0 },
          animate: {
            x: offsetX,
            y: offsetY,
            scale: 1,
            rotate: 0,
            opacity: 1,
            transition: {
              type: 'spring' as const,
              stiffness: 240,
              damping: 20,
              delay,
            },
          },
          exit: {
            x: 0,
            y: 0,
            scale: 0.2,
            rotate: 75,
            opacity: 0,
            transition: { duration: dur * 0.72, ease: [0.4, 0, 0.2, 1] as const },
          },
        };

      case 'ripple':
        return {
          initial: { x: offsetX, y: offsetY, scale: 0.35, opacity: 0 },
          animate: {
            x: offsetX,
            y: offsetY,
            scale: 1,
            opacity: 1,
            transition: {
              duration: dur,
              ease: [0.16, 1, 0.3, 1] as const,
              delay,
            },
          },
          exit: {
            x: offsetX,
            y: offsetY,
            scale: 0.35,
            opacity: 0,
            transition: { duration: dur * 0.65, ease: [0.4, 0, 1, 1] as const },
          },
        };

      case 'elastic':
        return {
          initial: { x: 0, y: 0, scale: 0.15, opacity: 0 },
          animate: {
            x: offsetX,
            y: offsetY,
            scale: 1,
            opacity: 1,
            transition: {
              type: 'spring' as const,
              stiffness: 360,
              damping: 16,
              mass: 0.85,
              delay,
            },
          },
          exit: {
            x: 0,
            y: 0,
            scale: 0.15,
            opacity: 0,
            transition: { duration: dur * 0.6, ease: 'easeIn' as const },
          },
        };

      case 'flip':
        return {
          initial: { x: offsetX * 0.65, y: offsetY * 0.65, rotateY: -90, scale: 0.7, opacity: 0 },
          animate: {
            x: offsetX,
            y: offsetY,
            rotateY: 0,
            scale: 1,
            opacity: 1,
            transition: {
              duration: dur,
              ease: [0.22, 1, 0.36, 1] as const,
              delay,
            },
          },
          exit: {
            x: offsetX * 0.5,
            y: offsetY * 0.5,
            rotateY: 90,
            scale: 0.6,
            opacity: 0,
            transition: { duration: dur * 0.6, ease: 'easeIn' as const },
          },
        };

      case 'converge':
      default:
        return {
          initial: { x: 0, y: 0, scale: 0.32, opacity: 0 },
          animate: {
            x: offsetX,
            y: offsetY,
            scale: 1,
            opacity: 1,
            transition: {
              duration: dur,
              ease: [0.16, 1, 0.3, 1] as const,
              delay,
            },
          },
          exit: {
            x: 0,
            y: 0,
            scale: 0.28,
            opacity: 0,
            transition: {
              duration: dur * 0.72,
              ease: [0.4, 0, 0.2, 1] as const,
            },
          },
        };
    }
  };

  const getHoverMotion = (isHovered: boolean) => {
    if (!isHovered) return {};
    switch (styleConfig.hoverEffect) {
      case 'pulse-scale':
        return { scale: 1.09 };
      case 'tilt-3d':
        return { scale: 1.05, rotateX: 8, rotateY: -8 };
      case 'border-bright':
        return { scale: 1.02 };
      case 'float-glow':
      default:
        return { scale: 1.05, y: -3 };
    }
  };

  const hubDropLit = isDragOverHub || isDropTargetActive;
  const glowColor = hexToRgba(
    hubDropLit ? '#38bdf8' : group.accentColor,
    0.76 * styleConfig.glowIntensity
  );
  const softBorderColor = hexToRgba(group.accentColor, 0.78);
  const cellBg = hexToRgba(styleConfig.fillColor, styleConfig.fillOpacity);

  // Sort cells by distance from center for organic radial stagger
  const orderedCells = [...visibleCells].sort((a, b) => {
    const da = Math.hypot(a.q + a.r * 0.5, a.r);
    const db = Math.hypot(b.q + b.r * 0.5, b.r);
    return da - db;
  });

  const handleCellPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    cell: HexCell,
    offsetX: number,
    offsetY: number
  ) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    cellDragRef.current = {
      cell,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: offsetX,
      originY: offsetY,
      moved: false,
    };
  };

  const handleCellPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const cd = cellDragRef.current;
    if (!cd) return;
    const dmx = e.clientX - cd.startClientX;
    const dmy = e.clientY - cd.startClientY;
    if (!cd.moved && Math.hypot(dmx, dmy) > 6) {
      cd.moved = true;
    }
    if (cd.moved) {
      const nx = cd.originX + dmx;
      const ny = cd.originY + dmy;
      const snapped = pixelToAxialRounded(nx, ny, dx, dy);
      setDraggingCell({
        id: cd.cell.id,
        x: nx,
        y: ny,
        snapQ: snapped.q,
        snapR: snapped.r,
      });
    }
  };

  const handleCellPointerUp = (
    e: React.PointerEvent<HTMLDivElement>,
    cell: HexCell
  ) => {
    const cd = cellDragRef.current;
    if (!cd) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasDrag = cd.moved;
    const snap = draggingCell;
    cellDragRef.current = null;
    setDraggingCell(null);

    if (wasDrag && snap) {
      if (!(snap.snapQ === 0 && snap.snapR === 0)) {
        if (snap.snapQ !== cell.q || snap.snapR !== cell.r) {
          onMoveCell(group.id, cell.id, snap.snapQ, snap.snapR);
        }
      }
      return;
    }

    const isEmpty = cell.iconType === 'empty';
    if (isEmpty || editMode) {
      onSelectCell(group.id, cell.id);
    } else {
      onSelectCell(group.id, cell.id);
      onLaunchCell(cell);
    }
  };

  return (
    <div
      className="absolute select-none"
      style={{
        left: group.x,
        top: group.y,
        zIndex: isDragging || draggingCell || hubDropLit ? 45 : isSelectedGroup ? 25 : 18,
        perspective: '900px',
      }}
    >
      {/* Magnetic Snap Ghost Preview when dragging any hexagon */}
      {draggingCell && !(draggingCell.snapQ === 0 && draggingCell.snapR === 0) && (
        <div
          className="absolute pointer-events-none"
          style={{
            width: W,
            height: H,
            left: dx * (draggingCell.snapQ + draggingCell.snapR * 0.5) - W / 2,
            top: dy * draggingCell.snapR - H / 2,
            zIndex: 8,
          }}
        >
          <div
            className="absolute inset-[2px] hex-clip"
            style={{ backgroundColor: 'rgba(56, 189, 248, 0.22)' }}
          />
          <svg
            viewBox="0 0 100 115.47"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            <polygon
              points="50,1.5 98.5,29.5 98.5,85.97 50,113.97 1.5,85.97 1.5,29.5"
              fill="none"
              stroke="#38bdf8"
              strokeWidth={2.4}
              strokeDasharray="6 4"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      )}

      {/* Surrounding Honeycomb Cells */}
      <AnimatePresence>
        {!group.collapsed &&
          orderedCells.map((cell, idx) => {
            const offsetX = dx * (cell.q + cell.r * 0.5);
            const offsetY = dy * cell.r;
            const isBeingDragged = draggingCell?.id === cell.id;
            const variants = getCellAnimationVariants(offsetX, offsetY, idx);
            const isHovered = !isBeingDragged && hoveredCellId === cell.id;
            const isSelected = isSelectedGroup && selectedCellId === cell.id;
            const isEmpty = cell.iconType === 'empty';

            return (
              <motion.div
                key={cell.id}
                initial={variants.initial}
                animate={
                  isBeingDragged && draggingCell
                    ? {
                        x: draggingCell.x,
                        y: draggingCell.y,
                        scale: 1.07,
                        opacity: 0.94,
                        transition: { duration: 0 },
                      }
                    : variants.animate
                }
                exit={variants.exit}
                className="absolute"
                style={{
                  width: W,
                  height: H,
                  left: -W / 2,
                  top: -H / 2,
                  zIndex: isBeingDragged ? 70 : isHovered || isSelected ? 30 : 10,
                }}
              >
                <motion.div
                  animate={getHoverMotion(isHovered)}
                  onMouseEnter={() => setHoveredCellId(cell.id)}
                  onMouseLeave={() => setHoveredCellId(null)}
                  onPointerDown={(e) => handleCellPointerDown(e, cell, offsetX, offsetY)}
                  onPointerMove={handleCellPointerMove}
                  onPointerUp={(e) => handleCellPointerUp(e, cell)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectCell(group.id, cell.id);
                    onCellContextMenu(e, group.id, cell);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={
                    isEmpty
                      ? `空蜂窝槽位 (${cell.q},${cell.r})，按住拖动可自由拼接，右键可操作`
                      : `${cell.label}，按住拖动可自由拼接，右键可释放`
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCell(group.id, cell.id);
                      if (!isEmpty && !editMode) onLaunchCell(cell);
                    }
                  }}
                  className={`relative w-full h-full group/cell focus:outline-none ${
                    isBeingDragged ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                  style={{
                    filter:
                      isBeingDragged || isHovered || isSelected
                        ? `drop-shadow(0 0 ${14 * styleConfig.glowIntensity + 6}px ${glowColor})`
                        : undefined,
                  }}
                >
                  {/* Clipped Translucent Fill */}
                  <div
                    className="absolute inset-[1px] hex-clip flex items-center justify-center transition-colors duration-150"
                    style={{
                      backgroundColor: isHovered
                        ? hexToRgba(styleConfig.fillColor, Math.min(0.92, styleConfig.fillOpacity + 0.14))
                        : cellBg,
                      backdropFilter:
                        styleConfig.backdropBlur > 0 ? `blur(${styleConfig.backdropBlur}px)` : undefined,
                      WebkitBackdropFilter:
                        styleConfig.backdropBlur > 0 ? `blur(${styleConfig.backdropBlur}px)` : undefined,
                    }}
                  >
                    {/* Subtle inner accent sheen on hover */}
                    {isHovered && (
                      <motion.div
                        initial={{ opacity: 0.25 }}
                        animate={{ opacity: [0.3, 0.72, 0.3] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: `radial-gradient(circle at 50% 62%, ${hexToRgba(
                            group.accentColor,
                            0.38
                          )} 0%, transparent 74%)`,
                        }}
                      />
                    )}

                    {/* Cell Icon or Empty Add Hint */}
                    {!isEmpty ? (
                      <motion.div
                        animate={
                          isHovered
                            ? { scale: [1, 1.08, 1], transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' } }
                            : { scale: 1, transition: { duration: 0.18 } }
                        }
                        className="relative z-10 flex flex-col items-center justify-center"
                      >
                        <HexCellIconRenderer cell={cell} size={Math.round(W * 0.56)} />
                      </motion.div>
                    ) : (
                      <div
                        className={`relative z-10 flex items-center justify-center transition-opacity duration-150 ${
                          isHovered || editMode ? 'opacity-80' : 'opacity-0'
                        }`}
                      >
                        <Plus className="w-5 h-5 text-white/75" />
                      </div>
                    )}
                  </div>

                  {/* Crisp Pointy-Top SVG Hexagon Border + Flowing Light Sweep on Hover */}
                  <svg
                    viewBox="0 0 100 115.47"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <polygon
                      points="50,1.2 98.8,29.3 98.8,86.17 50,114.27 1.2,86.17 1.2,29.3"
                      fill="none"
                      stroke={isSelected || isHovered ? group.accentColor : softBorderColor}
                      strokeWidth={
                        isSelected
                          ? styleConfig.borderWidth + 1.4
                          : isHovered
                          ? styleConfig.borderWidth + 0.8
                          : styleConfig.borderWidth
                      }
                      vectorEffect="non-scaling-stroke"
                    />
                    {isHovered && (
                      <motion.polygon
                        points="50,1.2 98.8,29.3 98.8,86.17 50,114.27 1.2,86.17 1.2,29.3"
                        fill="none"
                        stroke="#ffffff"
                        strokeOpacity={0.92}
                        strokeWidth={styleConfig.borderWidth + 1.1}
                        strokeDasharray="36 296"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                        initial={{ strokeDashoffset: 0 }}
                        animate={{ strokeDashoffset: -332 }}
                        transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
                      />
                    )}
                  </svg>

                  {/* Quick Edit Pencil button when hovered (non-empty) */}
                  {!isEmpty && isHovered && (
                    <button
                      type="button"
                      title="自定义图标（右键可释放）"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCell(group.id, cell.id);
                      }}
                      className="absolute top-[18%] right-[12%] z-20 w-5 h-5 rounded-full bg-slate-950/85 border border-white/25 text-white flex items-center justify-center hover:bg-white hover:text-slate-950 transition-colors"
                    >
                      <Pencil className="w-2.5 h-2.5" />
                    </button>
                  )}

                  {/* Floating Hover Label */}
                  {!isEmpty && styleConfig.showLabelsOnHover && isHovered && (
                    <div className="absolute left-1/2 -translate-x-1/2 -bottom-5 z-30 px-2 py-0.5 rounded bg-slate-950/88 text-[11px] font-medium text-white whitespace-nowrap pointer-events-none shadow-lg border border-white/10">
                      {cell.label}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            );
          })}
      </AnimatePresence>

      {/* Center Category Hub Hexagon (q=0, r=0) — Drop Target for Auto-Adding Apps! */}
      <motion.div
        animate={{ scale: hubDropLit ? 1.12 : 1 }}
        whileHover={{ scale: hubDropLit ? 1.12 : 1.04 }}
        whileTap={{ scale: 0.96 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        onPointerDown={handleHubPointerDown}
        onPointerMove={handleHubPointerMove}
        onPointerUp={handleHubPointerUp}
        onDragOver={handleHubDragOver}
        onDragEnter={handleHubDragOver}
        onDragLeave={handleHubDragLeave}
        onDrop={handleHubDrop}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onSelectGroup(group.id);
        }}
        role="button"
        tabIndex={0}
        aria-label={`${group.title}，点击${group.collapsed ? '展开' : '收纳'}蜂窝图标，拖入应用图标可自动添加`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectGroup(group.id);
            onToggleCollapse(group.id);
          }
        }}
        className={`absolute cursor-grab active:cursor-grabbing focus:outline-none ${
          styleConfig.hubIdleEffect === 'breathe' && !hubDropLit ? 'animate-hub-breathe' : ''
        }`}
        style={
          {
            width: W,
            height: H,
            left: -W / 2,
            top: -H / 2,
            zIndex: 35,
            '--hex-glow': glowColor,
            filter:
              hubDropLit
                ? 'drop-shadow(0 0 22px rgba(56, 189, 248, 0.95))'
                : styleConfig.hubIdleEffect !== 'breathe'
                ? `drop-shadow(0 0 ${12 * styleConfig.glowIntensity + 2}px ${glowColor})`
                : undefined,
          } as React.CSSProperties
        }
      >
        {/* Clipped Center Hub Surface */}
        <div
          className="absolute inset-[1px] hex-clip flex flex-col items-center justify-center px-2 text-center overflow-hidden"
          style={{
            backgroundColor: hexToRgba(styleConfig.fillColor, Math.min(0.92, styleConfig.fillOpacity + 0.12)),
            backdropFilter: `blur(${Math.max(8, styleConfig.backdropBlur)}px)`,
            WebkitBackdropFilter: `blur(${Math.max(8, styleConfig.backdropBlur)}px)`,
          }}
        >
          {/* Warm bottom-up accent radiance */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at 50% 82%, ${hexToRgba(
                hubDropLit ? '#38bdf8' : group.accentColor,
                hubDropLit ? 0.72 : 0.56
              )} 0%, ${hexToRgba(
                hubDropLit ? '#38bdf8' : group.accentColor,
                0.18
              )} 46%, transparent 78%)`,
            }}
          />

          {/* Subtle dot-matrix grid overlay */}
          {group.hubDotMatrix && (
            <div
              className={`absolute inset-2 hex-dot-matrix pointer-events-none ${
                styleConfig.hubIdleEffect === 'matrix' ? 'opacity-65 animate-pulse' : 'opacity-45'
              }`}
              style={{
                maskImage: 'radial-gradient(circle at 50% 45%, black 25%, transparent 80%)',
                WebkitMaskImage: 'radial-gradient(circle at 50% 45%, black 25%, transparent 80%)',
              }}
            />
          )}

          {/* Category Title or Drop Hint */}
          {hubDropLit ? (
            <span className="relative z-10 text-xs font-semibold text-white tracking-wide drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
              松手收纳
            </span>
          ) : (
            <span
              className="relative z-10 font-medium text-white tracking-wide leading-tight max-w-full truncate drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]"
              style={{ fontSize: Math.max(12, Math.round(W * 0.165)) }}
            >
              {group.title}
            </span>
          )}

          {/* Subtle count indicator when collapsed */}
          {!hubDropLit && group.collapsed && (
            <span className="relative z-10 mt-1 text-[10px] font-mono-nums text-white/80 tracking-normal">
              {filledCount} 项 · 展开
            </span>
          )}
        </div>

        {/* Bright Emphasized Center Hub Hexagon Border */}
        <svg
          viewBox="0 0 100 115.47"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <polygon
            points="50,1.6 98.4,29.5 98.4,85.97 50,113.87 1.6,85.97 1.6,29.5"
            fill="none"
            stroke={hubDropLit ? '#38bdf8' : group.accentColor}
            strokeWidth={hubDropLit ? styleConfig.borderWidth + 2.5 : styleConfig.borderWidth + 1.5}
            vectorEffect="non-scaling-stroke"
          />
          {isSelectedGroup && !hubDropLit && (
            <polygon
              points="50,4.5 95.5,30.8 95.5,84.67 50,110.97 4.5,84.67 4.5,30.8"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth={1}
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
      </motion.div>
    </div>
  );
}
