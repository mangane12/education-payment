'use client';

import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

export function PWAInstallButton({
  variant = 'header',
  className = '',
}: {
  variant?: 'header' | 'row';
  className?: string;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'row' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs min-h-9 rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-sm ${className}`}
        >
          <Download className="w-3.75 h-3.75 shrink-0" aria-hidden="true" />
          <span>{isInstallable ? "Installer l'app" : 'Installer sur iOS'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label={isInstallable ? "Installer l'application" : 'Installer sur iOS'}
          title={isInstallable ? "Installer l'application" : 'Installer sur iOS'}
          className={`inline-flex items-center justify-center gap-gutter-xs w-10 h-10 md:w-auto md:px-gutter-md rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low transition-colors font-label text-label-md shrink-0 ${className}`}
        >
          <Download className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">
            {isInstallable ? 'Installer' : 'Installer iOS'}
          </span>
        </button>
      )}

      <AnimatePresence>
        {showIOSGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-scrim p-0 sm:p-gutter-lg"
            onClick={() => setShowIOSGuide(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-105 rounded-t-lg sm:rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between gap-gutter-md">
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  Installer sur iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
                <li className="flex items-start gap-gutter-sm">
                  <span className="inline-flex items-center justify-center w-5.5 h-5.5 rounded-full bg-light-surface-container text-light-primary font-mono text-mono-sm shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Appuyez sur le bouton{' '}
                    <strong className="text-light-on-surface inline-flex items-center gap-1">
                      Partager
                      <Share className="w-3.5 h-3.5 inline" aria-hidden="true" />
                    </strong>{' '}
                    dans la barre d&apos;outils de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <span className="inline-flex items-center justify-center w-5.5 h-5.5 rounded-full bg-light-surface-container text-light-primary font-mono text-mono-sm shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Faites défiler vers le bas et sélectionnez{' '}
                    <strong className="text-light-on-surface">
                      Sur l&apos;écran d&apos;accueil
                    </strong>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <span className="inline-flex items-center justify-center w-5.5 h-5.5 rounded-full bg-light-surface-container text-light-primary font-mono text-mono-sm shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    Validez avec{' '}
                    <strong className="text-light-on-surface">Ajouter</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-11 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
              >
                Compris
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
