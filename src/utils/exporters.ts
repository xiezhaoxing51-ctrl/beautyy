import { BuiltinIconId, DesktopConfig, HexCell, HoneycombGroup } from '../types/desktop';

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '255,82,150';
  return `${(num >> 16) & 255},${(num >> 8) & 255},${num & 255}`;
}

function hexToRgbObj(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 255, g: 82, b: 150 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function hexToTranslucentTbColor(hex: string, opacityPercent: number): string {
  const clean = hex.replace('#', '').padEnd(6, '0').slice(0, 6).toUpperCase();
  const alphaHex = Math.round((Math.max(0, Math.min(100, opacityPercent)) / 100) * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
  return `#${clean}${alphaHex}`;
}

function hexToWinAbgrUint(hex: string, opacityPercent: number): string {
  const { r, g, b } = hexToRgbObj(hex);
  const a = Math.max(1, Math.round((Math.max(0, Math.min(100, opacityPercent)) / 100) * 255));
  const val = (((a << 24) | (b << 16) | (g << 8) | r) >>> 0);
  return `0x${val.toString(16).padStart(8, '0').toUpperCase()}`;
}

export function getDefaultWindowsTarget(icon?: BuiltinIconId): string {
  switch (icon) {
    case 'this-pc':
      return 'explorer.exe shell:MyComputerFolder';
    case 'recycle-bin':
      return 'explorer.exe shell:RecycleBinFolder';
    case 'camera':
      return 'microsoft.windows.camera:';
    case 'explorer':
    case 'folder':
      return 'explorer.exe';
    case 'settings':
      return 'ms-settings:';
    case 'app-window':
      return 'control.exe';
    case 'chrome':
    case 'browser':
      return 'chrome.exe';
    case 'edge':
      return 'msedge.exe';
    case 'terminal':
      return 'wt.exe';
    case 'vscode':
      return 'code';
    case 'notes':
      return 'notepad.exe';
    case 'photos':
      return 'ms-photos:';
    case 'music':
      return 'mswindowsmusic:';
    case 'bilibili':
      return 'https://www.bilibili.com';
    case 'steam':
      return 'steam://open/main';
    default:
      return 'explorer.exe';
  }
}

function escapePsSingle(str: string): string {
  return str.replace(/'/g, "''");
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Generates a complete, standalone native Windows 10/11 PowerShell + WPF + Win32 desktop app:
 * 1. Crisp pointy-top glowing hexagons via Geometry.Parse + full-color embedded 96x96 PNG icons
 * 2. Drag-and-drop ANY Windows desktop shortcut (.lnk/.url), .exe, or folder onto the center hub
 *    to automatically extract its real Windows shell icon and add a new hexagon cell
 * 3. Right-click ANY hexagon cell -> "释放" (restores stashed desktop shortcut or creates shortcut
 *    back onto the Windows desktop and removes the cell from the honeycomb)
 * 4. Built-in native Windows Control Center window + System Tray icon + state auto-save
 * 5. Windows 10 & Windows 11 taskbar transparency (DWM + TranslucentTB live bridge)
 */
export function generateWindowsPs1(
  group: HoneycombGroup,
  config: DesktopConfig,
  iconPngMap: Record<string, string> = {}
): string {
  const W = config.hexStyle.hexSize;
  const H = Math.round(W * (2 / Math.sqrt(3)));
  const dx = W + config.hexStyle.gap;
  const dy = Math.round(0.75 * H + config.hexStyle.gap * (Math.sqrt(3) / 2));

  const accent = hexToRgbObj(group.accentColor);
  const fill = hexToRgbObj(config.hexStyle.fillColor);
  const fillOpacityPct = Math.round(config.hexStyle.fillOpacity * 100);
  const animMs = Math.round(config.hexStyle.animationDuration * 1000);
  const staggerMs = config.hexStyle.staggerMs;

  const tbModeInitial = config.taskbar.mode;
  const tbOpacityInitial = config.taskbar.mode === 'clear' ? 0 : Math.max(15, config.taskbar.opacity);
  const tbTintHex = config.taskbar.tintColor;
  const tbAbgrInitial =
    config.taskbar.mode === 'clear'
      ? '0x01000000'
      : hexToWinAbgrUint(tbTintHex, tbOpacityInitial);

  const cellDefs = group.cells
    .map((cell: HexCell) => {
      const target =
        cell.actionUrl?.trim() ||
        (cell.iconType === 'empty' ? '' : getDefaultWindowsTarget(cell.builtinIcon));
      const pngB64 = iconPngMap[cell.id] || '';
      const scale = Number(cell.iconScale || 0.96).toFixed(2);
      return `    [PSCustomObject]@{ id = '${escapePsSingle(cell.id)}'; q = ${cell.q}; r = ${cell.r}; label = '${escapePsSingle(cell.label)}'; target = '${escapePsSingle(target)}'; isEmpty = $${cell.iconType === 'empty' ? 'true' : 'false'}; iconScale = ${scale}; iconB64 = '${pngB64}'; stashedPath = ''; originalPath = '' }`;
    })
    .join(',\n');

  return `# ==============================================================================
# HexDesk - Native Windows 10/11 Honeycomb Launcher & Transparent Taskbar App
# Features:
#   - Drag any hexagon freely to magnetically snap & stitch onto the honeycomb
#   - Drag any desktop icon / .lnk / .exe / folder onto center hub to auto-add
#   - Right-click any honeycomb cell -> "释放" to restore to desktop & remove
#   - Auto-Hide Taskbar safe (never blocks Windows Auto-Hide) + 1-click repair
#   - Built-in Control Center window + System Tray icon + auto-save
# ==============================================================================

# Cleanly terminate any previously running old HexDesk instance so old timers cannot lock taskbar
try {
    Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -like '*HexDesk_App.ps1*' } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
} catch {}

Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

# --- Win32, DWM, AppBar Auto-Hide Check & Shell Icon Extraction API ---
Add-Type -ReferencedAssemblies @('System.Drawing') @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class HexDeskWin32 {
    [StructLayout(LayoutKind.Sequential)]
    public struct AccentPolicy {
        public int AccentState;
        public int AccentFlags;
        public uint GradientColor;
        public int AnimationId;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct WindowCompositionAttributeData {
        public int Attribute;
        public IntPtr Data;
        public int SizeOfData;
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct SHFILEINFO {
        public IntPtr hIcon;
        public int iIcon;
        public uint dwAttributes;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)]
        public string szDisplayName;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 80)]
        public string szTypeName;
    }

    [DllImport("user32.dll", SetLastError = true)]
    public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);

    [DllImport("user32.dll", SetLastError = true)]
    public static extern IntPtr FindWindowEx(IntPtr parentHandle, IntPtr childAfter, string className, string windowTitle);

    [DllImport("user32.dll")]
    public static extern int SetWindowCompositionAttribute(IntPtr hwnd, ref WindowCompositionAttributeData data);

    [DllImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool DestroyIcon(IntPtr hIcon);

    [DllImport("dwmapi.dll")]
    public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

    [StructLayout(LayoutKind.Sequential)]
    public struct RECT {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct APPBARDATA {
        public int cbSize;
        public IntPtr hWnd;
        public uint uCallbackMessage;
        public uint uEdge;
        public RECT rc;
        public IntPtr lParam;
    }

    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    public static extern IntPtr SHGetFileInfo(string pszPath, uint dwFileAttributes, ref SHFILEINFO psfi, uint cbFileInfo, uint uFlags);

    [DllImport("shell32.dll")]
    public static extern uint SHAppBarMessage(uint dwMessage, ref APPBARDATA pData);

    public static bool IsTaskbarAutoHide() {
        try {
            APPBARDATA abd = new APPBARDATA();
            abd.cbSize = Marshal.SizeOf(typeof(APPBARDATA));
            uint state = SHAppBarMessage(4u, ref abd); // ABM_GETSTATE
            return (state & 1u) != 0; // ABS_AUTOHIDE
        } catch {
            return false;
        }
    }

    public static string ExtractShellIconPngBase64(string path) {
        try {
            SHFILEINFO shfi = new SHFILEINFO();
            uint flags = 0x000000100u | 0x000000000u; // SHGFI_ICON | SHGFI_LARGEICON
            IntPtr res = SHGetFileInfo(path, 0, ref shfi, (uint)Marshal.SizeOf(shfi), flags);
            if (res != IntPtr.Zero && shfi.hIcon != IntPtr.Zero) {
                try {
                    using (Icon ico = Icon.FromHandle(shfi.hIcon))
                    using (Bitmap bmp = ico.ToBitmap())
                    using (MemoryStream ms = new MemoryStream()) {
                        bmp.Save(ms, ImageFormat.Png);
                        return Convert.ToBase64String(ms.ToArray());
                    }
                } finally {
                    DestroyIcon(shfi.hIcon);
                }
            }
        } catch {}
        return "";
    }

    private static void ApplyToHandle(IntPtr hwnd, int accentState, uint gradientColor, bool includeDwmAttr) {
        if (hwnd == IntPtr.Zero) return;

        if (includeDwmAttr) {
            if (accentState != 0) {
                int backdropNone = 1; // DWMSBT_NONE
                DwmSetWindowAttribute(hwnd, 38, ref backdropNone, sizeof(int));
                int borderNone = unchecked((int)0xFFFFFFFE); // DWMWA_COLOR_NONE
                DwmSetWindowAttribute(hwnd, 34, ref borderNone, sizeof(int));
            } else {
                int backdropAuto = 0; // DWMSBT_AUTO
                DwmSetWindowAttribute(hwnd, 38, ref backdropAuto, sizeof(int));
                int borderDefault = unchecked((int)0xFFFFFFFF);
                DwmSetWindowAttribute(hwnd, 34, ref borderDefault, sizeof(int));
            }
        }

        AccentPolicy accent = new AccentPolicy();
        accent.AccentState = accentState;
        accent.AccentFlags = (accentState == 0) ? 0 : 2;
        accent.GradientColor = (accentState == 2 && gradientColor == 0) ? 0x01000000u : gradientColor;
        accent.AnimationId = 0;

        int size = Marshal.SizeOf(accent);
        IntPtr ptr = Marshal.AllocHGlobal(size);
        try {
            Marshal.StructureToPtr(accent, ptr, false);
            WindowCompositionAttributeData data = new WindowCompositionAttributeData();
            data.Attribute = 19; // WCA_ACCENT_POLICY
            data.Data = ptr;
            data.SizeOfData = size;
            SetWindowCompositionAttribute(hwnd, ref data);
        } finally {
            Marshal.FreeHGlobal(ptr);
        }
    }

    public static void SetTaskbarStyle(int accentState, uint gradientColor, bool includeDwmAttr) {
        IntPtr mainTb = FindWindow("Shell_TrayWnd", null);
        ApplyToHandle(mainTb, accentState, gradientColor, includeDwmAttr);

        IntPtr secTb = IntPtr.Zero;
        while ((secTb = FindWindowEx(IntPtr.Zero, secTb, "Shell_SecondaryTrayWnd", null)) != IntPtr.Zero) {
            ApplyToHandle(secTb, accentState, gradientColor, includeDwmAttr);
        }
    }
}
"@

# --- Runtime Directories & Persistence ---
$Script:DataDir = Join-Path $env:APPDATA 'HexDesk'
$Script:VaultDir = Join-Path $Script:DataDir 'Vault'
$Script:StateFile = Join-Path $Script:DataDir 'cells_state.json'
if (-not (Test-Path $Script:VaultDir)) {
    New-Item -ItemType Directory -Path $Script:VaultDir -Force | Out-Null
}

# --- Runtime State ---
$Script:HexW = ${W}
$Script:HexH = ${H}
$Script:Gap = ${config.hexStyle.gap}
$Script:Dx = ${dx}
$Script:Dy = ${dy}
$Script:BorderThickness = ${config.hexStyle.borderWidth}
$Script:AnimMs = ${animMs}
$Script:StaggerMs = ${staggerMs}
$Script:AnimMode = '${config.hexStyle.collapseAnimation}'
$Script:HubTitle = '${escapePsSingle(group.title)}'
$Script:Collapsed = $${group.collapsed ? 'true' : 'false'}
$Script:ShowEmpty = $${config.hexStyle.showEmptySlots ? 'true' : 'false'}
$Script:ShowLabels = $false
$Script:StashDesktopLnk = $true
$Script:FillOpacityPct = ${fillOpacityPct}
$Script:AccentR = ${accent.r}; $Script:AccentG = ${accent.g}; $Script:AccentB = ${accent.b}
$Script:FillR = ${fill.r}; $Script:FillG = ${fill.g}; $Script:FillB = ${fill.b}
$Script:TaskbarMode = '${tbModeInitial}'
$Script:TaskbarOpacity = ${tbOpacityInitial}
$Script:TaskbarTintHex = '${tbTintHex}'
$Script:TaskbarGradientColor = [uint32]${tbAbgrInitial}
$Script:WinBuild = [System.Environment]::OSVersion.Version.Build
$Script:IsAutoHideTaskbar = [HexDeskWin32]::IsTaskbarAutoHide()
$Script:EnableNativeTbPolling = -not $Script:IsAutoHideTaskbar
$Script:IsExiting = $false
$Script:LastOriginX = $null
$Script:LastOriginY = $null

# 3 Concentric Rings of Candidate Axial Coordinates around (0, 0)
$Script:CandidateSlots = @(
    @(1,0), @(0,-1), @(1,-1), @(-1,0), @(-1,1), @(0,1),
    @(2,-1), @(2,0), @(1,1), @(-1,-1), @(-2,0), @(-2,1), @(0,-2), @(1,-2), @(2,-2), @(0,2), @(-1,2), @(-2,2),
    @(3,0), @(3,-1), @(3,-2), @(2,1), @(1,2), @(-3,0), @(-3,1), @(-3,2), @(-2,-1), @(-1,-2), @(2,-3), @(1,-3), @(0,-3), @(-1,3), @(0,3)
)

$Script:Cells = New-Object System.Collections.ArrayList
@(
${cellDefs}
) | ForEach-Object { $Script:Cells.Add($_) | Out-Null }

function Save-HexState {
    try {
        $payload = [PSCustomObject]@{
            hubTitle = $Script:HubTitle
            cells = @($Script:Cells)
        }
        $json = $payload | ConvertTo-Json -Depth 5
        [System.IO.File]::WriteAllText($Script:StateFile, $json, (New-Object System.Text.UTF8Encoding $false))
    } catch {}
}

function Load-HexStateIfExists {
    if (-not (Test-Path $Script:StateFile)) { return }
    try {
        $raw = [System.IO.File]::ReadAllText($Script:StateFile, [System.Text.Encoding]::UTF8)
        $parsed = $raw | ConvertFrom-Json
        if ($parsed -ne $null -and $parsed.cells -ne $null -and $parsed.cells.Count -gt 0) {
            if (-not [string]::IsNullOrWhiteSpace($parsed.hubTitle)) {
                $Script:HubTitle = $parsed.hubTitle
            }
            $Script:Cells.Clear()
            foreach ($item in $parsed.cells) {
                $Script:Cells.Add([PSCustomObject]@{
                    id = [string]$item.id
                    q = [int]$item.q
                    r = [int]$item.r
                    label = [string]$item.label
                    target = [string]$item.target
                    isEmpty = [bool]$item.isEmpty
                    iconScale = if ($item.iconScale) { [double]$item.iconScale } else { 0.96 }
                    iconB64 = [string]$item.iconB64
                    stashedPath = [string]$item.stashedPath
                    originalPath = [string]$item.originalPath
                }) | Out-Null
            }
        }
    } catch {}
}

# --- Helper Functions ---
function New-HexGeometry([double]$w, [double]$h, [double]$inset = 1.5) {
    $ic = [System.Globalization.CultureInfo]::InvariantCulture
    $x1 = [Math]::Round($w * 0.5, 2)
    $y1 = [Math]::Round($inset, 2)
    $x2 = [Math]::Round($w - $inset, 2)
    $y2 = [Math]::Round($h * 0.25, 2)
    $y3 = [Math]::Round($h * 0.75, 2)
    $y4 = [Math]::Round($h - $inset, 2)
    $x3 = [Math]::Round($inset, 2)
    $pathData = [string]::Format($ic, "M {0},{1} L {2},{3} L {2},{4} L {0},{5} L {6},{4} L {6},{3} Z", $x1, $y1, $x2, $y2, $y3, $y4, $x3)
    return [System.Windows.Media.Geometry]::Parse($pathData)
}

function Convert-Base64ToBitmapImage([string]$b64) {
    if ([string]::IsNullOrWhiteSpace($b64)) { return $null }
    try {
        $bytes = [Convert]::FromBase64String($b64)
        $ms = New-Object System.IO.MemoryStream(,$bytes)
        $bmp = New-Object System.Windows.Media.Imaging.BitmapImage
        $bmp.BeginInit()
        $bmp.CacheOption = [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
        $bmp.StreamSource = $ms
        $bmp.EndInit()
        $bmp.Freeze()
        $ms.Dispose()
        return $bmp
    } catch {
        return $null
    }
}

function Convert-FileToPngBase64([string]$filePath) {
    if ([string]::IsNullOrWhiteSpace($filePath)) { return '' }
    try {
        $ext = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
        if ($ext -in @('.png', '.jpg', '.jpeg', '.bmp', '.gif')) {
            $img = [System.Drawing.Image]::FromFile($filePath)
            $resized = New-Object System.Drawing.Bitmap(96, 96)
            $g = [System.Drawing.Graphics]::FromImage($resized)
            $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $g.Clear([System.Drawing.Color]::Transparent)
            $scale = [Math]::Min(96.0 / $img.Width, 96.0 / $img.Height)
            $nw = [int]($img.Width * $scale)
            $nh = [int]($img.Height * $scale)
            $g.DrawImage($img, [int]((96 - $nw) / 2), [int]((96 - $nh) / 2), $nw, $nh)
            $ms = New-Object System.IO.MemoryStream
            $resized.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
            $b64 = [Convert]::ToBase64String($ms.ToArray())
            $g.Dispose(); $resized.Dispose(); $img.Dispose(); $ms.Dispose()
            return $b64
        }
        $shellB64 = [HexDeskWin32]::ExtractShellIconPngBase64($filePath)
        if (-not [string]::IsNullOrWhiteSpace($shellB64)) { return $shellB64 }

        $ico = [System.Drawing.Icon]::ExtractAssociatedIcon($filePath)
        if ($ico -ne $null) {
            $bmp = $ico.ToBitmap()
            $ms = New-Object System.IO.MemoryStream
            $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
            $b64 = [Convert]::ToBase64String($ms.ToArray())
            $ms.Dispose(); $bmp.Dispose(); $ico.Dispose()
            return $b64
        }
    } catch {}
    return ''
}

function Get-AccentColor([byte]$alpha = 255) {
    return [System.Windows.Media.Color]::FromArgb($alpha, [byte]$Script:AccentR, [byte]$Script:AccentG, [byte]$Script:AccentB)
}

function Get-FillColor([int]$bonusAlpha = 0) {
    $a = [Math]::Min(245, [Math]::Max(10, [int]([Math]::Round(($Script:FillOpacityPct / 100.0) * 255)) + $bonusAlpha))
    return [System.Windows.Media.Color]::FromArgb([byte]$a, [byte]$Script:FillR, [byte]$Script:FillG, [byte]$Script:FillB)
}

function Get-TaskbarAccentCode([string]$mode) {
    switch ($mode) {
        'clear'    { return 2 }
        'blur'     { return 3 }
        'acrylic'  { return 4 }
        'floating' { return 4 }
        default    { return 0 }
    }
}

function Update-TranslucentTbConfigIfPresent {
    $accentName = switch ($Script:TaskbarMode) {
        'clear'    { 'clear' }
        'blur'     { 'blur' }
        'acrylic'  { 'acrylic' }
        'floating' { 'acrylic' }
        default    { 'normal' }
    }
    $alphaHex = ('{0:X2}' -f [int]([Math]::Round(($Script:TaskbarOpacity / 100.0) * 255)))
    $cleanTint = ($Script:TaskbarTintHex -replace '#','').PadRight(6,'0').Substring(0,6).ToUpper()
    $tbColor = if ($Script:TaskbarMode -eq 'clear') { '#00000000' } else { "#$cleanTint$alphaHex" }

    $json = @"
{
  "desktop_appearance": { "accent": "$accentName", "color": "$tbColor", "show_peek": true, "show_line": false },
  "visible_window_appearance": { "enabled": true, "accent": "$accentName", "color": "$tbColor", "show_peek": true, "show_line": false },
  "maximized_window_appearance": { "enabled": true, "accent": "$accentName", "color": "$tbColor", "show_peek": true, "show_line": false }
}
"@
    $candidates = @(
        (Join-Path $env:LOCALAPPDATA 'Packages\\28017CharlesMilette.TranslucentTB_v826wp6bftszj\\LocalState\\settings.json'),
        (Join-Path $env:APPDATA 'TranslucentTB\\settings.json')
    )
    foreach ($p in $candidates) {
        $dir = Split-Path $p -Parent
        if (Test-Path $dir) {
            try { [System.IO.File]::WriteAllText($p, $json, (New-Object System.Text.UTF8Encoding $false)) } catch {}
        }
    }
}

function Apply-TaskbarNow([bool]$userTriggered = $true) {
    $code = Get-TaskbarAccentCode $Script:TaskbarMode
    if ($Script:TaskbarMode -eq 'clear') {
        $Script:TaskbarGradientColor = [uint32]0x01000000
    } else {
        $a = [Math]::Max(2, [int]([Math]::Round(($Script:TaskbarOpacity / 100.0) * 255)))
        $clean = ($Script:TaskbarTintHex -replace '#','').PadRight(6,'0').Substring(0,6)
        $r = [byte][Convert]::ToInt32($clean.Substring(0,2), 16)
        $g = [byte][Convert]::ToInt32($clean.Substring(2,2), 16)
        $b = [byte][Convert]::ToInt32($clean.Substring(4,2), 16)
        $Script:TaskbarGradientColor = [System.BitConverter]::ToUInt32([byte[]]@($r, $g, $b, [byte]$a), 0)
    }
    Update-TranslucentTbConfigIfPresent

    # Auto-Hide Protection: never touch Shell_TrayWnd via DWM when Windows Auto-Hide is active
    # (calling DwmSetWindowAttribute on Shell_TrayWnd locks the auto-hide taskbar open on Windows 10/11)
    $Script:IsAutoHideTaskbar = [HexDeskWin32]::IsTaskbarAutoHide()
    $ttbRunning = Get-Process -Name 'TranslucentTB' -ErrorAction SilentlyContinue
    if ($code -eq 0) {
        [HexDeskWin32]::SetTaskbarStyle(0, 0, $true)
    } elseif ($ttbRunning) {
        # TranslucentTB natively handles transparency AND respects Windows Auto-Hide
        return
    } elseif (-not $Script:IsAutoHideTaskbar) {
        [HexDeskWin32]::SetTaskbarStyle($code, $Script:TaskbarGradientColor, $true)
    } elseif ($userTriggered) {
        # Auto-Hide is ON and user explicitly clicked a mode button: apply lightweight AccentPolicy only (no DWM attr / no timer polling)
        [HexDeskWin32]::SetTaskbarStyle($code, $Script:TaskbarGradientColor, $false)
    }
}

function Repair-AutoHideTaskbar {
    $Script:TaskbarMode = 'normal'
    $Script:EnableNativeTbPolling = $false
    if ($TbTimer -ne $null) { $TbTimer.Stop() }
    [HexDeskWin32]::SetTaskbarStyle(0, 0, $true)
    Update-TranslucentTbConfigIfPresent
    try {
        Stop-Process -Name 'explorer' -Force -ErrorAction SilentlyContinue
        Start-Sleep -Milliseconds 650
        if (-not (Get-Process -Name 'explorer' -ErrorAction SilentlyContinue)) {
            Start-Process 'explorer.exe'
        }
    } catch {}
    if ($TxtWin11Hint -ne $null) {
        $TxtWin11Hint.Text = "已完成修复！已停止原生轮询并重置任务栏，系统「自动隐藏任务栏」已恢复正常。如需自动隐藏下保持透明，请使用下方 TranslucentTB 引擎。"
    }
}

function Convert-PixelToAxialRounded([double]$px, [double]$py) {
    $rf = $py / [double]$Script:Dy
    $qf = ($px / [double]$Script:Dx) - 0.5 * $rf
    $xc = $qf
    $zc = $rf
    $yc = -$xc - $zc

    $rx = [Math]::Round($xc)
    $ry = [Math]::Round($yc)
    $rz = [Math]::Round($zc)

    $xd = [Math]::Abs($rx - $xc)
    $yd = [Math]::Abs($ry - $yc)
    $zd = [Math]::Abs($rz - $zc)

    if ($xd -gt $yd -and $xd -gt $zd) {
        $rx = -$ry - $rz
    } elseif ($yd -gt $zd) {
        $ry = -$rx - $rz
    } else {
        $rz = -$rx - $ry
    }
    return @([int]$rx, [int]$rz)
}

function Move-HexCellToCoord($cell, [int]$targetQ, [int]$targetR) {
    if ($targetQ -eq 0 -and $targetR -eq 0) { return $false }
    if ([int]$cell.q -eq $targetQ -and [int]$cell.r -eq $targetR) { return $false }
    $occupant = $null
    foreach ($other in $Script:Cells) {
        if ($other -ne $cell -and [int]$other.q -eq $targetQ -and [int]$other.r -eq $targetR) {
            $occupant = $other
            break
        }
    }
    $oldQ = [int]$cell.q
    $oldR = [int]$cell.r
    $cell.q = $targetQ
    $cell.r = $targetR
    if ($occupant -ne $null) {
        $occupant.q = $oldQ
        $occupant.r = $oldR
    }
    return $true
}

function Get-WindowDpiScale {
    try {
        $dpi = [System.Windows.Media.VisualTreeHelper]::GetDpi($Window)
        if ($dpi.DpiScaleX -gt 0 -and $dpi.DpiScaleY -gt 0) {
            return @([double]$dpi.DpiScaleX, [double]$dpi.DpiScaleY)
        }
    } catch {}
    return @(1.0, 1.0)
}

function Start-AppTarget([string]$target) {
    if ([string]::IsNullOrWhiteSpace($target)) { return }
    try {
        if ($target -match '^explorer\\.exe\\s+(.+)$') {
            Start-Process 'explorer.exe' -ArgumentList $Matches[1]
        } else {
            Start-Process $target
        }
    } catch {
        [System.Windows.MessageBox]::Show("无法启动目标：$target\`n请在「控制中心」中点击「选程序」重新指定本机路径。", "HexDesk 提示")
    }
}

function Restore-CellToDesktop($cell, [bool]$createShortcutIfNotStashed = $true) {
    $desktopDir = [Environment]::GetFolderPath('Desktop')
    # 1. If this shortcut was moved from Desktop into Vault, move exact original file back!
    if (-not [string]::IsNullOrWhiteSpace($cell.stashedPath) -and (Test-Path $cell.stashedPath)) {
        $dest = if (-not [string]::IsNullOrWhiteSpace($cell.originalPath)) { $cell.originalPath } else { Join-Path $desktopDir (Split-Path $cell.stashedPath -Leaf) }
        if (Test-Path $dest) {
            $base = [System.IO.Path]::GetFileNameWithoutExtension($dest)
            $ext = [System.IO.Path]::GetExtension($dest)
            $dest = Join-Path $desktopDir "$($base)_restored$ext"
        }
        try {
            Move-Item -LiteralPath $cell.stashedPath -Destination $dest -Force
            return $true
        } catch {}
    }

    # 2. Otherwise optionally create a .lnk shortcut back onto the Windows Desktop
    if ($createShortcutIfNotStashed -and (-not $cell.isEmpty) -and (-not [string]::IsNullOrWhiteSpace($cell.target))) {
        try {
            $safeName = ($cell.label -replace '[\\\\/:*?"<>|]', '_').Trim()
            if ([string]::IsNullOrWhiteSpace($safeName)) { $safeName = 'HexDesk_App' }
            $lnkPath = Join-Path $desktopDir "$safeName.lnk"
            if (-not (Test-Path $lnkPath)) {
                $wsh = New-Object -ComObject WScript.Shell
                $sc = $wsh.CreateShortcut($lnkPath)
                if ($cell.target -match '^explorer\\.exe\\s+(.+)$') {
                    $sc.TargetPath = 'explorer.exe'
                    $sc.Arguments = $Matches[1]
                } else {
                    $sc.TargetPath = $cell.target
                }
                $sc.Save()
            }
            return $true
        } catch {}
    }
    return $false
}

function Add-DroppedFilesToHoneycomb([string[]]$filePaths) {
    $desktopUser = [Environment]::GetFolderPath('Desktop').TrimEnd('\\').ToLowerInvariant()
    $desktopPublic = [Environment]::GetFolderPath('CommonDesktopDirectory').TrimEnd('\\').ToLowerInvariant()
    $addedCount = 0

    foreach ($fp in $filePaths) {
        if ([string]::IsNullOrWhiteSpace($fp) -or (-not (Test-Path -LiteralPath $fp))) { continue }

        $isDir = (Get-Item -LiteralPath $fp).PSIsContainer
        $ext = [System.IO.Path]::GetExtension($fp).ToLowerInvariant()
        $label = if ($isDir) { Split-Path $fp -Leaf } else { [System.IO.Path]::GetFileNameWithoutExtension($fp) }
        $iconB64 = Convert-FileToPngBase64 $fp
        $launchTarget = $fp
        $stashedPath = ''
        $originalPath = ''

        # If user dragged a Desktop .lnk/.url shortcut and auto-stash is enabled, safely stash it in Vault so "释放" restores it cleanly
        $parentDir = (Split-Path $fp -Parent).TrimEnd('\\').ToLowerInvariant()
        if ($Script:StashDesktopLnk -and (-not $isDir) -and ($ext -in @('.lnk', '.url')) -and ($parentDir -eq $desktopUser -or $parentDir -eq $desktopPublic)) {
            try {
                $uniqueName = "$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())_$(Split-Path $fp -Leaf)"
                $vaultTarget = Join-Path $Script:VaultDir $uniqueName
                Move-Item -LiteralPath $fp -Destination $vaultTarget -Force
                $stashedPath = $vaultTarget
                $originalPath = $fp
                $launchTarget = $vaultTarget
            } catch {
                $launchTarget = $fp
            }
        }

        # Fill first empty slot if available, otherwise allocate nearest free axial coordinate around center hub
        $emptyCell = $null
        foreach ($existing in $Script:Cells) {
            if ($existing.isEmpty) { $emptyCell = $existing; break }
        }

        if ($emptyCell -ne $null) {
            $emptyCell.label = $label
            $emptyCell.target = $launchTarget
            $emptyCell.isEmpty = $false
            $emptyCell.iconB64 = $iconB64
            $emptyCell.iconScale = 0.96
            $emptyCell.stashedPath = $stashedPath
            $emptyCell.originalPath = $originalPath
            $addedCount++
        } else {
            $occupied = @{}
            foreach ($existing in $Script:Cells) { $occupied["$($existing.q),$($existing.r)"] = $true }
            $nextCoord = $null
            foreach ($cand in $Script:CandidateSlots) {
                $key = "$($cand[0]),$($cand[1])"
                if (-not $occupied.ContainsKey($key)) {
                    $nextCoord = $cand
                    break
                }
            }
            if ($nextCoord -ne $null) {
                $newCell = [PSCustomObject]@{
                    id = "cell_$([Guid]::NewGuid().ToString('N').Substring(0,8))"
                    q = [int]$nextCoord[0]
                    r = [int]$nextCoord[1]
                    label = $label
                    target = $launchTarget
                    isEmpty = $false
                    iconScale = 0.96
                    iconB64 = $iconB64
                    stashedPath = $stashedPath
                    originalPath = $originalPath
                }
                $Script:Cells.Add($newCell) | Out-Null
                $addedCount++
            }
        }
    }

    if ($addedCount -gt 0) {
        $Script:Collapsed = $false
        Build-HoneycombUI
        Refresh-CellDropdown
        Sync-SelectedCellInputs
        Save-HexState
    }
}

function Release-CellFromHoneycomb($cell, [bool]$removeHexagon = $true, [bool]$createDesktopShortcut = $true) {
    Restore-CellToDesktop $cell $createDesktopShortcut | Out-Null
    if ($removeHexagon) {
        $Script:Cells.Remove($cell) | Out-Null
    } else {
        $cell.isEmpty = $true
        $cell.label = '空位'
        $cell.target = ''
        $cell.iconB64 = ''
        $cell.stashedPath = ''
        $cell.originalPath = ''
    }
    Build-HoneycombUI
    Refresh-CellDropdown
    Sync-SelectedCellInputs
    Save-HexState
}

# ==============================================================================
# 1. HONEYCOMB DESKTOP OVERLAY WINDOW
# ==============================================================================
$Window = New-Object System.Windows.Window
$Window.Title = "HexDesk 蜂窝桌面"
$Window.WindowStyle = [System.Windows.WindowStyle]::None
$Window.AllowsTransparency = $true
$Window.Background = [System.Windows.Media.Brushes]::Transparent
$Window.ShowInTaskbar = $false
$Window.Topmost = $false
$Window.ResizeMode = [System.Windows.ResizeMode]::NoResize
$Window.AllowDrop = $true
$Window.Left = 140
$Window.Top = 160

$Canvas = New-Object System.Windows.Controls.Canvas
$Window.Content = $Canvas

$Script:ChildVisuals = New-Object System.Collections.ArrayList
$Script:HubGrid = $null
$Script:MouseDownScreen = $null
$Script:WinStartLeft = 0
$Script:WinStartTop = 0
$Script:IsDraggingHub = $false

function Build-HoneycombUI {
    $Canvas.Children.Clear()
    $Script:ChildVisuals.Clear()

    $W = [double]$Script:HexW
    $H = [Math]::Round($W * (2.0 / [Math]::Sqrt(3.0)), 2)
    $Script:HexH = $H
    $Script:Dx = $W + $Script:Gap
    $Script:Dy = [Math]::Round(0.75 * $H + $Script:Gap * ([Math]::Sqrt(3.0) / 2.0), 2)

    $visible = @($Script:Cells | Where-Object { (-not $_.isEmpty) -or $Script:ShowEmpty })

    $MinX = -($W / 2); $MaxX = ($W / 2)
    $MinY = -($H / 2); $MaxY = ($H / 2)
    foreach ($c in $visible) {
        $ox = $Script:Dx * ($c.q + $c.r * 0.5)
        $oy = $Script:Dy * $c.r
        if (($ox - $W / 2) -lt $MinX) { $MinX = $ox - $W / 2 }
        if (($ox + $W / 2) -gt $MaxX) { $MaxX = $ox + $W / 2 }
        if (($oy - $H / 2) -lt $MinY) { $MinY = $oy - $H / 2 }
        if (($oy + $H / 2) -gt $MaxY) { $MaxY = $oy + $H / 2 }
    }

    # Generous transparent drag margin so any hexagon can be dragged outward to stitch onto new slots
    $Pad = [Math]::Max(136, [int][Math]::Round($W * 1.45))
    $CanvasW = ($MaxX - $MinX) + $Pad * 2
    $CanvasH = ($MaxY - $MinY) + $Pad * 2
    $OriginX = -$MinX + $Pad
    $OriginY = -$MinY + $Pad

    # Keep the center hub anchored at the exact same screen pixel when hexagons are added, moved, or released!
    if ($Script:LastOriginX -ne $null -and $Script:LastOriginY -ne $null) {
        $Window.Left = $Window.Left + ($Script:LastOriginX - $OriginX)
        $Window.Top = $Window.Top + ($Script:LastOriginY - $OriginY)
    }
    $Script:LastOriginX = $OriginX
    $Script:LastOriginY = $OriginY

    $Window.Width = $CanvasW
    $Window.Height = $CanvasH
    $Canvas.Width = $CanvasW
    $Canvas.Height = $CanvasH

    $outerGeom = New-HexGeometry $W $H 1.5
    $accentCol = Get-AccentColor 255
    $accentSoft = Get-AccentColor 210
    $fillCol = Get-FillColor 0
    $hubFillCol = Get-FillColor 24

    # Magnetic Snap Preview Ghost Hexagon (shown while dragging any individual hexagon)
    $SnapGhostPath = New-Object System.Windows.Shapes.Path
    $SnapGhostPath.Data = $outerGeom
    $SnapGhostPath.Width = $W
    $SnapGhostPath.Height = $H
    $SnapGhostPath.Fill = New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(46, 56, 189, 248))
    $SnapGhostPath.Stroke = New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(235, 56, 189, 248))
    $SnapGhostPath.StrokeThickness = 2.4
    $ghostDash = New-Object System.Windows.Media.DoubleCollection
    $ghostDash.Add(4); $ghostDash.Add(3)
    $SnapGhostPath.StrokeDashArray = $ghostDash
    $SnapGhostPath.IsHitTestVisible = $false
    $SnapGhostPath.Visibility = [System.Windows.Visibility]::Collapsed
    $SnapGhostTr = New-Object System.Windows.Media.TranslateTransform(0, 0)
    $SnapGhostPath.RenderTransform = $SnapGhostTr
    [System.Windows.Controls.Canvas]::SetLeft($SnapGhostPath, $OriginX - $W / 2)
    [System.Windows.Controls.Canvas]::SetTop($SnapGhostPath, $OriginY - $H / 2)
    [System.Windows.Controls.Panel]::SetZIndex($SnapGhostPath, 35)
    $Canvas.Children.Add($SnapGhostPath) | Out-Null

    $ordered = $visible | Sort-Object { [Math]::Sqrt([Math]::Pow($_.q + $_.r * 0.5, 2) + [Math]::Pow($_.r, 2)) }

    $idx = 0
    foreach ($c in $ordered) {
        $ox = $Script:Dx * ($c.q + $c.r * 0.5)
        $oy = $Script:Dy * $c.r

        $grid = New-Object System.Windows.Controls.Grid
        $grid.Width = $W
        $grid.Height = $H
        $grid.Cursor = [System.Windows.Input.Cursors]::Hand
        $grid.ToolTip = if ($c.isEmpty) { "空蜂窝格 · 按住拖动可自由拼接 · 右键可删除或编辑" } else { "$($c.label) · 左键启动 · 按住拖动可自由拼接 · 右键可释放" }
        [System.Windows.Controls.Canvas]::SetLeft($grid, $OriginX - $W / 2)
        [System.Windows.Controls.Canvas]::SetTop($grid, $OriginY - $H / 2)

        $tg = New-Object System.Windows.Media.TransformGroup
        $sc = New-Object System.Windows.Media.ScaleTransform(1, 1, $W / 2, $H / 2)
        $rot = New-Object System.Windows.Media.RotateTransform(0, $W / 2, $H / 2)
        $hoverTr = New-Object System.Windows.Media.TranslateTransform(0, 0)
        $tr = New-Object System.Windows.Media.TranslateTransform($ox, $oy)
        $tg.Children.Add($sc)
        $tg.Children.Add($rot)
        $tg.Children.Add($hoverTr)
        $tg.Children.Add($tr)
        $grid.RenderTransform = $tg

        if ($Script:Collapsed) {
            $tr.X = 0; $tr.Y = 0
            $sc.ScaleX = 0.22; $sc.ScaleY = 0.22
            $grid.Opacity = 0
            $grid.IsHitTestVisible = $false
        }

        $hexPath = New-Object System.Windows.Shapes.Path
        $hexPath.Data = $outerGeom
        $hexPath.Fill = New-Object System.Windows.Media.SolidColorBrush($fillCol)
        $hexPath.Stroke = New-Object System.Windows.Media.SolidColorBrush($accentSoft)
        $hexPath.StrokeThickness = $Script:BorderThickness
        $cellGlow = New-Object System.Windows.Media.Effects.DropShadowEffect
        $cellGlow.Color = $accentCol
        $cellGlow.BlurRadius = 16
        $cellGlow.ShadowDepth = 0
        $cellGlow.Opacity = 0
        $hexPath.Effect = $cellGlow
        $grid.Children.Add($hexPath) | Out-Null

        # Flowing Neon Border Sweep Path (animated while mouse stays on hexagon)
        $sweepPath = New-Object System.Windows.Shapes.Path
        $sweepPath.Data = $outerGeom
        $sweepPath.Fill = [System.Windows.Media.Brushes]::Transparent
        $sweepPath.Stroke = [System.Windows.Media.Brushes]::White
        $sweepPath.StrokeThickness = $Script:BorderThickness + 1.2
        $sweepPath.StrokeStartLineCap = [System.Windows.Media.PenLineCap]::Round
        $sweepPath.StrokeEndLineCap = [System.Windows.Media.PenLineCap]::Round
        $sweepDash = New-Object System.Windows.Media.DoubleCollection
        $sweepDash.Add(14); $sweepDash.Add(95)
        $sweepPath.StrokeDashArray = $sweepDash
        $sweepPath.Opacity = 0
        $sweepPath.IsHitTestVisible = $false
        $grid.Children.Add($sweepPath) | Out-Null

        if (-not $c.isEmpty) {
            $stack = New-Object System.Windows.Controls.StackPanel
            $stack.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
            $stack.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Center
            $stack.IsHitTestVisible = $false

            $bmp = Convert-Base64ToBitmapImage $c.iconB64
            if ($bmp -ne $null) {
                $img = New-Object System.Windows.Controls.Image
                $img.Source = $bmp
                $iconSize = [Math]::Round($W * 0.54 * [double]$c.iconScale)
                $img.Width = $iconSize
                $img.Height = $iconSize
                [System.Windows.Media.RenderOptions]::SetBitmapScalingMode($img, [System.Windows.Media.BitmapScalingMode]::HighQuality)
                $stack.Children.Add($img) | Out-Null
            } else {
                $fallbackTxt = New-Object System.Windows.Controls.TextBlock
                $fallbackTxt.Text = if ($c.label.Length -gt 2) { $c.label.Substring(0,2) } else { $c.label }
                $fallbackTxt.FontSize = 18
                $fallbackTxt.FontWeight = [System.Windows.FontWeights]::SemiBold
                $fallbackTxt.Foreground = [System.Windows.Media.Brushes]::White
                $fallbackTxt.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Center
                $stack.Children.Add($fallbackTxt) | Out-Null
            }

            if ($Script:ShowLabels) {
                $lbl = New-Object System.Windows.Controls.TextBlock
                $lbl.Text = $c.label
                $lbl.FontSize = 10
                $lbl.Margin = New-Object System.Windows.Thickness(0, 2, 0, 0)
                $lbl.Foreground = [System.Windows.Media.Brushes]::White
                $lbl.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Center
                $stack.Children.Add($lbl) | Out-Null
            }

            $grid.Children.Add($stack) | Out-Null
        }

        $cellRef = $c
        $gridRef = $grid
        $pathRef = $hexPath
        $sweepRef = $sweepPath
        $glowRef = $cellGlow
        $scRef = $sc
        $hoverTrRef = $hoverTr
        $trRef = $tr
        $ghostRef = $SnapGhostPath
        $ghostTrRef = $SnapGhostTr
        $dragState = @{ Down = $null; StartX = $ox; StartY = $oy; Dragging = $false; SnapQ = [int]$c.q; SnapR = [int]$c.r }

        # Right-Click ContextMenu for EVERY Honeycomb Cell ("释放" / "编辑" / "删除")
        $cellMenu = New-Object System.Windows.Controls.ContextMenu
        if (-not $c.isEmpty) {
            $miRelease = New-Object System.Windows.Controls.MenuItem
            $miRelease.Header = "释放（还原到桌面并移除此蜂窝）"
            $miRelease.Add_Click({ Release-CellFromHoneycomb $cellRef $true $true }.GetNewClosure())
            $cellMenu.Items.Add($miRelease) | Out-Null

            $miReleaseClear = New-Object System.Windows.Controls.MenuItem
            $miReleaseClear.Header = "释放并保留空蜂窝格"
            $miReleaseClear.Add_Click({ Release-CellFromHoneycomb $cellRef $false $true }.GetNewClosure())
            $cellMenu.Items.Add($miReleaseClear) | Out-Null

            $miRemoveOnly = New-Object System.Windows.Controls.MenuItem
            $miRemoveOnly.Header = "仅移除此蜂窝格"
            $miRemoveOnly.Add_Click({ Release-CellFromHoneycomb $cellRef $true $false }.GetNewClosure())
            $cellMenu.Items.Add($miRemoveOnly) | Out-Null

            $cellMenu.Items.Add((New-Object System.Windows.Controls.Separator)) | Out-Null

            $miEdit = New-Object System.Windows.Controls.MenuItem
            $miEdit.Header = "自定义此格图标与路径"
            $miEdit.Add_Click({
                $idxInList = $Script:Cells.IndexOf($cellRef)
                if ($idxInList -ge 0) { $CmbCells.SelectedIndex = $idxInList }
                Show-ControlWindow
            }.GetNewClosure())
            $cellMenu.Items.Add($miEdit) | Out-Null

            $miFolder = New-Object System.Windows.Controls.MenuItem
            $miFolder.Header = "打开所在位置"
            $miFolder.Add_Click({
                if (-not [string]::IsNullOrWhiteSpace($cellRef.target) -and (Test-Path -LiteralPath $cellRef.target)) {
                    Start-Process 'explorer.exe' -ArgumentList "/select,\`"$($cellRef.target)\`""
                }
            }.GetNewClosure())
            $cellMenu.Items.Add($miFolder) | Out-Null
        } else {
            $miEditEmpty = New-Object System.Windows.Controls.MenuItem
            $miEditEmpty.Header = "为此空位添加程序"
            $miEditEmpty.Add_Click({
                $idxInList = $Script:Cells.IndexOf($cellRef)
                if ($idxInList -ge 0) { $CmbCells.SelectedIndex = $idxInList }
                Show-ControlWindow
            }.GetNewClosure())
            $cellMenu.Items.Add($miEditEmpty) | Out-Null

            $miDelEmpty = New-Object System.Windows.Controls.MenuItem
            $miDelEmpty.Header = "删除此空蜂窝格"
            $miDelEmpty.Add_Click({ Release-CellFromHoneycomb $cellRef $true $false }.GetNewClosure())
            $cellMenu.Items.Add($miDelEmpty) | Out-Null
        }
        $grid.ContextMenu = $cellMenu

        # Continuous Smooth Hover-Stay Animations (Float + Breathing Scale + Neon Edge Sweep)
        $grid.Add_MouseEnter({
            if ($dragState.Dragging) { return }
            $pathRef.Stroke = New-Object System.Windows.Media.SolidColorBrush((Get-AccentColor 255))
            $pathRef.StrokeThickness = $Script:BorderThickness + 1.2
            $pathRef.Fill = New-Object System.Windows.Media.SolidColorBrush((Get-FillColor 34))
            [System.Windows.Controls.Panel]::SetZIndex($gridRef, 40)

            $sine = New-Object System.Windows.Media.Animation.SineEase
            $sine.EasingMode = [System.Windows.Media.Animation.EasingMode]::EaseInOut

            # Continuous breathing scale
            $aScale = New-Object System.Windows.Media.Animation.DoubleAnimation(1.05, 1.10, (New-Object System.Windows.Duration([System.TimeSpan]::FromMilliseconds(760))))
            $aScale.AutoReverse = $true
            $aScale.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
            $aScale.EasingFunction = $sine
            $scRef.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleXProperty, $aScale)
            $scRef.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleYProperty, $aScale)

            # Continuous gentle levitation
            $aFloat = New-Object System.Windows.Media.Animation.DoubleAnimation(-2.0, -6.5, (New-Object System.Windows.Duration([System.TimeSpan]::FromMilliseconds(880))))
            $aFloat.AutoReverse = $true
            $aFloat.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
            $aFloat.EasingFunction = $sine
            $hoverTrRef.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, $aFloat)

            # Pulsing outer glow
            $aGlow = New-Object System.Windows.Media.Animation.DoubleAnimation(0.55, 0.95, (New-Object System.Windows.Duration([System.TimeSpan]::FromMilliseconds(760))))
            $aGlow.AutoReverse = $true
            $aGlow.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
            $glowRef.BeginAnimation([System.Windows.Media.Effects.DropShadowEffect]::OpacityProperty, $aGlow)

            # Flowing neon light beam around 6 edges
            $sweepRef.Opacity = 0.92
            $aSweep = New-Object System.Windows.Media.Animation.DoubleAnimation(0.0, -109.0, (New-Object System.Windows.Duration([System.TimeSpan]::FromMilliseconds(1250))))
            $aSweep.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
            $sweepRef.BeginAnimation([System.Windows.Shapes.Shape]::StrokeDashOffsetProperty, $aSweep)
        }.GetNewClosure())

        $grid.Add_MouseLeave({
            if ($dragState.Dragging) { return }
            $pathRef.Stroke = New-Object System.Windows.Media.SolidColorBrush((Get-AccentColor 210))
            $pathRef.StrokeThickness = $Script:BorderThickness
            $pathRef.Fill = New-Object System.Windows.Media.SolidColorBrush((Get-FillColor 0))
            [System.Windows.Controls.Panel]::SetZIndex($gridRef, 10)

            $backDur = New-Object System.Windows.Duration([System.TimeSpan]::FromMilliseconds(180))
            $aResetSc = New-Object System.Windows.Media.Animation.DoubleAnimation(1.0, $backDur)
            $scRef.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleXProperty, $aResetSc)
            $scRef.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleYProperty, $aResetSc)

            $aResetY = New-Object System.Windows.Media.Animation.DoubleAnimation(0.0, $backDur)
            $hoverTrRef.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, $aResetY)

            $aResetGlow = New-Object System.Windows.Media.Animation.DoubleAnimation(0.0, $backDur)
            $glowRef.BeginAnimation([System.Windows.Media.Effects.DropShadowEffect]::OpacityProperty, $aResetGlow)

            $sweepRef.BeginAnimation([System.Windows.Shapes.Shape]::StrokeDashOffsetProperty, $null)
            $sweepRef.Opacity = 0
        }.GetNewClosure())

        # Free Drag-and-Snap Stitching vs Click-to-Launch on EVERY Individual Hexagon
        $grid.Add_PreviewMouseLeftButtonDown({
            param($s, $e)
            $dragState.Down = [System.Windows.Forms.Control]::MousePosition
            $dragState.StartX = $Script:Dx * ($cellRef.q + $cellRef.r * 0.5)
            $dragState.StartY = $Script:Dy * $cellRef.r
            $dragState.Dragging = $false
            $dragState.SnapQ = [int]$cellRef.q
            $dragState.SnapR = [int]$cellRef.r
            $s.CaptureMouse() | Out-Null
            $e.Handled = $true
        }.GetNewClosure())

        $grid.Add_PreviewMouseMove({
            param($s, $e)
            if ($s.IsMouseCaptured -and $dragState.Down -ne $null) {
                $cur = [System.Windows.Forms.Control]::MousePosition
                $dpi = Get-WindowDpiScale
                $mx = ($cur.X - $dragState.Down.X) / $dpi[0]
                $my = ($cur.Y - $dragState.Down.Y) / $dpi[1]

                if ((-not $dragState.Dragging) -and ([Math]::Sqrt($mx * $mx + $my * $my) -gt 6)) {
                    $dragState.Dragging = $true
                    $gridRef.Cursor = [System.Windows.Input.Cursors]::SizeAll
                    [System.Windows.Controls.Panel]::SetZIndex($gridRef, 90)

                    # Pause hover animations while dragging so position tracks cursor cleanly
                    $trRef.BeginAnimation([System.Windows.Media.TranslateTransform]::XProperty, $null)
                    $trRef.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, $null)
                    $hoverTrRef.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, $null)
                    $hoverTrRef.Y = 0
                    $scRef.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleXProperty, $null)
                    $scRef.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleYProperty, $null)
                    $scRef.ScaleX = 1.08
                    $scRef.ScaleY = 1.08
                    $pathRef.Stroke = New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(255, 56, 189, 248))
                    $pathRef.StrokeThickness = $Script:BorderThickness + 1.6
                }

                if ($dragState.Dragging) {
                    $nx = $dragState.StartX + $mx
                    $ny = $dragState.StartY + $my
                    $trRef.X = $nx
                    $trRef.Y = $ny

                    $snapped = Convert-PixelToAxialRounded $nx $ny
                    $sq = $snapped[0]
                    $sr = $snapped[1]
                    $dragState.SnapQ = $sq
                    $dragState.SnapR = $sr

                    if ($sq -eq 0 -and $sr -eq 0) {
                        $ghostRef.Visibility = [System.Windows.Visibility]::Collapsed
                    } else {
                        $ghostTrRef.X = $Script:Dx * ($sq + $sr * 0.5)
                        $ghostTrRef.Y = $Script:Dy * $sr
                        $ghostRef.Visibility = [System.Windows.Visibility]::Visible
                    }
                }
            }
        }.GetNewClosure())

        $grid.Add_PreviewMouseLeftButtonUp({
            param($s, $e)
            if ($s.IsMouseCaptured) {
                $s.ReleaseMouseCapture()
                $ghostRef.Visibility = [System.Windows.Visibility]::Collapsed
                $gridRef.Cursor = [System.Windows.Input.Cursors]::Hand

                if ($dragState.Dragging) {
                    $dragState.Dragging = $false
                    $dragState.Down = $null
                    $moved = Move-HexCellToCoord $cellRef $dragState.SnapQ $dragState.SnapR
                    if ($moved) {
                        Build-HoneycombUI
                        Refresh-CellDropdown
                        Sync-SelectedCellInputs
                        Save-HexState
                    } else {
                        $trRef.X = $dragState.StartX
                        $trRef.Y = $dragState.StartY
                        $scRef.ScaleX = 1.0
                        $scRef.ScaleY = 1.0
                        $pathRef.Stroke = New-Object System.Windows.Media.SolidColorBrush((Get-AccentColor 210))
                        $pathRef.StrokeThickness = $Script:BorderThickness
                        [System.Windows.Controls.Panel]::SetZIndex($gridRef, 10)
                    }
                } else {
                    $dragState.Down = $null
                    if (-not $cellRef.isEmpty -and -not [string]::IsNullOrWhiteSpace($cellRef.target)) {
                        Start-AppTarget $cellRef.target
                    } else {
                        $idxInList = $Script:Cells.IndexOf($cellRef)
                        if ($idxInList -ge 0) { $CmbCells.SelectedIndex = $idxInList }
                        Show-ControlWindow
                    }
                }
                $e.Handled = $true
            }
        }.GetNewClosure())

        [System.Windows.Controls.Panel]::SetZIndex($grid, 10)
        $Canvas.Children.Add($grid) | Out-Null
        $Script:ChildVisuals.Add(@{ Grid = $grid; Tr = $tr; Sc = $sc; Rot = $rot; TargetX = $ox; TargetY = $oy; Index = $idx }) | Out-Null
        $idx++
    }

    # --- Center Category Hub Hexagon (Drop Target + Click to Collapse + Drag to Move) ---
    $HubGrid = New-Object System.Windows.Controls.Grid
    $HubGrid.Width = $W
    $HubGrid.Height = $H
    $HubGrid.AllowDrop = $true
    $HubGrid.Cursor = [System.Windows.Input.Cursors]::Hand
    $HubGrid.ToolTip = "将桌面图标拖到此处自动添加蜂窝 · 左键点击收纳/展开 · 按住拖动位置 · 右键控制菜单"
    [System.Windows.Controls.Canvas]::SetLeft($HubGrid, $OriginX - $W / 2)
    [System.Windows.Controls.Canvas]::SetTop($HubGrid, $OriginY - $H / 2)
    [System.Windows.Controls.Panel]::SetZIndex($HubGrid, 60)

    $HubPath = New-Object System.Windows.Shapes.Path
    $HubPath.Data = $outerGeom
    $HubGrad = New-Object System.Windows.Media.RadialGradientBrush
    $HubGrad.GradientOrigin = New-Object System.Windows.Point(0.5, 0.85)
    $HubGrad.Center = New-Object System.Windows.Point(0.5, 0.85)
    $HubGrad.RadiusX = 0.88
    $HubGrad.RadiusY = 0.88
    $HubGrad.GradientStops.Add((New-Object System.Windows.Media.GradientStop((Get-AccentColor 185), 0.0)))
    $HubGrad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($hubFillCol, 0.72)))
    $HubPath.Fill = $HubGrad
    $HubPath.Stroke = New-Object System.Windows.Media.SolidColorBrush($accentCol)
    $HubPath.StrokeThickness = $Script:BorderThickness + 1.6

    $Glow = New-Object System.Windows.Media.Effects.DropShadowEffect
    $Glow.Color = $accentCol
    $Glow.BlurRadius = 18
    $Glow.ShadowDepth = 0
    $Glow.Opacity = 0.88
    $HubPath.Effect = $Glow
    $HubGrid.Children.Add($HubPath) | Out-Null

    # Dot-Matrix Overlay Pattern inside Hub
    $dotBrush = New-Object System.Windows.Media.DrawingBrush
    $dotBrush.TileMode = [System.Windows.Media.TileMode]::Tile
    $dotBrush.Viewport = New-Object System.Windows.Rect(0, 0, 7, 7)
    $dotBrush.ViewportUnits = [System.Windows.Media.BrushMappingMode]::Absolute
    $dotGeom = New-Object System.Windows.Media.EllipseGeometry([System.Windows.Point]::new(3.5, 3.5), 1.3, 1.3)
    $dotDraw = New-Object System.Windows.Media.GeometryDrawing((New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(55, 255, 255, 255))), $null, $dotGeom)
    $dotBrush.Drawing = $dotDraw
    $dotPath = New-Object System.Windows.Shapes.Path
    $dotPath.Data = New-HexGeometry $W $H 5
    $dotPath.Fill = $dotBrush
    $dotPath.IsHitTestVisible = $false
    $HubGrid.Children.Add($dotPath) | Out-Null

    $HubText = New-Object System.Windows.Controls.TextBlock
    $HubText.Text = $Script:HubTitle
    $HubText.FontSize = [Math]::Max(13, [Math]::Round($W * 0.165))
    $HubText.FontWeight = [System.Windows.FontWeights]::SemiBold
    $HubText.Foreground = [System.Windows.Media.Brushes]::White
    $HubText.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Center
    $HubText.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
    $HubText.TextAlignment = [System.Windows.TextAlignment]::Center
    $HubText.Margin = New-Object System.Windows.Thickness(8, 0, 8, 0)
    $HubText.TextTrimming = [System.Windows.TextTrimming]::CharacterEllipsis
    $HubText.IsHitTestVisible = $false
    $HubGrid.Children.Add($HubText) | Out-Null

    # Center Hub Hover-Stay Animation (Breathing Scale + Flowing Neon Sweep)
    $hubSc = New-Object System.Windows.Media.ScaleTransform(1, 1, $W / 2, $H / 2)
    $HubGrid.RenderTransform = $hubSc
    $hubSweep = New-Object System.Windows.Shapes.Path
    $hubSweep.Data = $outerGeom
    $hubSweep.Fill = [System.Windows.Media.Brushes]::Transparent
    $hubSweep.Stroke = [System.Windows.Media.Brushes]::White
    $hubSweep.StrokeThickness = $Script:BorderThickness + 1.8
    $hubSweep.StrokeStartLineCap = [System.Windows.Media.PenLineCap]::Round
    $hubSweep.StrokeEndLineCap = [System.Windows.Media.PenLineCap]::Round
    $hubDash = New-Object System.Windows.Media.DoubleCollection
    $hubDash.Add(16); $hubDash.Add(93)
    $hubSweep.StrokeDashArray = $hubDash
    $hubSweep.Opacity = 0
    $hubSweep.IsHitTestVisible = $false
    $HubGrid.Children.Add($hubSweep) | Out-Null

    $hubScRef = $hubSc
    $hubSweepRef = $hubSweep
    $HubGrid.Add_MouseEnter({
        $sine = New-Object System.Windows.Media.Animation.SineEase
        $sine.EasingMode = [System.Windows.Media.Animation.EasingMode]::EaseInOut
        $aHubSc = New-Object System.Windows.Media.Animation.DoubleAnimation(1.03, 1.075, (New-Object System.Windows.Duration([System.TimeSpan]::FromMilliseconds(720))))
        $aHubSc.AutoReverse = $true
        $aHubSc.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
        $aHubSc.EasingFunction = $sine
        $hubScRef.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleXProperty, $aHubSc)
        $hubScRef.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleYProperty, $aHubSc)

        $hubSweepRef.Opacity = 0.92
        $aHubSw = New-Object System.Windows.Media.Animation.DoubleAnimation(0.0, -109.0, (New-Object System.Windows.Duration([System.TimeSpan]::FromMilliseconds(1200))))
        $aHubSw.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
        $hubSweepRef.BeginAnimation([System.Windows.Shapes.Shape]::StrokeDashOffsetProperty, $aHubSw)
    }.GetNewClosure())
    $HubGrid.Add_MouseLeave({
        $backDur = New-Object System.Windows.Duration([System.TimeSpan]::FromMilliseconds(180))
        $aHubReset = New-Object System.Windows.Media.Animation.DoubleAnimation(1.0, $backDur)
        $hubScRef.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleXProperty, $aHubReset)
        $hubScRef.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleYProperty, $aHubReset)
        $hubSweepRef.BeginAnimation([System.Windows.Shapes.Shape]::StrokeDashOffsetProperty, $null)
        $hubSweepRef.Opacity = 0
    }.GetNewClosure())

    # Drag-and-Drop Files/Shortcuts onto Center Hub -> Auto-Add Honeycomb!
    $hubPathRef = $HubPath
    $hubTextRef = $HubText
    $hubGlowRef = $Glow
    $HubGrid.Add_DragEnter({
        param($s, $e)
        if ($e.Data.GetDataPresent([System.Windows.DataFormats]::FileDrop)) {
            $e.Effects = [System.Windows.DragDropEffects]::Copy
            $dropCol = [System.Windows.Media.Color]::FromArgb(255, 56, 189, 248)
            $hubPathRef.Stroke = New-Object System.Windows.Media.SolidColorBrush($dropCol)
            $hubPathRef.StrokeThickness = $Script:BorderThickness + 3
            $hubGlowRef.Color = $dropCol
            $hubTextRef.Text = "松手收纳"
            $e.Handled = $true
        }
    }.GetNewClosure())
    $HubGrid.Add_DragOver({
        param($s, $e)
        if ($e.Data.GetDataPresent([System.Windows.DataFormats]::FileDrop)) {
            $e.Effects = [System.Windows.DragDropEffects]::Copy
            $e.Handled = $true
        }
    }.GetNewClosure())
    $HubGrid.Add_DragLeave({
        param($s, $e)
        $origCol = Get-AccentColor 255
        $hubPathRef.Stroke = New-Object System.Windows.Media.SolidColorBrush($origCol)
        $hubPathRef.StrokeThickness = $Script:BorderThickness + 1.6
        $hubGlowRef.Color = $origCol
        $hubTextRef.Text = $Script:HubTitle
    }.GetNewClosure())
    $HubGrid.Add_Drop({
        param($s, $e)
        $origCol = Get-AccentColor 255
        $hubPathRef.Stroke = New-Object System.Windows.Media.SolidColorBrush($origCol)
        $hubPathRef.StrokeThickness = $Script:BorderThickness + 1.6
        $hubGlowRef.Color = $origCol
        $hubTextRef.Text = $Script:HubTitle
        if ($e.Data.GetDataPresent([System.Windows.DataFormats]::FileDrop)) {
            $dropped = $e.Data.GetData([System.Windows.DataFormats]::FileDrop)
            if ($dropped -ne $null -and $dropped.Length -gt 0) {
                Add-DroppedFilesToHoneycomb $dropped
            }
            $e.Handled = $true
        }
    }.GetNewClosure())

    # Click vs Drag on Center Hub
    $HubGrid.Add_PreviewMouseLeftButtonDown({
        param($s, $e)
        $Script:MouseDownScreen = [System.Windows.Forms.Control]::MousePosition
        $Script:WinStartLeft = $Window.Left
        $Script:WinStartTop = $Window.Top
        $Script:IsDraggingHub = $false
        $s.CaptureMouse() | Out-Null
        $e.Handled = $true
    })
    $HubGrid.Add_PreviewMouseMove({
        param($s, $e)
        if ($s.IsMouseCaptured -and $Script:MouseDownScreen -ne $null) {
            $cur = [System.Windows.Forms.Control]::MousePosition
            $dpi = Get-WindowDpiScale
            $mx = ($cur.X - $Script:MouseDownScreen.X) / $dpi[0]
            $my = ($cur.Y - $Script:MouseDownScreen.Y) / $dpi[1]
            if ((-not $Script:IsDraggingHub) -and ([Math]::Sqrt($mx*$mx + $my*$my) -gt 6)) {
                $Script:IsDraggingHub = $true
            }
            if ($Script:IsDraggingHub) {
                $Window.Left = $Script:WinStartLeft + $mx
                $Window.Top = $Script:WinStartTop + $my
            }
        }
    })
    $HubGrid.Add_PreviewMouseLeftButtonUp({
        param($s, $e)
        if ($s.IsMouseCaptured) {
            $s.ReleaseMouseCapture()
            if (-not $Script:IsDraggingHub) {
                Toggle-Honeycomb
            }
            $Script:IsDraggingHub = $false
            $Script:MouseDownScreen = $null
            $e.Handled = $true
        }
    })

    # Right-Click Context Menu on Center Hub
    $Ctx = New-Object System.Windows.Controls.ContextMenu
    $mOpen = New-Object System.Windows.Controls.MenuItem; $mOpen.Header = "打开调节控制中心"; $mOpen.Add_Click({ Show-ControlWindow }); $Ctx.Items.Add($mOpen) | Out-Null
    $mTog = New-Object System.Windows.Controls.MenuItem; $mTog.Header = "展开 / 收纳蜂窝"; $mTog.Add_Click({ Toggle-Honeycomb }); $Ctx.Items.Add($mTog) | Out-Null
    $mFixTb = New-Object System.Windows.Controls.MenuItem; $mFixTb.Header = "修复系统自动隐藏任务栏"; $mFixTb.Add_Click({ Repair-AutoHideTaskbar }); $Ctx.Items.Add($mFixTb) | Out-Null
    $mRelAll = New-Object System.Windows.Controls.MenuItem
    $mRelAll.Header = "一键释放全部已收纳桌面图标"
    $mRelAll.Add_Click({
        $toRestore = @($Script:Cells | Where-Object { -not [string]::IsNullOrWhiteSpace($_.stashedPath) })
        foreach ($item in $toRestore) {
            Restore-CellToDesktop $item $true | Out-Null
            $Script:Cells.Remove($item) | Out-Null
        }
        Build-HoneycombUI
        Refresh-CellDropdown
        Save-HexState
    })
    $Ctx.Items.Add($mRelAll) | Out-Null
    $Ctx.Items.Add((New-Object System.Windows.Controls.Separator)) | Out-Null
    $mExit = New-Object System.Windows.Controls.MenuItem; $mExit.Header = "退出 HexDesk 并还原任务栏"; $mExit.Add_Click({ Exit-HexDesk }); $Ctx.Items.Add($mExit) | Out-Null
    $HubGrid.ContextMenu = $Ctx

    $Canvas.Children.Add($HubGrid) | Out-Null
    $Script:HubGrid = $HubGrid
}

function Toggle-Honeycomb {
    $Script:Collapsed = -not $Script:Collapsed
    $ease = New-Object System.Windows.Media.Animation.CubicEase
    $ease.EasingMode = [System.Windows.Media.Animation.EasingMode]::EaseOut
    if ($Script:AnimMode -eq 'elastic') {
        $ease = New-Object System.Windows.Media.Animation.BackEase
        $ease.Amplitude = 0.45
        $ease.EasingMode = [System.Windows.Media.Animation.EasingMode]::EaseOut
    }

    foreach ($item in $Script:ChildVisuals) {
        $delay = [System.TimeSpan]::FromMilliseconds($item.Index * $Script:StaggerMs)
        $dur = New-Object System.Windows.Duration([System.TimeSpan]::FromMilliseconds($Script:AnimMs))

        $ax = New-Object System.Windows.Media.Animation.DoubleAnimation
        $ay = New-Object System.Windows.Media.Animation.DoubleAnimation
        $as = New-Object System.Windows.Media.Animation.DoubleAnimation
        $ao = New-Object System.Windows.Media.Animation.DoubleAnimation
        $ar = New-Object System.Windows.Media.Animation.DoubleAnimation

        $ax.Duration = $dur; $ay.Duration = $dur; $as.Duration = $dur; $ao.Duration = $dur; $ar.Duration = $dur
        $ax.EasingFunction = $ease; $ay.EasingFunction = $ease; $as.EasingFunction = $ease; $ar.EasingFunction = $ease

        if ($Script:Collapsed) {
            if ($Script:AnimMode -eq 'ripple') {
                $ax.To = $item.TargetX; $ay.To = $item.TargetY
            } else {
                $ax.To = 0; $ay.To = 0
            }
            $as.To = 0.22; $ao.To = 0
            $ar.To = if ($Script:AnimMode -eq 'spiral') { 70 } else { 0 }
            $item.Grid.IsHitTestVisible = $false
        } else {
            $ax.BeginTime = $delay; $ay.BeginTime = $delay; $as.BeginTime = $delay; $ao.BeginTime = $delay; $ar.BeginTime = $delay
            $ax.To = $item.TargetX; $ay.To = $item.TargetY
            $as.To = 1.0; $ao.To = 1.0; $ar.To = 0
            if ($Script:AnimMode -eq 'spiral') { $ar.From = -75 }
            $item.Grid.IsHitTestVisible = $true
        }

        $item.Tr.BeginAnimation([System.Windows.Media.TranslateTransform]::XProperty, $ax)
        $item.Tr.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, $ay)
        $item.Sc.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleXProperty, $as)
        $item.Sc.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleYProperty, $as)
        $item.Rot.BeginAnimation([System.Windows.Media.RotateTransform]::AngleProperty, $ar)
        $item.Grid.BeginAnimation([System.Windows.UIElement]::OpacityProperty, $ao)
    }
}

# ==============================================================================
# 2. BUILT-IN NATIVE WINDOWS CONTROL CENTER WINDOW
# ==============================================================================
[xml]$ControlXaml = @"
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="HexDesk 桌面美化控制中心" Width="440" Height="660"
        WindowStartupLocation="CenterScreen" ResizeMode="CanMinimize"
        Background="#0F172A" Foreground="#F8FAFC" FontFamily="Microsoft YaHei UI">
  <Window.Resources>
    <Style TargetType="Button">
      <Setter Property="Background" Value="#1E293B"/>
      <Setter Property="Foreground" Value="#F8FAFC"/>
      <Setter Property="BorderBrush" Value="#334155"/>
      <Setter Property="BorderThickness" Value="1"/>
      <Setter Property="Padding" Value="10,6"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="FontSize" Value="12"/>
    </Style>
  </Window.Resources>
  <Grid Margin="16">
    <Grid.RowDefinitions>
      <RowDefinition Height="Auto"/>
      <RowDefinition Height="*"/>
      <RowDefinition Height="Auto"/>
    </Grid.RowDefinitions>

    <StackPanel Grid.Row="0" Margin="0,0,0,12">
      <TextBlock Text="HexDesk 桌面美化控制中心" FontSize="17" FontWeight="Bold" Foreground="#FFFFFF"/>
      <TextBlock Text="按住任意蜂窝拖动可自由磁吸拼接 · 拖桌面图标到中心自动收纳 · 右键蜂窝可释放"
                 FontSize="11" Foreground="#94A3B8" TextWrapping="Wrap" Margin="0,4,0,0"/>
    </StackPanel>

    <ScrollViewer Grid.Row="1" VerticalScrollBarVisibility="Auto" Padding="0,0,4,0">
      <StackPanel>

        <!-- SECTION 1: TASKBAR TRANSPARENCY & AUTO-HIDE PROTECTION -->
        <Border Background="#172033" BorderBrush="#293548" BorderThickness="1" CornerRadius="10" Padding="12" Margin="0,0,0,12">
          <StackPanel>
            <TextBlock Text="一、任务栏透明化（已兼容自动隐藏）" FontSize="13" FontWeight="SemiBold" Foreground="#F472B6" Margin="0,0,0,8"/>
            <UniformGrid Columns="4" Margin="0,0,0,8">
              <Button x:Name="BtnTbClear" Content="完全透明" Margin="0,0,4,0"/>
              <Button x:Name="BtnTbAcrylic" Content="亚克力磨砂" Margin="2,0,2,0"/>
              <Button x:Name="BtnTbBlur" Content="高斯模糊" Margin="2,0,2,0"/>
              <Button x:Name="BtnTbNormal" Content="还原默认" Margin="4,0,0,0"/>
            </UniformGrid>
            <Grid Margin="0,0,0,6">
              <Grid.ColumnDefinitions>
                <ColumnDefinition Width="Auto"/>
                <ColumnDefinition Width="*"/>
                <ColumnDefinition Width="38"/>
              </Grid.ColumnDefinitions>
              <TextBlock Text="亚克力透明度" FontSize="11" Foreground="#CBD5E1" VerticalAlignment="Center" Margin="0,0,8,0"/>
              <Slider x:Name="SldTbOpacity" Grid.Column="1" Minimum="0" Maximum="90" Value="${tbOpacityInitial}" VerticalAlignment="Center"/>
              <TextBlock x:Name="TxtTbOpacity" Grid.Column="2" Text="${tbOpacityInitial}%" FontSize="11" Foreground="#E2E8F0" HorizontalAlignment="Right" VerticalAlignment="Center"/>
            </Grid>
            <TextBlock x:Name="TxtWin11Hint" FontSize="11" Foreground="#94A3B8" TextWrapping="Wrap" Margin="0,2,0,8"/>
            <Button x:Name="BtnFixAutoHide" Content="一键修复系统「自动隐藏任务栏」（解除任务栏常驻卡死）"
                    Background="#0369A1" BorderBrush="#38BDF8" Foreground="#FFFFFF" FontWeight="SemiBold" Margin="0,0,0,6"/>
            <Button x:Name="BtnInstallTtb" Content="一键启用 Win11 深度全透明引擎 (支持自动隐藏 · TranslucentTB)"
                    Background="#BE185D" BorderBrush="#F472B6" Foreground="#FFFFFF" FontWeight="SemiBold" Visibility="Collapsed"/>
          </StackPanel>
        </Border>

        <!-- SECTION 2: HONEYCOMB STYLE & ANIMATION -->
        <Border Background="#172033" BorderBrush="#293548" BorderThickness="1" CornerRadius="10" Padding="12" Margin="0,0,0,12">
          <StackPanel>
            <TextBlock Text="二、蜂窝收纳外观与动画" FontSize="13" FontWeight="SemiBold" Foreground="#38BDF8" Margin="0,0,0,8"/>

            <Grid Margin="0,0,0,8">
              <Grid.ColumnDefinitions>
                <ColumnDefinition Width="Auto"/>
                <ColumnDefinition Width="*"/>
                <ColumnDefinition Width="Auto"/>
              </Grid.ColumnDefinitions>
              <TextBlock Text="中心分类名称" FontSize="11" Foreground="#CBD5E1" VerticalAlignment="Center" Margin="0,0,8,0"/>
              <TextBox x:Name="TxtHubTitle" Grid.Column="1" Height="26" Padding="6,3" Background="#0F172A" Foreground="#FFFFFF" BorderBrush="#334155"/>
              <Button x:Name="BtnToggleHub" Grid.Column="2" Content="收纳 / 展开" Margin="6,0,0,0"/>
            </Grid>

            <Grid Margin="0,0,0,8">
              <Grid.ColumnDefinitions>
                <ColumnDefinition Width="Auto"/>
                <ColumnDefinition Width="*"/>
              </Grid.ColumnDefinitions>
              <TextBlock Text="折叠动画效果" FontSize="11" Foreground="#CBD5E1" VerticalAlignment="Center" Margin="0,0,8,0"/>
              <ComboBox x:Name="CmbAnim" Grid.Column="1" Height="26" SelectedIndex="0">
                <ComboBoxItem Content="蜂巢聚合 (converge)" Tag="converge"/>
                <ComboBoxItem Content="螺旋绽放 (spiral)" Tag="spiral"/>
                <ComboBoxItem Content="波纹扩散 (ripple)" Tag="ripple"/>
                <ComboBoxItem Content="弹性弹出 (elastic)" Tag="elastic"/>
              </ComboBox>
            </Grid>

            <TextBlock Text="边框发光配色" FontSize="11" Foreground="#CBD5E1" Margin="0,0,0,4"/>
            <UniformGrid Columns="6" Margin="0,0,0,8">
              <Button x:Name="ColRose" Content="玫红" Background="#FF5296" Foreground="#FFFFFF" Margin="0,0,3,0"/>
              <Button x:Name="ColBlue" Content="冰蓝" Background="#0284C7" Foreground="#FFFFFF" Margin="1,0,2,0"/>
              <Button x:Name="ColPurple" Content="极光紫" Background="#9333EA" Foreground="#FFFFFF" Margin="1,0,2,0"/>
              <Button x:Name="ColGreen" Content="翡翠绿" Background="#059669" Foreground="#FFFFFF" Margin="1,0,2,0"/>
              <Button x:Name="ColAmber" Content="琥珀金" Background="#D97706" Foreground="#FFFFFF" Margin="1,0,2,0"/>
              <Button x:Name="ColWhite" Content="纯白" Background="#E2E8F0" Foreground="#0F172A" Margin="2,0,0,0"/>
            </UniformGrid>

            <Grid Margin="0,0,0,6">
              <Grid.ColumnDefinitions>
                <ColumnDefinition Width="74"/>
                <ColumnDefinition Width="*"/>
                <ColumnDefinition Width="38"/>
              </Grid.ColumnDefinitions>
              <TextBlock Text="蜂窝尺寸" FontSize="11" Foreground="#CBD5E1" VerticalAlignment="Center"/>
              <Slider x:Name="SldHexSize" Grid.Column="1" Minimum="72" Maximum="124" Value="${W}" VerticalAlignment="Center"/>
              <TextBlock x:Name="TxtHexSize" Grid.Column="2" Text="${W}px" FontSize="11" HorizontalAlignment="Right" VerticalAlignment="Center"/>
            </Grid>

            <Grid Margin="0,0,0,8">
              <Grid.ColumnDefinitions>
                <ColumnDefinition Width="74"/>
                <ColumnDefinition Width="*"/>
                <ColumnDefinition Width="38"/>
              </Grid.ColumnDefinitions>
              <TextBlock Text="底色透明度" FontSize="11" Foreground="#CBD5E1" VerticalAlignment="Center"/>
              <Slider x:Name="SldHexOpacity" Grid.Column="1" Minimum="10" Maximum="95" Value="${fillOpacityPct}" VerticalAlignment="Center"/>
              <TextBlock x:Name="TxtHexOpacity" Grid.Column="2" Text="${fillOpacityPct}%" FontSize="11" HorizontalAlignment="Right" VerticalAlignment="Center"/>
            </Grid>

            <WrapPanel>
              <CheckBox x:Name="ChkTopmost" Content="蜂窝置顶显示" Foreground="#E2E8F0" Margin="0,0,14,4"/>
              <CheckBox x:Name="ChkShowEmpty" Content="显示空蜂窝格" Foreground="#E2E8F0" Margin="0,0,14,4"/>
              <CheckBox x:Name="ChkShowLabels" Content="显示文字标签" Foreground="#E2E8F0" Margin="0,0,0,4"/>
            </WrapPanel>
            <CheckBox x:Name="ChkStashLnk" Content="拖入桌面快捷方式(.lnk)时移入收纳箱，右键「释放」还原回桌面"
                      Foreground="#CBD5E1" FontSize="11" Margin="0,6,0,0"/>
          </StackPanel>
        </Border>

        <!-- SECTION 3: CUSTOM ICONS & RELEASE -->
        <Border Background="#172033" BorderBrush="#293548" BorderThickness="1" CornerRadius="10" Padding="12" Margin="0,0,0,8">
          <StackPanel>
            <TextBlock Text="三、自定义蜂窝图标与释放管理" FontSize="13" FontWeight="SemiBold" Foreground="#34D399" Margin="0,0,0,8"/>
            <ComboBox x:Name="CmbCells" Height="28" Margin="0,0,0,8"/>

            <Grid Margin="0,0,0,6">
              <Grid.ColumnDefinitions>
                <ColumnDefinition Width="58"/>
                <ColumnDefinition Width="*"/>
              </Grid.ColumnDefinitions>
              <TextBlock Text="名称" FontSize="11" Foreground="#CBD5E1" VerticalAlignment="Center"/>
              <TextBox x:Name="TxtCellLabel" Grid.Column="1" Height="26" Padding="6,3" Background="#0F172A" Foreground="#FFFFFF" BorderBrush="#334155"/>
            </Grid>

            <Grid Margin="0,0,0,8">
              <Grid.ColumnDefinitions>
                <ColumnDefinition Width="58"/>
                <ColumnDefinition Width="*"/>
                <ColumnDefinition Width="Auto"/>
              </Grid.ColumnDefinitions>
              <TextBlock Text="启动路径" FontSize="11" Foreground="#CBD5E1" VerticalAlignment="Center"/>
              <TextBox x:Name="TxtCellTarget" Grid.Column="1" Height="26" Padding="6,3" Background="#0F172A" Foreground="#FFFFFF" BorderBrush="#334155"/>
              <Button x:Name="BtnBrowseExe" Grid.Column="2" Content="选程序" Margin="6,0,0,0"/>
            </Grid>

            <UniformGrid Columns="3">
              <Button x:Name="BtnPickIcon" Content="更换本地图标" Margin="0,0,4,0"/>
              <Button x:Name="BtnSaveCell" Content="应用到此格" Background="#059669" BorderBrush="#34D399" Margin="2,0,2,0"/>
              <Button x:Name="BtnReleaseCell" Content="释放回桌面" Background="#9F1239" BorderBrush="#FB7185" Margin="4,0,0,0"/>
            </UniformGrid>
          </StackPanel>
        </Border>

      </StackPanel>
    </ScrollViewer>

    <Grid Grid.Row="2" Margin="0,12,0,0">
      <Grid.ColumnDefinitions>
        <ColumnDefinition Width="*"/>
        <ColumnDefinition Width="*"/>
      </Grid.ColumnDefinitions>
      <Button x:Name="BtnHideToTray" Grid.Column="0" Content="隐藏到系统托盘" Margin="0,0,6,0" Padding="10,8"/>
      <Button x:Name="BtnExitAll" Grid.Column="1" Content="退出并还原任务栏" Background="#991B1B" BorderBrush="#EF4444" Margin="6,0,0,0" Padding="10,8"/>
    </Grid>
  </Grid>
</Window>
"@

$Reader = New-Object System.Xml.XmlNodeReader $ControlXaml
$ControlWin = [Windows.Markup.XamlReader]::Load($Reader)

$BtnTbClear     = $ControlWin.FindName('BtnTbClear')
$BtnTbAcrylic   = $ControlWin.FindName('BtnTbAcrylic')
$BtnTbBlur      = $ControlWin.FindName('BtnTbBlur')
$BtnTbNormal    = $ControlWin.FindName('BtnTbNormal')
$SldTbOpacity   = $ControlWin.FindName('SldTbOpacity')
$TxtTbOpacity   = $ControlWin.FindName('TxtTbOpacity')
$TxtWin11Hint   = $ControlWin.FindName('TxtWin11Hint')
$BtnFixAutoHide = $ControlWin.FindName('BtnFixAutoHide')
$BtnInstallTtb  = $ControlWin.FindName('BtnInstallTtb')

$TxtHubTitle    = $ControlWin.FindName('TxtHubTitle')
$BtnToggleHub   = $ControlWin.FindName('BtnToggleHub')
$CmbAnim        = $ControlWin.FindName('CmbAnim')
$SldHexSize     = $ControlWin.FindName('SldHexSize')
$TxtHexSize     = $ControlWin.FindName('TxtHexSize')
$SldHexOpacity  = $ControlWin.FindName('SldHexOpacity')
$TxtHexOpacity  = $ControlWin.FindName('TxtHexOpacity')
$ChkTopmost     = $ControlWin.FindName('ChkTopmost')
$ChkShowEmpty   = $ControlWin.FindName('ChkShowEmpty')
$ChkShowLabels  = $ControlWin.FindName('ChkShowLabels')
$ChkStashLnk    = $ControlWin.FindName('ChkStashLnk')

$CmbCells       = $ControlWin.FindName('CmbCells')
$TxtCellLabel   = $ControlWin.FindName('TxtCellLabel')
$TxtCellTarget  = $ControlWin.FindName('TxtCellTarget')
$BtnBrowseExe   = $ControlWin.FindName('BtnBrowseExe')
$BtnPickIcon    = $ControlWin.FindName('BtnPickIcon')
$BtnSaveCell    = $ControlWin.FindName('BtnSaveCell')
$BtnReleaseCell = $ControlWin.FindName('BtnReleaseCell')
$BtnHideToTray  = $ControlWin.FindName('BtnHideToTray')
$BtnExitAll     = $ControlWin.FindName('BtnExitAll')

# Load persisted state before setting UI values
Load-HexStateIfExists

$TxtHubTitle.Text = $Script:HubTitle
$ChkShowEmpty.IsChecked = $Script:ShowEmpty
$ChkShowLabels.IsChecked = $Script:ShowLabels
$ChkStashLnk.IsChecked = $Script:StashDesktopLnk

$ttbRunningNow = Get-Process -Name 'TranslucentTB' -ErrorAction SilentlyContinue
if ($Script:IsAutoHideTaskbar) {
    if ($ttbRunningNow) {
        $TxtWin11Hint.Text = "检测到系统已开启「自动隐藏任务栏」· 已自动禁用原生轮询并联动 TranslucentTB，不会阻止任务栏自动隐藏。"
    } else {
        $TxtWin11Hint.Text = "检测到系统已开启「自动隐藏任务栏」：已自动关闭后台原生轮询，防止任务栏卡死常驻。若任务栏之前被旧版卡住，请点下方蓝色按钮一键修复；如需自动隐藏下保持透明，请点下方红色按钮安装 TranslucentTB。"
        $BtnInstallTtb.Visibility = [System.Windows.Visibility]::Visible
    }
} elseif ($Script:WinBuild -ge 22621) {
    if ($ttbRunningNow) {
        $TxtWin11Hint.Text = "检测到 Windows 11 ($($Script:WinBuild)) · 已联动 TranslucentTB 深度透明引擎，上方按钮可实时切换。"
    } else {
        $TxtWin11Hint.Text = "检测到 Windows 11 ($($Script:WinBuild))：系统 XAML 任务栏可能会拦截原生透明接口。若点击上方按钮无变化，请点下方按钮一键安装配置 TranslucentTB 引擎："
        $BtnInstallTtb.Visibility = [System.Windows.Visibility]::Visible
    }
} else {
    $TxtWin11Hint.Text = "当前系统 Build $($Script:WinBuild) · 原生 Win32 任务栏透明引擎已激活。"
}

function Refresh-CellDropdown {
    $prevIdx = $CmbCells.SelectedIndex
    $CmbCells.Items.Clear()
    $i = 1
    foreach ($c in $Script:Cells) {
        $tagText = if ($c.isEmpty) { "[$i] 空位 ($($c.q),$($c.r))" } else { "[$i] $($c.label)" }
        $CmbCells.Items.Add($tagText) | Out-Null
        $i++
    }
    if ($prevIdx -ge 0 -and $prevIdx -lt $CmbCells.Items.Count) {
        $CmbCells.SelectedIndex = $prevIdx
    } elseif ($CmbCells.Items.Count -gt 0) {
        $CmbCells.SelectedIndex = 0
    }
}

function Sync-SelectedCellInputs {
    $idx = $CmbCells.SelectedIndex
    if ($idx -ge 0 -and $idx -lt $Script:Cells.Count) {
        $c = $Script:Cells[$idx]
        $TxtCellLabel.Text = $c.label
        $TxtCellTarget.Text = $c.target
    } else {
        $TxtCellLabel.Text = ''
        $TxtCellTarget.Text = ''
    }
}

$CmbCells.Add_SelectionChanged({ Sync-SelectedCellInputs })

# Taskbar Mode Buttons
$BtnTbClear.Add_Click({ $Script:TaskbarMode = 'clear'; $Script:TaskbarOpacity = 0; $SldTbOpacity.Value = 0; Apply-TaskbarNow $true })
$BtnTbAcrylic.Add_Click({ $Script:TaskbarMode = 'acrylic'; if ($Script:TaskbarOpacity -lt 15) { $Script:TaskbarOpacity = 32; $SldTbOpacity.Value = 32 }; Apply-TaskbarNow $true })
$BtnTbBlur.Add_Click({ $Script:TaskbarMode = 'blur'; Apply-TaskbarNow $true })
$BtnTbNormal.Add_Click({ $Script:TaskbarMode = 'normal'; Apply-TaskbarNow $true })
$BtnFixAutoHide.Add_Click({ Repair-AutoHideTaskbar })
$SldTbOpacity.Add_ValueChanged({
    $v = [int][Math]::Round($SldTbOpacity.Value)
    $Script:TaskbarOpacity = $v
    $TxtTbOpacity.Text = "$v%"
    if ($Script:TaskbarMode -ne 'clear' -and $Script:TaskbarMode -ne 'normal') { Apply-TaskbarNow $true }
})

$BtnInstallTtb.Add_Click({
    $TxtWin11Hint.Text = "正在通过 winget 安装并启动官方 TranslucentTB 透明引擎，请稍候..."
    try {
        Start-Process 'powershell.exe' -ArgumentList '-NoProfile -ExecutionPolicy Bypass -Command "winget install --id 9PF4KZ2VN4W9 --source msstore --accept-package-agreements --accept-source-agreements; Start-Sleep 2; explorer.exe shell:AppsFolder\\28017CharlesMilette.TranslucentTB_v826wp6bftszj!TranslucentTB"'
        Update-TranslucentTbConfigIfPresent
        $TxtWin11Hint.Text = "已启动安装程序！安装完成后，本窗口的「完全透明 / 亚克力 / 高斯模糊」按钮将直接接管 Win11 任务栏。"
    } catch {
        [System.Windows.MessageBox]::Show("自动调用 winget 失败，请在 Microsoft Store 搜索并安装免费软件 TranslucentTB，安装后本控制中心即可直接接管透明效果。", "HexDesk")
    }
})

# Honeycomb Style Events
$TxtHubTitle.Add_TextChanged({
    $Script:HubTitle = $TxtHubTitle.Text
    Build-HoneycombUI
    Save-HexState
})
$BtnToggleHub.Add_Click({ Toggle-Honeycomb })
$CmbAnim.Add_SelectionChanged({
    if ($CmbAnim.SelectedItem -ne $null) {
        $Script:AnimMode = [string]$CmbAnim.SelectedItem.Tag
    }
})

function Set-AccentRgb([int]$r, [int]$g, [int]$b) {
    $Script:AccentR = $r; $Script:AccentG = $g; $Script:AccentB = $b
    Build-HoneycombUI
}
$ControlWin.FindName('ColRose').Add_Click({ Set-AccentRgb 255 82 150 })
$ControlWin.FindName('ColBlue').Add_Click({ Set-AccentRgb 56 189 248 })
$ControlWin.FindName('ColPurple').Add_Click({ Set-AccentRgb 168 85 247 })
$ControlWin.FindName('ColGreen').Add_Click({ Set-AccentRgb 16 185 129 })
$ControlWin.FindName('ColAmber').Add_Click({ Set-AccentRgb 245 158 11 })
$ControlWin.FindName('ColWhite').Add_Click({ Set-AccentRgb 248 250 252 })

$SldHexSize.Add_ValueChanged({
    $v = [int][Math]::Round($SldHexSize.Value)
    $Script:HexW = $v
    $TxtHexSize.Text = "$($v)px"
    Build-HoneycombUI
})
$SldHexOpacity.Add_ValueChanged({
    $v = [int][Math]::Round($SldHexOpacity.Value)
    $Script:FillOpacityPct = $v
    $TxtHexOpacity.Text = "$v%"
    Build-HoneycombUI
})
$ChkTopmost.Add_Click({ $Window.Topmost = [bool]$ChkTopmost.IsChecked })
$ChkShowEmpty.Add_Click({ $Script:ShowEmpty = [bool]$ChkShowEmpty.IsChecked; Build-HoneycombUI })
$ChkShowLabels.Add_Click({ $Script:ShowLabels = [bool]$ChkShowLabels.IsChecked; Build-HoneycombUI })
$ChkStashLnk.Add_Click({ $Script:StashDesktopLnk = [bool]$ChkStashLnk.IsChecked })

# Cell Icon, Executable Binding & Release Events
$BtnBrowseExe.Add_Click({
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Filter = "程序与快捷方式 (*.exe;*.lnk;*.bat)|*.exe;*.lnk;*.bat|所有文件 (*.*)|*.*"
    if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
        $TxtCellTarget.Text = $dlg.FileName
        if ([string]::IsNullOrWhiteSpace($TxtCellLabel.Text) -or $TxtCellLabel.Text -eq '空位') {
            $TxtCellLabel.Text = [System.IO.Path]::GetFileNameWithoutExtension($dlg.FileName)
        }
        $idx = $CmbCells.SelectedIndex
        if ($idx -ge 0) {
            $b64 = Convert-FileToPngBase64 $dlg.FileName
            if (-not [string]::IsNullOrWhiteSpace($b64)) {
                $Script:Cells[$idx].iconB64 = $b64
                $Script:Cells[$idx].isEmpty = $false
            }
        }
    }
})

$BtnPickIcon.Add_Click({
    $idx = $CmbCells.SelectedIndex
    if ($idx -lt 0) { return }
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Filter = "图片或程序图标 (*.png;*.jpg;*.ico;*.exe)|*.png;*.jpg;*.jpeg;*.ico;*.exe"
    if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
        $b64 = Convert-FileToPngBase64 $dlg.FileName
        if (-not [string]::IsNullOrWhiteSpace($b64)) {
            $Script:Cells[$idx].iconB64 = $b64
            $Script:Cells[$idx].isEmpty = $false
            Build-HoneycombUI
            Refresh-CellDropdown
            Save-HexState
        }
    }
})

$BtnSaveCell.Add_Click({
    $idx = $CmbCells.SelectedIndex
    if ($idx -lt 0) { return }
    $Script:Cells[$idx].label = $TxtCellLabel.Text
    $Script:Cells[$idx].target = $TxtCellTarget.Text
    if ($TxtCellLabel.Text -ne '空位' -and -not [string]::IsNullOrWhiteSpace($TxtCellLabel.Text)) {
        $Script:Cells[$idx].isEmpty = $false
    }
    Build-HoneycombUI
    Refresh-CellDropdown
    Save-HexState
})

$BtnReleaseCell.Add_Click({
    $idx = $CmbCells.SelectedIndex
    if ($idx -lt 0 -or $idx -ge $Script:Cells.Count) { return }
    Release-CellFromHoneycomb $Script:Cells[$idx] $true $true
})

# ==============================================================================
# 3. SYSTEM TRAY ICON + LIFECYCLE
# ==============================================================================
$TrayBmp = New-Object System.Drawing.Bitmap(32, 32)
$TrayG = [System.Drawing.Graphics]::FromImage($TrayBmp)
$TrayG.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$TrayG.Clear([System.Drawing.Color]::Transparent)
$TrayPts = @(
    [System.Drawing.Point]::new(16, 2),
    [System.Drawing.Point]::new(29, 9),
    [System.Drawing.Point]::new(29, 23),
    [System.Drawing.Point]::new(16, 30),
    [System.Drawing.Point]::new(3, 23),
    [System.Drawing.Point]::new(3, 9)
)
$TrayG.FillPolygon((New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(220, 20, 15, 28))), $TrayPts)
$TrayG.DrawPolygon((New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 255, 82, 150), 2.8)), $TrayPts)
$TrayG.Dispose()

$NotifyIcon = New-Object System.Windows.Forms.NotifyIcon
$NotifyIcon.Icon = [System.Drawing.Icon]::FromHandle($TrayBmp.GetHicon())
$NotifyIcon.Text = "HexDesk 蜂窝桌面美化 (点击打开控制中心)"
$NotifyIcon.Visible = $true

$TrayMenu = New-Object System.Windows.Forms.ContextMenuStrip
$TrayMenu.Items.Add("打开控制中心", $null, { Show-ControlWindow }) | Out-Null
$TrayMenu.Items.Add("展开 / 收纳蜂窝", $null, { Toggle-Honeycomb }) | Out-Null
$TrayMenu.Items.Add("修复系统自动隐藏任务栏", $null, { Repair-AutoHideTaskbar }) | Out-Null
$TrayMenu.Items.Add("-") | Out-Null
$TrayMenu.Items.Add("退出并还原任务栏", $null, { Exit-HexDesk }) | Out-Null
$NotifyIcon.ContextMenuStrip = $TrayMenu
$NotifyIcon.Add_MouseClick({
    param($s, $e)
    if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left) { Show-ControlWindow }
})

function Show-ControlWindow {
    $ControlWin.Show()
    $ControlWin.WindowState = [System.Windows.WindowState]::Normal
    $ControlWin.Activate() | Out-Null
}

function Exit-HexDesk {
    $Script:IsExiting = $true
    Save-HexState
    if ($TbTimer -ne $null) { $TbTimer.Stop() }
    [HexDeskWin32]::SetTaskbarStyle(0, 0, $true)
    $NotifyIcon.Visible = $false
    $NotifyIcon.Dispose()
    $ControlWin.Close()
    $Window.Close()
    if ([System.Windows.Application]::Current -ne $null) {
        [System.Windows.Application]::Current.Shutdown()
    }
}

$BtnHideToTray.Add_Click({ $ControlWin.Hide() })
$BtnExitAll.Add_Click({ Exit-HexDesk })
$ControlWin.Add_Closing({
    param($s, $e)
    if (-not $Script:IsExiting) {
        $e.Cancel = $true
        $ControlWin.Hide()
    }
})

# Keep Taskbar Transparency Active ONLY when Windows Auto-Hide is OFF and TranslucentTB is NOT running
$TbTimer = New-Object System.Windows.Threading.DispatcherTimer
$TbTimer.Interval = [System.TimeSpan]::FromMilliseconds(1200)
$TbTimer.Add_Tick({
    if (-not $Script:EnableNativeTbPolling) { return }
    # Live check: if user turned ON Windows Auto-Hide at any time, immediately stop touching Shell_TrayWnd!
    if ([HexDeskWin32]::IsTaskbarAutoHide()) { return }
    if (Get-Process -Name 'TranslucentTB' -ErrorAction SilentlyContinue) { return }
    $code = Get-TaskbarAccentCode $Script:TaskbarMode
    if ($code -ne 0) {
        # Never spam DwmSetWindowAttribute inside a timer; lightweight AccentPolicy only
        [HexDeskWin32]::SetTaskbarStyle($code, $Script:TaskbarGradientColor, $false)
    }
})
if ($Script:EnableNativeTbPolling) {
    $TbTimer.Start()
}

# Initial Build & Show Both Honeycomb + Control Center
Build-HoneycombUI
Refresh-CellDropdown
Sync-SelectedCellInputs
Apply-TaskbarNow $false

if ([System.Windows.Application]::Current -eq $null) {
    $App = New-Object System.Windows.Application
} else {
    $App = [System.Windows.Application]::Current
}
$App.ShutdownMode = [System.Windows.ShutdownMode]::OnExplicitShutdown
$Window.Show()
$ControlWin.Show()
$App.Run() | Out-Null
`;
}

/**
 * Generates a pure-ASCII double-click Windows .bat launcher embedding the UTF-8 PowerShell WPF+Win32 app.
 */
export function generateWindowsBat(
  group: HoneycombGroup,
  config: DesktopConfig,
  iconPngMap: Record<string, string> = {}
): string {
  const ps1 = generateWindowsPs1(group, config, iconPngMap);
  const b64 = utf8ToBase64(ps1);

  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 100) {
    lines.push(b64.slice(i, i + 100));
  }

  return [
    '@echo off',
    'setlocal',
    'title HexDesk Launcher',
    'set "B64_FILE=%TEMP%\\HexDesk_App.b64"',
    'if exist "%B64_FILE%" del /f /q "%B64_FILE%"',
    '(',
    ...lines.map((chunk) => `echo ${chunk}`),
    ') > "%B64_FILE%"',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$b=(Get-Content -Raw (Join-Path $env:TEMP \'HexDesk_App.b64\')) -replace \'\\s\',\'\'; [IO.File]::WriteAllText((Join-Path $env:TEMP \'HexDesk_App.ps1\'), [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b)), (New-Object Text.UTF8Encoding $true))"',
    'del /f /q "%B64_FILE%"',
    'start "" /b powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -STA -File "%TEMP%\\HexDesk_App.ps1"',
    'exit /b 0',
    '',
  ].join('\r\n');
}

/**
 * Generates a real Rainmeter .ini Honeycomb skin from the selected HoneycombGroup.
 */
export function generateRainmeterIni(
  group: HoneycombGroup,
  config: DesktopConfig
): string {
  const W = config.hexStyle.hexSize;
  const H = Math.round(W * (2 / Math.sqrt(3)));
  const dx = W + config.hexStyle.gap;
  const dy = 0.75 * H + config.hexStyle.gap * (Math.sqrt(3) / 2);

  const accentRgb = hexToRgbTuple(group.accentColor);
  const fillRgb = hexToRgbTuple(config.hexStyle.fillColor);
  const fillAlpha = Math.round(config.hexStyle.fillOpacity * 255);

  const lines: string[] = [
    `; =========================================================`,
    `; HexDesk Exported Rainmeter Honeycomb Skin`,
    `; Group: ${group.title}`,
    `; Animation Preset: ${config.hexStyle.collapseAnimation}`,
    `; =========================================================`,
    `[Rainmeter]`,
    `Update=16`,
    `AccurateText=1`,
    `DynamicWindowSize=1`,
    ``,
    `[Variables]`,
    `Collapsed=${group.collapsed ? 1 : 0}`,
    `HexW=${W}`,
    `HexH=${H}`,
    `AccentColor=${accentRgb},255`,
    `FillColor=${fillRgb},${fillAlpha}`,
    ``,
    `; Center Category Hub (Click to Toggle Collapse/Expand)`,
    `[MeterHub]`,
    `Meter=Shape`,
    `Shape=Path HexPath | Fill Color #FillColor# | StrokeWidth ${config.hexStyle.borderWidth + 1} | Stroke Color #AccentColor#`,
    `HexPath=${Math.round(W * 0.5)},0 | LineTo ${W},${Math.round(H * 0.25)} | LineTo ${W},${Math.round(H * 0.75)} | LineTo ${Math.round(W * 0.5)},${H} | LineTo 0,${Math.round(H * 0.75)} | LineTo 0,${Math.round(H * 0.25)} | ClosePath 1`,
    `X=${Math.round(W * 2)}`,
    `Y=${Math.round(H * 1.5)}`,
    `LeftMouseUpAction=[!ToggleMeterGroup "HexChildren"][!Redraw]`,
    ``,
    `[MeterHubText]`,
    `Meter=String`,
    `Text=${group.title}`,
    `FontFace=Microsoft YaHei UI`,
    `FontSize=${Math.max(10, Math.round(W * 0.13))}`,
    `FontColor=255,255,255,255`,
    `StringAlign=CenterCenter`,
    `X=(${Math.round(W * 2.5)})`,
    `Y=(${Math.round(H * 2)})`,
    `AntiAlias=1`,
    ``,
  ];

  group.cells.forEach((cell, idx) => {
    if (cell.iconType === 'empty' && !config.hexStyle.showEmptySlots) return;
    const ox = Math.round(dx * (cell.q + cell.r * 0.5));
    const oy = Math.round(dy * cell.r);
    const px = Math.round(W * 2 + ox);
    const py = Math.round(H * 1.5 + oy);
    const target = cell.actionUrl?.trim() || getDefaultWindowsTarget(cell.builtinIcon);

    lines.push(`[MeterCell_${idx + 1}]`);
    lines.push(`Meter=Shape`);
    lines.push(`Group=HexChildren`);
    lines.push(`Shape=Path HexPath | Fill Color #FillColor# | StrokeWidth ${config.hexStyle.borderWidth} | Stroke Color ${accentRgb},210`);
    lines.push(`HexPath=${Math.round(W * 0.5)},0 | LineTo ${W},${Math.round(H * 0.25)} | LineTo ${W},${Math.round(H * 0.75)} | LineTo ${Math.round(W * 0.5)},${H} | LineTo 0,${Math.round(H * 0.75)} | LineTo 0,${Math.round(H * 0.25)} | ClosePath 1`);
    lines.push(`X=${px}`);
    lines.push(`Y=${py}`);
    lines.push(`ToolTipText=${cell.label}`);
    if (cell.iconType !== 'empty' && target) {
      lines.push(`LeftMouseUpAction=["${target}"]`);
    }
    lines.push(``);
  });

  return lines.join('\n');
}

/**
 * Generates a real TranslucentTB settings.json matching the user's taskbar transparency settings.
 */
export function generateTranslucentTbJson(config: DesktopConfig): string {
  const modeMap: Record<DesktopConfig['taskbar']['mode'], string> = {
    clear: 'clear',
    acrylic: 'acrylic',
    blur: 'blur',
    floating: 'acrylic',
    normal: 'normal',
  };

  const accent = modeMap[config.taskbar.mode];
  const color =
    config.taskbar.mode === 'clear'
      ? '#00000000'
      : hexToTranslucentTbColor(config.taskbar.tintColor, config.taskbar.opacity);

  const payload = {
    desktop_appearance: {
      accent,
      color,
      show_peek: true,
      show_line: config.taskbar.showTopBorder,
      blur_radius: config.taskbar.blur,
    },
    visible_window_appearance: {
      enabled: true,
      accent,
      color,
      show_peek: true,
      show_line: config.taskbar.showTopBorder,
    },
    maximized_window_appearance: {
      enabled: true,
      accent: config.taskbar.mode === 'clear' ? 'clear' : 'acrylic',
      color,
      show_peek: true,
      show_line: config.taskbar.showTopBorder,
    },
    start_opened_appearance: {
      enabled: true,
      accent: 'acrylic',
      color: '#101828A8',
      show_peek: true,
      show_line: true,
    },
  };

  return JSON.stringify(payload, null, 2);
}

export function triggerTextDownload(
  filename: string,
  content: string,
  mime = 'text/plain;charset=utf-8',
  withUtf8Bom = false
) {
  const payload = withUtf8Bom ? `\uFEFF${content}` : content;
  const blob = new Blob([payload], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
