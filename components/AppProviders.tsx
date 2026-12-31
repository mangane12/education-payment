'use client';

import React from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { AuthProvider } from './AuthProvider';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAServiceWorkerRegister } from './PWAServiceWorkerRegister';
import { ThemeProvider } from './ThemeProvider';
import { ToastProvider } from './ToastContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <PWAServiceWorkerRegister />
            {children}
            <OfflineIndicator />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
