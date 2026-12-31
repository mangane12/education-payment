'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  formatDateDDMMYYYY,
  formatFCFA,
  formatMonthLabel,
  formatOwedMonthsList,
} from '@/lib/format';
import type { Course, StudentMonthSummary } from '@/lib/types';

export function QuickPayModal({
  course,
  summary,
  activeMonthKey,
  onClose,
  onConfirm,
}: {
  course: Course;
  summary: StudentMonthSummary | null;
  activeMonthKey: string;
  onClose: () => void;
  onConfirm: (summary: StudentMonthSummary) => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const monthsLabel = summary
    ? summary.owedMonths.length === 1
      ? formatMonthLabel(summary.owedMonths[0])
      : formatOwedMonthsList(summary.owedMonths)
    : formatMonthLabel(activeMonthKey);

  const today = formatDateDDMMYYYY();

  async function handleConfirm() {
    if (!summary) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(summary);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer le paiement."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {summary && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-scrim p-0 sm:p-gutter-lg"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-110 bg-light-surface-container-lowest rounded-t-lg sm:rounded-lg border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-start justify-between gap-gutter-md">
              <div>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  {summary.student.name}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {summary.student.grade} · {formatFCFA(course.monthlyFee)} / mois
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Mois concernés
                </span>
                <span className="font-label text-label-md text-light-on-surface text-right">
                  {monthsLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Date d&apos;encaissement
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                  {today}
                </span>
              </div>
              <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant mt-gutter-xs">
                <span className="font-title text-title-md text-light-on-surface">
                  Montant à encaisser
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  {formatFCFA(summary.totalOwedAmount)}
                </span>
              </div>
            </div>

            {error && (
              <p role="alert" className="font-body text-body-md text-light-error">
                {error}
              </p>
            )}

            <div className="grid grid-cols-2 gap-gutter-md">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="inline-flex items-center justify-center min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirm()}
                className="inline-flex items-center justify-center min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Validation…' : 'Confirmer'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
