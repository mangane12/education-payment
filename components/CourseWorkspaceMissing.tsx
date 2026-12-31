'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen } from 'lucide-react';

export function CourseWorkspaceLoading() {
  return (
    <div className="min-h-screen bg-light-surface flex flex-col items-center justify-center gap-gutter-md p-gutter-xl">
      <span className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-light-surface-container text-light-primary animate-pulse">
        <BookOpen className="w-5 h-5" aria-hidden="true" />
      </span>
      <p className="font-label text-label-md text-light-on-surface-variant">
        Chargement du cours…
      </p>
    </div>
  );
}

export function CourseWorkspaceNotFound() {
  return (
    <div className="min-h-screen bg-light-surface flex items-center justify-center p-gutter-xl">
      <div className="max-w-110 w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md text-center">
        <h1 className="font-headline text-headline-md text-light-on-surface">
          Cours introuvable
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Ce cours n&apos;existe plus ou vous n&apos;y avez pas accès.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-gutter-xs min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Retour à mes cours</span>
        </Link>
      </div>
    </div>
  );
}
