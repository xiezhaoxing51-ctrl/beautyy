import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BuiltinDesktopIcon } from '../components/DesktopIcons';
import { HexCell } from '../types/desktop';

/**
 * Renders an image URL (data URL or SVG data URL) onto an offscreen 96x96 canvas
 * and returns a clean base64 PNG string (without the data:image/png;base64, prefix).
 */
function imageUrlToPngBase64(url: string, size = 96): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.clearRect(0, 0, size, size);
        const scale = Math.min(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        const dataUrl = canvas.toDataURL('image/png');
        resolve(dataUrl.replace(/^data:image\/png;base64,/, ''));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function emojiToPngBase64(emoji: string, size = 96): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, size, size);
    ctx.font = `${Math.round(size * 0.68)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, size / 2, size / 2 + 3);
    return canvas.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
  } catch {
    return null;
  }
}

/**
 * Rasterizes every non-empty cell icon in a honeycomb group into crisp 96x96 PNG base64 strings
 * so the native Windows WPF app displays identical full-color icons (zero missing glyphs).
 */
export async function rasterizeGroupIcons(
  cells: HexCell[]
): Promise<Record<string, string>> {
  const result: Record<string, string> = {};

  await Promise.all(
    cells.map(async (cell) => {
      if (cell.iconType === 'empty') return;

      if (cell.iconType === 'upload' && cell.customImageUrl) {
        const b64 = await imageUrlToPngBase64(cell.customImageUrl, 96);
        if (b64) result[cell.id] = b64;
        return;
      }

      if (cell.iconType === 'emoji' && cell.emoji) {
        const b64 = emojiToPngBase64(cell.emoji, 96);
        if (b64) result[cell.id] = b64;
        return;
      }

      if (cell.builtinIcon) {
        const svgMarkup = renderToStaticMarkup(
          React.createElement(BuiltinDesktopIcon, {
            id: cell.builtinIcon,
            size: 96,
          })
        );
        const withXmlns = svgMarkup.includes('xmlns=')
          ? svgMarkup
          : svgMarkup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(withXmlns)}`;
        const b64 = await imageUrlToPngBase64(svgUrl, 96);
        if (b64) result[cell.id] = b64;
      }
    })
  );

  return result;
}
