'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly =
        "Une erreur est survenue lors de l'accès aux données. Veuillez réessayer.";
      if (
        this.state.message.includes('Quota exceeded') ||
        this.state.message.toLowerCase().includes('quota')
      ) {
        friendly =
          'Le quota quotidien de la base de données est temporairement atteint. Il sera réinitialisé demain (minuit heure du Pacifique).';
      } else if (
        this.state.message.includes('Missing or insufficient permissions') ||
        this.state.message.includes('Accès refusé')
      ) {
        friendly =
          "Accès refusé par les règles de sécurité. Vérifiez que vous êtes bien connecté avec votre compte Google.";
      }

      return (
        <div className="min-h-screen bg-light-surface flex items-center justify-center p-gutter-xl">
          <div className="max-w-115 w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-light-error-container text-light-on-error-container shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Carnet de Suivi
                </h2>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  Impossible de charger cette vue
                </p>
              </div>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                if (typeof window !== 'undefined') window.location.reload();
              }}
              className="inline-flex items-center justify-center gap-gutter-sm min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Recharger la page</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
