<div id="header" align="center">
<img src="./public/getqr-logo.svg" alt="GetQR Logo" title="GetQR Logo" width="120">

# GetQR &middot; ![Release Status](https://img.shields.io/badge/release-v2.3.1-brightgreen) [![npm version](https://img.shields.io/npm/v/react.svg?style=flat)](https://www.npmjs.com/package/react) ![Bun](https://img.shields.io/badge/Bun-%23000000.svg?style=flat&logo=bun&logoColor=white) [![GitHub license](https://img.shields.io/badge/license-MIT-lightgrey.svg)](LICENSE)
A simple and powerful QR code generator crafted with React 19, Tailwind CSS v4, and Framer Motion.

<img src="./public/cover.png" alt="Cover" title="GetQR">
</div>

## :gear: Install & Run

You'll need [Bun](https://bun.sh) installed:

```bash
# Install dependencies
bun install

# Run the application
bun dev

# Build for production
bun run build

# Preview production build (for testing PWA service worker & update banner)
bun run preview

# Generate PWA icons from SVG source
bun run generate-pwa-assets

# Create a versioned release (bumps versions, writes release-info.json, builds, commits & tags)
bun run release 2.3.0 --note "Release summary" [--force] [--push]
```

## :star2: Main features

**QR Code Generation (fully offline, zero external API):**
* Client-side QR generation via [qr-code-styling](https://github.com/kozakdenys/qr-code-styling) + built-in ISO/IEC 18004 EC-Level-H 3×3 sub-pixel engine — no network required
* **Full-bleed Background Image QR codes** (Visual Codes 3×3 sub-pixel center-dot blending) with **5 modes**: Classic, Pixel 3×3, Adaptive, Halo, and Duotone
* Live controls for Zoom, Dot Size (25%–50%), Image Blend, drag-to-pan X/Y directly on the preview, Brightness, Contrast, Quiet Zone, pattern protection, rounded finders, and optional custom module/frame colors
* **6 QR module styles**: square, dots, rounded, extra-rounded, classy, classy-rounded
* One-click style cycle button with a live shape indicator icon (cycles module styles, or background blend modes when a background image is active)
* 4 gradient colour overlays (Violet, Amber, Ocean, Sunset) — works on both standard and background-image QR codes
* Rounded-corner toggle and inverted-colour toggle
* Segmented **Logo / Background** media panel with drag-and-drop upload (can combine both simultaneously)
* All styles fully composited in preview, PNG download (200/500/1000px), vector SVG download, copy, and share

**Frontend / UI:**
* React 19
* Tailwind CSS v4
* Framer Motion (preloader + zoom-in entrance)
* PWA — fully offline, installable, smart install banner (shared store, iOS/iPadOS detection, 30s engagement delay, 7-day snooze / permanent dismiss), update banner (`registerType: 'prompt'` + hourly polling + live `release-info.json`), safe-area insets
* Automated release script (`bun run release <x.y.z> --note "..."`)
* IndexedDB per-tab form, logo, and background persistence (Continue / Discard)
* i18n: English, Spanish, Portuguese, Italian, Chinese — all UI strings, tooltips, and Privacy Policy translated
* Dark mode with localStorage persistence and SVG toggle icons (Heroicons)
* QR code scanner with live camera, flip button, and inverted-code support
* Privacy Policy page with SPA navigation (translated in all 5 languages)
* Telegram WebApp support

## :shipit: Special Thanks
* To a great and wise mentor in all things computer-related, Jaimes.

## :brain: Acknowledgments

*"Whoever loves discipline loves knowledge, but whoever hates correction is stupid."*