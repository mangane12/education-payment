'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BookOpen, Check, CheckCircle2 } from 'lucide-react';
import { createCourse } from '@/lib/dataService';
import { formatFCFA } from '@/lib/format';
import {
  COURSE_COLORS,
  COURSE_COLOR_STYLES,
  type CourseColor,
} from '@/lib/types';
import { useAuth } from './AuthProvider';
import { ThemeToggle } from './ThemeToggle';
import { useToast } from './ToastContext';

const QUICK_YEARS = ['2026–2027', '2025–2026', '2027–2028'];
const QUICK_FEES = [10000, 12500, 15000];

export function NewCourseView() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [year, setYear] = useState('2026–2027');
  const [monthlyFee, setMonthlyFee] = useState('10000');
  const [color, setColor] = useState<CourseColor>('cobalt');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const palette = COURSE_COLOR_STYLES[color] || COURSE_COLOR_STYLES.cobalt;
  const previewTitle = title.trim() || 'Renforcement Français';
  const previewYear = year.trim() || '2026–2027';
  const previewFee = Number(monthlyFee) || 10000;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.uid) return;
    setError(null);

    const trimmedTitle = title.trim();
    const trimmedYear = year.trim();
    const fee = Number(monthlyFee);

    if (!trimmedTitle) {
      setError('Veuillez saisir le titre du cours.');
      return;
    }
    if (!Number.isFinite(fee) || fee < 500 || fee > 10000000) {
      setError('La mensualité doit être comprise entre 500 et 10 000 000 FCFA.');
      return;
    }

    setSubmitting(true);
    try {
      const courseId = await createCourse(user.uid, {
        title: trimmedTitle,
        year: trimmedYear,
        monthlyFee: Math.round(fee),
        color,
        isClosed: false,
      });
      showToast(`Cours « ${trimmedTitle} » créé`);
      router.push(`/cours/${courseId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erreur lors de la création du cours.'
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-gutter-lg md:px-gutter-xl py-gutter-md">
        <div className="max-w-255 mx-auto flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <Link
              href="/"
              aria-label="Retour à l'accueil des cours"
              className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface text-balance truncate">
                Nouveau cours
              </h1>
              <p className="font-label text-label-md text-light-on-surface-variant truncate">
                Configuration d&apos;une année scolaire
              </p>
            </div>
          </div>
          <ThemeToggle variant="icon" />
        </div>
      </header>

      {/* Main 2-Column Content */}
      <main className="flex-1 w-full max-w-255 mx-auto px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl">
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg md:gap-gutter-xl items-start"
        >
          {/* Left Column: Course Parameters */}
          <section
            aria-label="Paramètres du cours"
            className="lg:col-span-7 p-gutter-lg md:p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-lg"
          >
            <h2 className="font-title text-title-md text-light-on-surface">
              Paramètres du cours
            </h2>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="course-title"
                className="font-label text-label-md text-light-on-surface"
              >
                Titre du cours
              </label>
              <input
                id="course-title"
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex : Renforcement Français"
                className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="course-year"
                className="font-label text-label-md text-light-on-surface"
              >
                Année
              </label>
              <input
                id="course-year"
                type="text"
                required
                maxLength={30}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="Ex : 2026–2027"
                className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary tabular-nums"
              />
              <div className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs">
                {QUICK_YEARS.map((qYear) => (
                  <button
                    key={qYear}
                    type="button"
                    onClick={() => setYear(qYear)}
                    className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm tabular-nums transition-colors ${
                      year === qYear
                        ? 'bg-light-secondary text-light-on-secondary'
                        : 'bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high'
                    }`}
                  >
                    {qYear}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="course-fee"
                className="font-label text-label-md text-light-on-surface"
              >
                Montant de la mensualité (FCFA)
              </label>
              <input
                id="course-fee"
                type="number"
                min={500}
                max={10000000}
                step={500}
                required
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(e.target.value)}
                className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary tabular-nums"
              />
              <div className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs">
                {QUICK_FEES.map((fee) => (
                  <button
                    key={fee}
                    type="button"
                    onClick={() => setMonthlyFee(String(fee))}
                    className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm tabular-nums transition-colors ${
                      Number(monthlyFee) === fee
                        ? 'bg-light-secondary text-light-on-secondary'
                        : 'bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high'
                    }`}
                  >
                    {formatFCFA(fee)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant">
              <span className="font-label text-label-md text-light-on-surface">
                Couleur distinctive (optionnel)
              </span>
              <div className="flex items-center gap-gutter-md pt-gutter-xs">
                {COURSE_COLORS.map((key) => {
                  const swatch = COURSE_COLOR_STYLES[key];
                  const selected = color === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setColor(key)}
                      aria-label={swatch.label}
                      aria-pressed={selected}
                      className={`w-9 h-9 rounded-full ${swatch.badgeBg} ${swatch.badgeText} inline-flex items-center justify-center transition-all ${
                        selected ? `ring-2 ring-offset-2 ${swatch.ring}` : ''
                      }`}
                    >
                      {selected && <Check className="w-4.5 h-4.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <p role="alert" className="font-body text-body-md text-light-error">
                {error}
              </p>
            )}
          </section>

          {/* Right Column: Live Card Preview & Submit */}
          <aside
            aria-label="Aperçu et validation"
            className="lg:col-span-5 flex flex-col gap-gutter-lg"
          >
            <div className="p-gutter-lg md:p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Aperçu sur l&apos;accueil
              </span>

              <div className="p-gutter-lg rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <span
                    className={`inline-flex items-center justify-center w-10 h-10 rounded-md ${palette.badgeBg} ${palette.badgeText} shrink-0`}
                    aria-hidden="true"
                  >
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <h3 className="font-title text-title-md text-light-on-surface truncate">
                      {previewTitle}
                    </h3>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {previewYear}
                    </span>
                  </div>
                </div>

                <div className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Mensualité fixe
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {formatFCFA(previewFee)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
                >
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  <span>{submitting ? 'Création…' : 'Créer le cours'}</span>
                </button>

                <Link
                  href="/"
                  className="w-full inline-flex items-center justify-center min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
                >
                  Annuler
                </Link>
              </div>
            </div>
          </aside>
        </form>
      </main>
    </div>
  );
}
