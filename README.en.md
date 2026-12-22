# HexDesk — Honeycomb Desktop Organizer & Transparent Taskbar Studio

<p align="center">
  <a href="./README.md">简体中文</a> · <strong>English</strong> · <a href="./CHANGELOG.md">Changelog</a> · <a href="./LICENSE">MIT License</a>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="Windows 10 / 11" src="https://img.shields.io/badge/Windows-10%20%2F%2011-0078D4?style=flat-square&logo=windows&logoColor=white" />
  <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-10B981?style=flat-square" />
</p>

**HexDesk** is a desktop beautification studio combining a **pointy-top hexagonal honeycomb app launcher**, **fluid micro-interactions**, and **Windows 10/11 taskbar transparency**. It delivers two seamless workflows:

1. **Interactive Web Customization Studio**: Design and preview honeycomb clusters, custom icons, neon borders, collapse/hover animations, and transparent taskbar styles live in your browser.
2. **Zero-Install Native Windows Desktop App (One-Click Export)**: Packages your exact layout, theme, and rasterized full-color icons into a standalone `.bat` / `.ps1` Windows (WPF + Win32) desktop app—plus optional **Rainmeter (`.ini`)** and **TranslucentTB (`.json`)** exports.

---

## Table of Contents

- [Key Features](#key-features)
- [Honeycomb Interaction Guide](#honeycomb-interaction-guide)
- [Built-in Theme Presets](#built-in-theme-presets)
- [Architecture & Project Structure](#architecture--project-structure)
- [Local Development & Deployment](#local-development--deployment)
- [Windows Desktop App Guide](#windows-desktop-app-guide)
- [Syncing to Your GitHub Repository](#syncing-to-your-github-repository)
- [Troubleshooting & FAQ](#troubleshooting--faq)
- [License](#license)

---

## Key Features

| Capability | Web Studio Preview | Native Windows App (`.bat` / `.ps1`) |
| :--- | :---: | :---: |
| **Click Center Hub to Collapse / Expand** | Yes (4 animation styles) | Yes (WPF eased animations) |
| **Free Drag & Magnetic Hex Stitching** | Yes (dashed snap preview + swap) | Yes (DPI-aware magnetic snap + swap) |
| **Drop Apps onto Center Hub to Auto-Add** | Yes (desktop shortcuts) | Yes (`.lnk` / `.exe` / folders + real shell icons) |
| **Right-Click Any Cell to Release** | Yes (restore to desktop or remove) | Yes (restores vaulted shortcut or creates `.lnk`) |
| **Continuous Hover-Stay Animations** | Levitation + breathing + neon sweep | Levitation + glow pulse + 6-edge neon sweep |
| **Custom Icons & Visual Styling** | 20+ built-in SVG / Upload / Emoji | Embedded 96×96 PNG + local PNG/ICO/EXE picker |
| **Transparent Taskbar & Auto-Hide Safety** | Clear / Acrylic / Blur / Floating | Win32/DWM + TranslucentTB bridge + Auto-Hide safe |
| **Control Center & Persistence** | `localStorage` auto-save | Native WPF Control Center + System Tray + JSON save |

---

## Honeycomb Interaction Guide

| Action | Behavior & Feedback |
| :--- | :--- |
| **Click Center Category Hub** (e.g., `系统应用...`) | Smoothly collapses or expands all surrounding hexagon cells into/from the hub |
| **Drag Center Category Hub** | Moves the entire honeycomb cluster across the desktop |
| **Drag Any Individual Outer Hexagon** | Freely drag the cell with a live cyan dashed magnetic snap preview; release to stitch tightly onto the hex grid or swap with an occupied slot |
| **Drag & Drop an App onto Center Hub** | Hub highlights to accept the drop, extracts the app icon automatically, and appends a new honeycomb cell |
| **Right-Click Any Honeycomb Cell** | Opens context menu to **Release back to desktop**, keep an empty slot, customize icon/target path, or reveal file location |
| **Hover & Stay Over a Hexagon** | Plays continuous gentle levitation, breathing scale pulse, and a flowing neon light beam tracing all 6 edges |
| **Click an App Hexagon** | Opens a demo pass-through window in the web studio, or launches the real app/folder/URL on Windows |

---

## Built-in Theme Presets

Four curated presets configure wallpaper, neon accent glow, cell translucency, collapse animation, and taskbar appearance in one click:

- **Twilight Sparkler · Neon Rose** *(Default)*: `#ff5296` neon rose border + converge animation + crystal-clear taskbar
- **Alpine Aurora · Frost Acrylic**: `#38bdf8` glacier cyan border + spiral bloom + frosted acrylic taskbar
- **Kyoto Dusk · Amber Floating**: `#f59e0b` warm amber border + ripple wave + floating pill taskbar
- **Misty Horizon · Pure Minimal**: Clean airy light backdrop + origami flip animation + clear taskbar

---

## Architecture & Project Structure

### System Pipeline

```text
┌──────────────────────────────────────────────────────────────────────┐
│                  HexDesk React + Vite Web Studio                     │
│  ┌─────────────────────┐   ┌──────────────────────────────────────┐  │
│  │ StudioSidebar       │   │ Live Desktop Preview Canvas          │  │
│  │ · Groups & Icons    │──▶│ · HoneycombCluster (Snap/Hover/Anim) │  │
│  │ · Motion & Styling  │   │ · TransparentTaskbar (Live Modes)    │  │
│  │ · Taskbar & Themes  │   │ · WallpaperBackdrop / DemoWindow     │  │
│  └─────────────────────┘   └──────────────────────────────────────┘  │
└───────────────────────────────────┬──────────────────────────────────┘
                                    │  Click "Download Windows App"
                                    ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   Export & Native Packaging Pipeline                 │
│  iconRasterizer (SVG / Upload / Emoji → 96×96 Full-Color PNG B64)    │
│           │                                                          │
│           ▼                                                          │
│  exporters.ts ─┬─▶ HexDesk_Windows桌面美化.bat (ASCII Launcher)       │
│                ├─▶ HexDesk_App.ps1 (WPF Hex + Control Center + Win32)│
│                ├─▶ HexDesk_*.ini (Rainmeter Skin)                    │
│                └─▶ TranslucentTB_settings.json (Taskbar Config)      │
└──────────────────────────────────────────────────────────────────────┘
```

### Repository Layout

```text
.
├── index.html                        # Entry HTML & metadata
├── metadata.json                     # App name and description metadata
├── package.json                      # Dependencies & npm scripts
├── vite.config.ts                    # Vite + Tailwind CSS v4 config
├── README.md / README.en.md          # Bilingual documentation (ZH / EN)
├── CHANGELOG.md                      # Semantic version changelog
├── LICENSE                           # MIT License
└── src/
    ├── App.tsx                       # Global config state, drag-drop, release & hex swap logic
    ├── index.css                     # Tailwind CSS entry, hex clip-path & dot-matrix utilities
    ├── types/desktop.ts              # TypeScript interfaces for cells, groups, taskbar & themes
    ├── data/presets.ts               # Default honeycomb layouts, 4 theme presets & color swatches
    ├── components/
    │   ├── HoneycombCluster.tsx      # Pointy-top axial grid math, magnetic snap & animations
    │   ├── TransparentTaskbar.tsx    # Interactive Windows 11 transparent taskbar preview
    │   ├── StudioSidebar.tsx         # Collapsible 4-tab customization studio sidebar
    │   ├── DownloadAppModal.tsx      # Windows app & config pack exporter modal
    │   ├── DesktopIcons.tsx          # 20+ vector icons & custom upload/emoji renderer
    │   ├── WallpaperBackdrop.tsx     # 4 layered SVG scenic wallpapers & custom image support
    │   └── DemoWindow.tsx            # Draggable light window to test taskbar transparency
    └── utils/
        ├── iconRasterizer.ts         # Rasterizes vector/image/emoji icons into 96×96 PNGs
        └── exporters.ts              # Generates standalone Windows .bat/.ps1, Rainmeter & TTB files
```

---

## Local Development & Deployment

### Prerequisites

- **Node.js** >= 18 (20 LTS recommended)
- **npm**, **pnpm**, or **bun**

### Setup & Run

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>

# 2. Install dependencies
npm install

# 3. Start the dev server (http://localhost:3000)
npm run dev
```

### Build & Type Check

```bash
# TypeScript type checking
npm run lint

# Production build (outputs to dist/)
npm run build

# Preview production build locally
npm run preview
```

### Deployment

HexDesk is a pure client-side SPA. Deploy the generated `dist/` folder directly to **GitHub Pages**, **Vercel**, **Netlify**, or **Cloudflare Pages** with zero backend configuration required.

---

## Windows Desktop App Guide

1. Customize your honeycomb layout, icons, glow colors, and animations in the web studio.
2. Click **"下载 Windows 应用" (Download Windows App)** in the top bar and download `HexDesk_Windows桌面美化.bat`.
3. Double-click the `.bat` file on Windows 10 or Windows 11 (uses built-in PowerShell + WPF; no third-party runtime needed):
   - Automatically stops any previous HexDesk instance to avoid background conflicts.
   - Displays the glowing full-color honeycomb overlay alongside the native **HexDesk Control Center** window and a hexagonal system tray icon.
4. **Daily Controls**:
   - **Drag any outer hexagon** to magnetically snap or swap positions (auto-saved).
   - **Drag desktop shortcuts, `.exe` files, or folders onto the center hub** to auto-extract their real Windows shell icons and add new cells.
   - **Right-click any hexagon** to release the app back to your Windows desktop.
   - **Re-open Control Center** anytime via left-click on the tray icon or right-click on the center hub.

> [!TIP]
> Runtime state and stashed `.lnk` shortcuts are safely stored in `%APPDATA%\HexDesk\` (`cells_state.json` and `Vault\`). Your original executables and files are never deleted.

---

## Syncing to Your GitHub Repository

### Option 1: One-Click Workspace Sync (Fastest)

Click the **Save to GitHub** button in the top-right toolbar of the workspace, authorize your GitHub account, and pick a new or existing repository to push everything directly.

### Option 2: Manual Git Push from Local Machine

If you downloaded the project archive locally, run the following commands in the project root:

```bash
git init
git branch -M main
git add .
git commit -m "feat: initial commit of HexDesk desktop beautifier"
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## Troubleshooting & FAQ

### 1. My Windows "Automatically hide the taskbar" setting stopped working. How do I fix it?

HexDesk includes built-in **Auto-Hide Taskbar protection (`SHAppBarMessage`)**:
- Whenever Windows Auto-Hide is enabled, HexDesk automatically disables native Win32/DWM background polling and suppresses tray balloon popups that would force the taskbar to stay open.
- If an older instance previously jammed your taskbar open, run the latest `.bat` and click the blue **"一键修复系统自动隐藏任务栏" (Fix Auto-Hide Taskbar)** button in the Control Center (or tray menu). It cleanly resets taskbar attributes and refreshes `explorer.exe`, restoring auto-hide within ~1 second.

### 2. Taskbar transparency buttons have no visible effect on Windows 11 22H2 / 23H2 / 24H2?

Recent Windows 11 builds use an XAML taskbar that can override legacy Win32 transparency APIs. Click the rose button inside the HexDesk Control Center to install and auto-configure **TranslucentTB** from Microsoft Store. Once active, HexDesk syncs its settings directly with TranslucentTB while preserving full Auto-Hide compatibility.

### 3. Windows SmartScreen displays "Windows protected your PC" when running the `.bat`?

Because the `.bat` file is generated dynamically in your browser without a commercial Authenticode signature, Windows SmartScreen warns on first launch. Click **"More info" → "Run anyway"**, or download the plain-text `HexDesk_App.ps1` script to inspect the code first.

### 4. How do I completely exit HexDesk and restore the default taskbar?

Click **"退出并还原任务栏" (Exit & Restore Taskbar)** in the Control Center or system tray menu. HexDesk saves your honeycomb layout, resets taskbar styling to system defaults, and exits cleanly.

---

## License

Released under the [MIT License](./LICENSE). Feel free to use, customize, and distribute.
