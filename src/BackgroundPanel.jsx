import React, { useState } from 'react';
import { BG_MODES, DEFAULT_BG_SETTINGS, optimizeUploadedImage } from './qrBackgroundEngine';

const SliderRow = ({ label, value, display, min, max, onChange }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-xs">
      <span className="text-gray-600 dark:text-gray-300">{label}</span>
      <span className="font-mono tabular-nums text-gray-500 dark:text-gray-400">{display}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(parseInt(e.target.value, 10))}
      className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-600 accent-blue-500"
    />
  </div>
);

const BackgroundPanel = ({
  t,
  bgData,
  bgSettings,
  isNegative,
  onUploadBackground,
  onRemoveBackground,
  onUpdateSettings,
  onResetSettings,
}) => {
  const [showFineTune, setShowFineTune] = useState(false);

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const optimized = await optimizeUploadedImage(file, 1400);
      onUploadBackground(optimized);
    } catch {
      const reader = new FileReader();
      reader.onloadend = () => onUploadBackground(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const patch = (partial) => onUpdateSettings({ ...bgSettings, ...partial });

  if (!bgData) {
    return (
      <div
        className="relative p-6 rounded-lg border-2 border-gray-300 border-dashed transition-colors dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 group"
        onDragOver={(e) => {
          e.preventDefault();
          e.currentTarget.classList.add('border-blue-500');
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.currentTarget.classList.remove('border-blue-500');
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.currentTarget.classList.remove('border-blue-500');
          handleFile(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            handleFile(e.target.files[0]);
            e.target.value = '';
          }}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div className="flex flex-col justify-center items-center space-y-2">
          <svg
            className="w-8 h-8 text-gray-400 transition-colors dark:text-gray-500 group-hover:text-blue-500 dark:group-hover:text-blue-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <div className="text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              <span className="font-medium text-blue-500 cursor-pointer dark:text-blue-400">
                {t('clickToUpload')}
              </span>{' '}
              {t('dragDrop')}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
              {t('bgSupportedFormats')}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Uploaded thumbnail bar + Replace / Reset / Remove */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-gray-50 rounded-lg border border-gray-200 dark:bg-gray-700/60 dark:border-gray-600">
        <div className="flex items-center gap-2.5 min-w-0">
          <label className="relative shrink-0 w-9 h-9 rounded-md overflow-hidden border border-gray-300 dark:border-gray-500 cursor-pointer group" title={t('bgChangeImage')}>
            <img src={bgData} alt="" className="w-full h-full object-cover" />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                handleFile(e.target.files[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
          <span className="text-xs font-medium text-gray-700 dark:text-gray-200 truncate">
            {t('uploadedBackground')}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetSettings}
            className="text-xs font-medium text-gray-500 hover:text-blue-500 dark:text-gray-400 dark:hover:text-blue-400 transition-colors"
            title={t('bgReset')}
          >
            {t('bgReset')}
          </button>
          <button
            type="button"
            onClick={onRemoveBackground}
            className="flex items-center text-xs font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 transition-colors"
            title={t('removeBackground')}
          >
            <svg className="mr-0.5 w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            {t('removeBackground')}
          </button>
        </div>
      </div>

      {/* 5 Rendering Mode Pills */}
      <div className="flex flex-wrap gap-1.5">
        {BG_MODES.map((m) => {
          const active = bgSettings.mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => patch({ mode: m.id })}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                active
                  ? 'bg-blue-500 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              {t(m.labelKey)}
            </button>
          );
        })}
      </div>

      {/* 3 Core Sliders (always visible, KISS) */}
      <div className="space-y-2.5 pt-1">
        <SliderRow
          label={t('bgZoom')}
          value={bgSettings.zoom}
          display={`${bgSettings.zoom}%`}
          min={50}
          max={250}
          onChange={(zoom) => patch({ zoom })}
        />
        <SliderRow
          label={t('bgDotSize')}
          value={bgSettings.dotSize}
          display={`${bgSettings.dotSize}%`}
          min={25}
          max={50}
          onChange={(dotSize) => patch({ dotSize })}
        />
        <SliderRow
          label={t('bgOpacity')}
          value={bgSettings.opacity}
          display={`${bgSettings.opacity}%`}
          min={20}
          max={100}
          onChange={(opacity) => patch({ opacity })}
        />
      </div>

      {/* Collapsible Fine-Tune Disclosure */}
      <div className="pt-1 border-t border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={() => setShowFineTune((v) => !v)}
          className="flex items-center justify-between w-full py-1 text-xs font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
        >
          <span>{t('bgFineTune')}</span>
          <svg
            className={`w-4 h-4 transition-transform ${showFineTune ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showFineTune && (
          <div className="mt-2.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-3">
              <SliderRow
                label={t('bgPanX')}
                value={bgSettings.panX}
                display={`${bgSettings.panX}%`}
                min={-100}
                max={100}
                onChange={(panX) => patch({ panX })}
              />
              <SliderRow
                label={t('bgPanY')}
                value={bgSettings.panY}
                display={`${bgSettings.panY}%`}
                min={-100}
                max={100}
                onChange={(panY) => patch({ panY })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <SliderRow
                label={t('bgBrightness')}
                value={bgSettings.brightness}
                display={`${bgSettings.brightness}%`}
                min={40}
                max={160}
                onChange={(brightness) => patch({ brightness })}
              />
              <SliderRow
                label={t('bgContrast')}
                value={bgSettings.contrast}
                display={`${bgSettings.contrast}%`}
                min={40}
                max={180}
                onChange={(contrast) => patch({ contrast })}
              />
            </div>

            <SliderRow
              label={t('bgQuietZone')}
              value={bgSettings.quietZone}
              display={`${bgSettings.quietZone}`}
              min={1}
              max={4}
              onChange={(quietZone) => patch({ quietZone })}
            />

            <div className="space-y-1.5 pt-1 text-xs text-gray-700 dark:text-gray-300">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>{t('bgProtectPatterns')}</span>
                <input
                  type="checkbox"
                  checked={bgSettings.protectPatterns}
                  onChange={(e) => patch({ protectPatterns: e.target.checked })}
                  className="w-4 h-4 rounded accent-blue-500"
                />
              </label>

              {bgSettings.mode !== 'pixel' && (
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span>{t('bgRoundFinders')}</span>
                  <input
                    type="checkbox"
                    checked={bgSettings.roundFinders}
                    onChange={(e) => patch({ roundFinders: e.target.checked })}
                    className="w-4 h-4 rounded accent-blue-500"
                  />
                </label>
              )}

              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>{t('bgCustomColors')}</span>
                <input
                  type="checkbox"
                  checked={bgSettings.customColors}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    if (enabled && bgSettings.darkColor === DEFAULT_BG_SETTINGS.darkColor && isNegative) {
                      patch({ customColors: true, darkColor: '#ffffff', lightColor: '#000000', frameColor: '#000000' });
                    } else {
                      patch({ customColors: enabled });
                    }
                  }}
                  className="w-4 h-4 rounded accent-blue-500"
                />
              </label>
            </div>

            {bgSettings.customColors && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-400">
                  <span className="truncate">{t('bgDarkColor')}</span>
                  <input
                    type="color"
                    value={bgSettings.darkColor}
                    onChange={(e) => patch({ darkColor: e.target.value })}
                    className="w-full h-7 rounded border border-gray-300 dark:border-gray-600 cursor-pointer bg-transparent"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-400">
                  <span className="truncate">{t('bgLightColor')}</span>
                  <input
                    type="color"
                    value={bgSettings.lightColor}
                    onChange={(e) => patch({ lightColor: e.target.value })}
                    className="w-full h-7 rounded border border-gray-300 dark:border-gray-600 cursor-pointer bg-transparent"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-400">
                  <span className="truncate">{t('bgFrameColor')}</span>
                  <input
                    type="color"
                    value={bgSettings.frameColor}
                    onChange={(e) => patch({ frameColor: e.target.value })}
                    className="w-full h-7 rounded border border-gray-300 dark:border-gray-600 cursor-pointer bg-transparent"
                  />
                </label>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BackgroundPanel;
