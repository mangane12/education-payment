'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import type { StudentPaymentStatus } from '@/lib/types';

export function StatusBadge({
  status,
  arrearsCount = 0,
  labelOverride,
}: {
  status: StudentPaymentStatus;
  arrearsCount?: number;
  labelOverride?: string;
}) {
  if (status === 'arrears') {
    const label =
      labelOverride ??
      `${arrearsCount} ${arrearsCount > 1 ? 'arriérés' : 'arriéré'}`;
    return (
      <span
        role="status"
        className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm whitespace-nowrap"
      >
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  if (status === 'pending') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm whitespace-nowrap"
      >
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{labelOverride ?? 'En attente'}</span>
      </span>
    );
  }

  return (
    <span
      role="status"
      className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap"
    >
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{labelOverride ?? 'À jour'}</span>
    </span>
  );
}
