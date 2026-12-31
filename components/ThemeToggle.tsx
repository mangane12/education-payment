'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider';

export function ThemeToggle({
  variant = 'icon',
  className = '',
}: {
  variant?: 'icon' | 'row';
  className?: string;
}) {
  const { toggleTheme } = useTheme();

  if (variant === 'row') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Changer de thème"
        className={`w-full inline-flex items-center justify-between gap-gutter-sm px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition-colors font-label text-label-sm ${className}`}
      >
        <span className="inline-flex items-center gap-gutter-xs">
          <Moon className="w-3.75 h-3.75 dark:hidden" aria-hidden="true" />
          <Sun
            className="w-3.75 h-3.75 hidden dark:inline-block"
            aria-hidden="true"
          />
          <span className="dark:hidden">Mode sombre</span>
          <span className="hidden dark:inline">Mode clair</span>
        </span>
        <span
          aria-hidden="true"
          className="relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full bg-light-surface-container-highest dark:bg-light-primary transition-colors"
        >
          <span className="inline-block h-3.5 w-3.5 rounded-full bg-light-surface-container-lowest dark:bg-light-on-primary translate-x-0.5 dark:translate-x-4 transition-transform" />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Basculer entre le mode clair et le mode sombre"
      title="Mode clair / sombre"
      className={`inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors shrink-0 ${className}`}
    >
      <Moon className="w-4.5 h-4.5 dark:hidden" aria-hidden="true" />
      <Sun
        className="w-4.5 h-4.5 hidden dark:inline-block"
        aria-hidden="true"
      />
    </button>
  );
}
