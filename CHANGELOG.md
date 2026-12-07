# Changelog

All notable changes to GetQR are documented here.  
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [2.3.0] — 2026-12-06

### Added

#### Full-Bleed Background Image QR Codes (3×3 Sub-Pixel Engine)
- **`src/qrBackgroundEngine.js`** — zero-dependency, 100% client-side ISO/IEC 18004 QR encoder (Byte mode, Error Correction Level H, Versions 1–25) paired with a 3×3 sub-pixel center-anchor renderer inspired by Visual Codes / `visual-qrcode` / QArt.
- **5 background blending modes**:
  - **Classic** — full-bleed photo with centered circular dots (default 35% module width) and 100% solid Finder, Timing, Alignment, and Format patterns.
  - **Pixel 3×3** — crisp square `[1,1]` center sub-pixels and sharp square structural anchors.
  - **Adaptive** — samples underlying photo luminance per module, keeping matching dots subtle and reinforcing clashing cells automatically.
  - **Halo** — adds a translucent polarity-matched tile behind each center dot for maximum print and low-light reliability.
  - **Duotone** — harmonizes busy photos into the active Dark/Light color palette beneath the 3×3 dot grid.
- **`src/BackgroundPanel.jsx`** — KISS right-column background uploader and controls:
  - Drag-and-drop / click upload with automatic client-side image optimization (max 1400px) for smooth 60fps rendering and lightweight IndexedDB storage.
  - Quick mode pills + 3 core sliders (**Zoom**, **Dot Size**, **Image Blend**).
  - Collapsible **Fine-tune** drawer for **Pan X/Y**, **Brightness**, **Contrast**, **Quiet Zone**, **Protect timing & alignment**, **Rounded finders**, and optional **Custom colors** (Dark / Light / Frame).
  - Direct **drag-to-pan** on the live QR preview canvas (desktop pointer & mobile touch).
- **Full Pipeline & Feature Harmony (Zero Caveats)**:
  - Works seamlessly with **all existing GetQR features**: Invert (`isNegative`, including swapping custom colors), all 4 **Gradient presets** applied to dark modules & finders, **Rounded corners**, **Center Logo overlay** (drawn on top with a clean contrast backing pad within EC Level H 30% recovery), and the **Style cycle button** (cycles background modes when a background image is active).
  - Full export support across **PNG (200 / 500 / 1000px)**, **Vector SVG** (embedded rasterized background layer + crisp vector modules/finders/logo + `<clipPath>`), **Copy to Clipboard**, **Web Share API**, and **Telegram WebApp**.
  - Automatically upgrades default `200px` resolution to `1000px` on background upload so exported photo QR codes remain crisp and scannable.
- **Segmented Media Panel (`Logo` | `Background`)** — unified right-column switcher with active-indicator dots across vCard, Text, and URL tabs, keeping the layout clean and uncluttered.
- **IndexedDB Persistence** — per-tab auto-save, Continue, and Discard now persist and restore background image & settings alongside form fields and logo.
- **Full i18n Coverage** — 34 new translation keys added across all 5 languages (`en`, `es`, `pt`, `it`, `zh`).

#### PWA Upgrade & Release Automation
- **Service Worker (`registerType: 'prompt'`)** — switched `vite-plugin-pwa` to `'prompt'` with `injectRegister: false` (single registration path via `useRegisterSW`), `workbox-window` installed, `cleanupOutdatedCaches: true`, `release-info.json` / `releases.json` excluded from precache & navigation fallback, and `devOptions.enabled: false` (test SW via `bun run preview`).
- **Update Banner (`src/UpdateBanner.jsx`)** — notifies users when a new Service Worker is available, fetches live `/release-info.json` (`cache: 'no-store'`) to show version + release note, includes deduplicated 60-minute update polling in `onRegisteredSW`, and is translated in all 5 languages.
- **Hardened Smart Install Banner (`src/lib/pwaDismiss.js`, `src/hooks/usePwaInstall.js`, `src/InstallBanner.jsx`)** — shared module-level store (`useSyncExternalStore`), single-use `beforeinstallprompt` release with `try/catch` fallback, `appinstalled` permanent dismiss, iPadOS (`MacIntel` + touch) detection, `standalone` + `minimal-ui` suppression, 30-second engagement delay, `try/catch`-safe 7-day snooze vs. permanent dismiss policy, and safe-area bottom insets across all fixed banners.
- **Release Script (`scripts/release.js`)** — `bun run release <x.y.z> --note "..." [--force] [--push]` validates Git & tags, bumps `package.json` / `index.html` / `README.md`, writes `public/release-info.json` & `public/releases.json` before build, runs fail-fast `bun run build`, and creates the commit and SemVer tag via `execFileSync`.

### Changed
- Unified the duplicated QR preview + customization + actions markup across vCard, Text, and URL tabs into a shared render helper in `src/App.jsx`, preventing unnecessary component remounts while adjusting sliders.
- Updated `index.html` metadata and JSON-LD structured data (`softwareVersion: 2.3.0`).

