'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Minus, Plus, UserPlus } from 'lucide-react';
import { createStudentWithOptionalPayment } from '@/lib/dataService';
import {
  addMonths,
  formatFCFA,
  formatMonthLabel,
  getCurrentMonthKey,
} from '@/lib/format';
import { DEFAULT_GRADES } from '@/lib/types';
import { CourseWorkspaceShell } from './CourseWorkspaceShell';
import {
  CourseWorkspaceLoading,
  CourseWorkspaceNotFound,
} from './CourseWorkspaceMissing';
import { ThemeToggle } from './ThemeToggle';
import { useToast } from './ToastContext';
import { useCourseWorkspace } from './useCourseWorkspace';

export function AddStudentView({ courseId }: { courseId: string }) {
  const router = useRouter();
  const {
    course,
    students,
    payments,
    loading,
    notFound,
    uid,
  } = useCourseWorkspace(courseId);
  const { showToast } = useToast();

  const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);
  const startMonthOptions = useMemo(() => {
    return [0, -1, -2, -3, -4].map((offset) => {
      const key = addMonths(currentMonthKey, offset);
      return { key, label: formatMonthLabel(key) };
    });
  }, [currentMonthKey]);

  const [name, setName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [grade, setGrade] = useState<string>('3ème');
  const [selectedStartMonth, setSelectedStartMonth] =
    useState<string>(currentMonthKey);
  const [initialStatus, setInitialStatus] = useState<'pending' | 'paid'>(
    'pending'
  );
  const [priorArrears, setPriorArrears] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) return <CourseWorkspaceLoading />;
  if (notFound || !course) return <CourseWorkspaceNotFound />;

  // Effective startMonth encodes priorArrears seamlessly
  const effectiveStartMonth = addMonths(selectedStartMonth, -priorArrears);
  const currentMonthLabel = formatMonthLabel(currentMonthKey);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!uid || !course) return;
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Veuillez saisir le nom complet de l'élève.");
      return;
    }

    setSubmitting(true);
    try {
      await createStudentWithOptionalPayment({
        uid,
        course,
        name: trimmedName,
        grade,
        parentPhone: parentPhone.trim(),
        startMonth: effectiveStartMonth,
        payCurrentMonthNow: initialStatus === 'paid',
        currentMonthKey,
        existingStudents: students,
        existingPayments: payments,
      });
      showToast(`${trimmedName} (${grade}) enregistré`);
      router.push(`/cours/${course.id}/eleves`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer l'élève."
      );
      setSubmitting(false);
    }
  }

  return (
    <CourseWorkspaceShell course={course} activeSection="eleves">
      {/* Contextual Top Bar */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md min-w-0">
          <Link
            href={`/cours/${course.id}/eleves`}
            aria-label="Retour à la liste des élèves"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface truncate">
              Ajouter un élève
            </h1>
            <p className="font-label text-label-sm md:text-label-md text-light-on-surface-variant tabular-nums">
              Tarif mensuel : {formatFCFA(course.monthlyFee)}
            </p>
          </div>
        </div>
        <ThemeToggle variant="icon" className="md:hidden" />
      </header>

      {/* Main Form */}
      <main className="flex-1 px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl max-w-195 w-full">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-gutter-lg md:gap-gutter-xl"
        >
          {/* Section 1: Identity */}
          <section
            aria-label="Informations de l'élève"
            className="p-gutter-lg md:p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-lg"
          >
            <h2 className="font-title text-title-md text-light-on-surface">
              Identité
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="student-name"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Nom complet
                </label>
                <input
                  id="student-name"
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex : Salif Coulibaly"
                  className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="student-phone"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Téléphone parent (optionnel)
                </label>
                <input
                  id="student-phone"
                  type="tel"
                  maxLength={40}
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="Ex : +221 77 000 00 00"
                  className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                Classe
              </span>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                {DEFAULT_GRADES.map((g) => {
                  const selected = grade === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGrade(g)}
                      aria-pressed={selected}
                      className={`inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                        selected
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      <span>{g}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Section 2: Initial Payment Status */}
          <section
            aria-label="Situation de paiement"
            className="p-gutter-lg md:p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-lg"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                Situation initiale
              </h2>
              <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                {formatFCFA(course.monthlyFee)} / mois
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="start-month"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Mois de début
                </label>
                <select
                  id="start-month"
                  value={selectedStartMonth}
                  onChange={(e) => setSelectedStartMonth(e.target.value)}
                  className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  {startMonthOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  Mois en cours ({currentMonthLabel})
                </span>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setInitialStatus('pending')}
                    aria-pressed={initialStatus === 'pending'}
                    className={`min-h-11 px-gutter-md py-gutter-sm rounded-md border font-label text-label-md text-center transition-colors ${
                      initialStatus === 'pending'
                        ? 'border-light-primary bg-light-surface-container-low text-light-primary'
                        : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    En attente
                  </button>
                  <button
                    type="button"
                    onClick={() => setInitialStatus('paid')}
                    aria-pressed={initialStatus === 'paid'}
                    className={`min-h-11 px-gutter-md py-gutter-sm rounded-md border font-label text-label-md text-center transition-colors ${
                      initialStatus === 'paid'
                        ? 'border-light-primary bg-light-surface-container-low text-light-primary'
                        : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    Payé ce jour
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
              <div>
                <p className="font-label text-label-md text-light-on-surface">
                  Arriérés antérieurs
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                  {formatFCFA(priorArrears * course.monthlyFee)} d&apos;arriéré
                  {priorArrears > 0
                    ? ` (depuis ${formatMonthLabel(effectiveStartMonth)})`
                    : ''}
                </p>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  aria-label="Diminuer les arriérés"
                  onClick={() => setPriorArrears((v) => Math.max(0, v - 1))}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors"
                >
                  <Minus className="w-4.5 h-4.5" />
                </button>
                <span className="font-mono text-mono-md text-light-on-surface w-6 text-center tabular-nums">
                  {priorArrears}
                </span>
                <button
                  type="button"
                  aria-label="Augmenter les arriérés"
                  onClick={() => setPriorArrears((v) => Math.min(12, v + 1))}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors"
                >
                  <Plus className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          </section>

          {error && (
            <p role="alert" className="font-body text-body-md text-light-error">
              {error}
            </p>
          )}

          {/* Submit Actions */}
          <div className="flex items-center justify-end gap-gutter-md">
            <Link
              href={`/cours/${course.id}/eleves`}
              className="inline-flex items-center justify-center min-h-11 px-gutter-xl py-gutter-sm rounded-md bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
            >
              Annuler
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-gutter-sm min-h-11 px-gutter-xl py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
            >
              <UserPlus className="w-5 h-5" aria-hidden="true" />
              <span>
                {submitting ? 'Enregistrement…' : "Enregistrer l'élève"}
              </span>
            </button>
          </div>
        </form>
      </main>
    </CourseWorkspaceShell>
  );
}
