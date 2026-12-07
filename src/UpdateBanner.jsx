import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRegisterSW } from 'virtual:pwa-register/react';
import translations from './translations.json';

const POLL_INTERVAL_MS = 60 * 60 * 1000; // 60 minutes
let updatePollInterval;

const UpdateBanner = ({ language = 'en' }) => {
  const [releaseInfo, setReleaseInfo] = useState(null);
  const t = translations[language] ?? translations.en;

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration && !updatePollInterval) {
        updatePollInterval = window.setInterval(() => {
          registration.update();
        }, POLL_INTERVAL_MS);
      }
    },
  });

  useEffect(() => {
    if (!needRefresh) return;
    let cancelled = false;
    fetch('/release-info.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.version) setReleaseInfo(data);
      })
      .catch(() => {
        // Offline or release-info unavailable — keep fallback copy
      });
    return () => { cancelled = true; };
  }, [needRefresh]);

  return (
    <AnimatePresence>
      {needRefresh && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="fixed z-60 bottom-0 left-0 right-0 sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-sm"
        >
          <div className="relative bg-gray-900 dark:bg-gray-800 text-white rounded-t-2xl sm:rounded-2xl shadow-2xl p-4 safe-bottom sm:pb-4 border border-violet-500/40">
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="absolute top-3 right-3 p-1 rounded-full text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
              aria-label="Close"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="flex items-start gap-3 pr-6">
              <div className="w-9 h-9 shrink-0 rounded-lg bg-linear-to-br from-cyan-500 via-violet-600 to-pink-500 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                </svg>
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold leading-tight">
                  {t.updateTitle ?? 'Update available'}
                  {releaseInfo?.version ? ` · v${releaseInfo.version}` : ''}
                </h3>
                <p className="text-xs text-gray-300 mt-0.5 leading-snug">
                  {releaseInfo?.note || (t.updateDescription ?? 'A new version of GetQR is ready.')}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateServiceWorker(true)}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-violet-600 rounded-lg hover:bg-violet-500 transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 focus:ring-offset-gray-900"
              >
                {t.updateButton ?? 'Update'}
              </button>
              <button
                type="button"
                onClick={() => setNeedRefresh(false)}
                className="px-3 py-2 text-xs text-gray-400 hover:text-white transition-colors"
              >
                {t.updateLater ?? 'Later'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default UpdateBanner;