---

## [2.2.0] — 2026-04-04

### Added

#### Full Offline QR Generation
- **Eliminated all `api.qrserver.com` dependencies** — every QR code (preview, PNG download, SVG download, copy, share) is now generated entirely client-side via `qr-code-styling`.
- **`getRawQRData()` helper** — centralises raw data resolution for all tab types (vCard, text, URL).
- **`MiniQRPreview` component** — lightweight 40×40 canvas-based QR preview used in the `ResolutionSelector`, replacing the old API-fetched `<img>`.
- Precache size: **22 entries, 707 KB** (~200 KB gzipped network transfer). Zero runtime network requests after install.

#### Privacy Policy — Full i18n
- All Privacy Policy content translated into all 5 languages (en, es, pt, it, zh) via dedicated translation keys.
- Footer links ("Contribute", "MIT License") now use translated keys.
- Privacy Policy page links use gradient styling matching the app brand.

### Changed

#### Dark Mode Toggle
- **Emoji → SVG** — replaced invisible emoji sun/moon (`🌞`/`🌜`) with **Heroicons outline** SVG icons (sun with rays, crescent moon). Renders reliably on all platforms.
- **Theme persistence fix** — removed the system `prefers-color-scheme` change listener that was overriding the user's manual toggle. `localStorage` value now persists correctly across reloads, PWA restarts, and offline usage. System preference is only used as an initial fallback for first-time visitors.

#### vCard Tab — Conditional Panel
- `ResolutionSelector` (colour/style controls) on the vCard tab now appears only after first and last name are entered, matching the behaviour of the Text and URL tabs.

#### Workbox Configuration
- Removed `runtimeCaching` for `api.qrserver.com` (no longer needed).
- Simplified to precache-only strategy — all assets served from service worker cache.

### Removed
- **`getQRCodeUrl()` function** — deleted; was the sole entry point to the external QR API.
- **7 dead assets** from `public/`: `chinchillaqr.svg`, `chinchillaqr.webp`, `chinchillaqr_hd.webp`, `chinchillaqr_ti.webp`, `chinchillaqr_wbg.webp`, `favicon-16x16.png`, `favicon-32x32.png` (−252 KB from precache).

---

## [2.1.0] — 2026-04-03

### Added

#### QR Module Style Cycling
- **`qr-code-styling` v1.9.2** added as a runtime dependency for client-side QR module rendering.
- **6 QR dot styles** selectable via a single cycle button: `square` (default), `dots`, `rounded`, `extra-rounded`, `classy`, `classy-rounded`.
- **`StyleDotIcon`** — a tiny dynamic 2×2 SVG grid whose shape updates live to reflect the active style (circles for dots, progressively rounded rectangles for rounded variants, sharp squares for square/classy). Provides instant visual feedback without any text label.
- **`QR_STYLES` constant** at module level; each entry carries `id` and `labelKey` for clean i18n lookup.
- **`qrStyle` state** (`useState('square')`) added to the App component.
- **`cycleStyle()`** function cycles through all six styles in order on each button click.
- Style button placed to the right of the rounded-corners toggle in `ResolutionSelector`; turns blue and scales up when any non-square style is active.

#### Styled QR — Full Pipeline Support
- **Preview (`QRImage`)**: rewritten as a proper React hook component. When `qrStyle !== 'square'`, `qr-code-styling` renders a `<canvas>` into a `div` ref. All existing overlays (gradient, logo, rounded clip) still apply on top via the same absolute-position layer stack.
- **PNG download / copy / share (`generateQRCanvas`)**: non-square styles call `qrCode.getRawData('png')` to produce the base image, then the unchanged gradient → logo compositing pipeline runs over it.
- **SVG download (`downloadQR`)**: non-square styles call `qrCode.getRawData('svg')` instead of the `qrserver.com` API; the identical gradient `<linearGradient>`, logo `<image>`, and rounded `<clipPath>` injection is then applied to the resulting SVG text.
- `rawData` prop added to all three `<QRImage>` usages (vcard, text, url tabs) so the hook has the decoded content string it needs.

#### Button Layout
- The `ResolutionSelector` control row is now split into two visually distinct groups using `justify-between`:
  - **Left** — gradient color swatches (no-gradient + 4 presets).
  - **Right** — rounded-corners toggle + style cycle button.
- Removed the hard-coded vertical separator `div`; the flex spacing does the job.

#### i18n — Tooltip Coverage
- **11 new translation keys** added to all 5 languages (en, es, pt, it, zh):
  - Gradient names: `gradientViolet`, `gradientAmber`, `gradientOcean`, `gradientSunset`
  - QR style names: `styleSquare`, `styleDots`, `styleRounded`, `styleExtraRounded`, `styleClassy`, `styleClassyRounded`
  - Style button prefix: `qrStyleLabel` ("Style" / "Estilo" / "Stile" / "风格")
- `GRADIENT_PRESETS` entries: `label` field replaced by `labelKey` pointing to the translation map.
- `QR_STYLES` entries: `label` field replaced by `labelKey`.
- All gradient swatch `title` attributes and the style cycle button `title` attribute now resolve through `translations[selectedLanguage][key]`.

---

### Fixed

#### Canvas Rendering
- **Logo blending on colored QR codes** — gradient pixel-processing in `generateQRCanvas` now runs *before* the logo is composited onto the canvas. Previously the gradient recolored logo pixels too, making the logo invisible on colored backgrounds. Now matches the SVG download behaviour where the gradient `<rect>` sits below the logo `<image>`.
- **`ObjectURL` memory leak** — `URL.revokeObjectURL()` is now called in both `onload` and `onerror` handlers of the image loader. Refactored into a shared `blobToImg()` helper used by both the API path and the `qr-code-styling` path.

#### SVG Download
- **Rounded corners + gradient conflict** — replaced CSS `clip-path` on the SVG wrapper with a native SVG `<clipPath>` element and `<g clip-path="…">` group wrapping. `mix-blend-mode` on the gradient `<rect>` now works correctly inside the clipped group (CSS `clip-path` suppresses `mix-blend-mode` in most browsers).

#### Persistence (IndexedDB)
- **Logo changes not triggering auto-save** — `logoData` added as a dependency to all three `useEffect` auto-save hooks (vcard, text, url). Logo uploads and removals are now persisted.
- **`handleDiscard` clearing logo across unrelated tabs** — logo state is only set to `null` when the saved data for that specific tab actually contained a logo.

#### QR Scanner
- **Inverted QR codes not decoded** — `jsQR` option `inversionAttempts` set to `'attemptBoth'`, enabling detection of both normal and colour-inverted QR codes in a single decode pass.

#### Telegram WebApp
- **`btoa` call-stack overflow on large PNG downloads** — replaced `String.fromCharCode(...new Uint8Array(buffer))` (spread of large typed array into function arguments) with a character-by-character `for` loop to avoid hitting the JS call-stack limit.

---

### Changed

#### Scanner UX
- **Start Camera button color** changed from `bg-violet-600` to `bg-blue-500` / `hover:bg-blue-600` to match the "Save to Photos" button and the overall blue brand colour.
- **Camera viewport theming** — all scanner states (idle, requesting, error) that were hardcoded to `bg-gray-900` now use `bg-gray-100 dark:bg-gray-900`, correctly adapting to light mode. Inner icon circle, error text, and error icon colours updated correspondingly.

---

## [2.0.0] — 2026-02-22

### Added
- **GetQR rebrand** — renamed from Chinchilla QR; new gradient SVG logo, updated manifest, meta tags, and PWA identity.
- i18n expanded to 5 languages: added Portuguese, Italian, and Chinese on top of existing English and Spanish.
- React 19 + Vite 6 + Tailwind CSS v4 migration; full codebase overhaul.
- PWA 2026 manifest: `id`, `launch_handler`, `display_override`, `categories`, `shortcuts` (3), `share_target`, `handle_links`.
- Workbox NetworkFirst cache for `api.qrserver.com` (7-day, 100 entries).
- IndexedDB per-tab form persistence with Continue / Discard restore banner.
- QR code scanner via `jsQR` with live camera feed, flip button, and URL open shortcut.
- Copy-to-clipboard and Web Share API integration.
- SVG download with inline gradient, logo, and rounded-corner injection.
- Framer Motion animated preloader + zoom-in app entrance.
- Dark mode flash-free initialisation from `localStorage`.

---

## [1.5.1] — 2025-03-13

### Fixed
- Telegram WebApp save context improvements to fix broken download interactions.

---

## [1.5.0] — 2025-02-24

### Added
- Telegram WebApp file download support via canvas export and base64 fallback.

---

## [1.4.0] — 2025-02-19

### Added
- Inverted-colour toggle: one-click button to flip QR foreground and background colours.

---

## [1.3.0] — 2025-02-02

### Added
- Logo upload and compositing in the centre of the QR code.
- Drag-and-drop file upload for the logo.
- 1000 px resolution option.
- Improved overall layout.

---

## [1.2.0] — 2025-02-02

### Added
- Position (Work) and Company fields to the vCard contact form.

---

## [1.1.0] — 2025-01-12

### Added
- User settings (dark mode, language) persisted to `localStorage`.

---

## [1.0.0] — 2025-01-12 *(initial release — Chinchilla QR)*

### Added
- React single-page app with three QR tabs: Contact (vCard 3.0), Text, URL.
- QR code generation via `api.qrserver.com` (PNG + SVG formats, multiple resolutions).
- Gradient colour overlays (Violet, Amber, Ocean, Sunset) with `mix-blend-mode`.
- Rounded-corner toggle for QR preview and downloads.
- i18n: English and Spanish.
- Dark mode.
