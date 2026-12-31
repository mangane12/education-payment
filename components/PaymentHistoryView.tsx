'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, UserPlus } from 'lucide-react';
import {
  formatFCFA,
  formatMonthLabel,
  getCurrentMonthKey,
  sortPaymentsByDateDesc,
} from '@/lib/format';
import { CourseWorkspaceShell } from './CourseWorkspaceShell';
import {
  CourseWorkspaceLoading,
  CourseWorkspaceNotFound,
} from './CourseWorkspaceMissing';
import { Pagination, PAGE_SIZE } from './Pagination';
import { ThemeToggle } from './ThemeToggle';
import { useCourseWorkspace } from './useCourseWorkspace';

export function PaymentHistoryView({ courseId }: { courseId: string }) {
  const { course, students, payments, loading, notFound } =
    useCourseWorkspace(courseId);

  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [activeClass, setActiveClass] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const currentMonthKey = getCurrentMonthKey();

  const sortedPayments = useMemo(
    () => sortPaymentsByDateDesc(payments),
    [payments]
  );

  const monthOptions = useMemo(() => {
    const keys = new Set<string>();
    for (const p of sortedPayments) {
      keys.add(p.monthKey);
    }
    if (keys.size === 0) {
      keys.add(currentMonthKey);
    }
    return Array.from(keys).sort((a, b) => (a < b ? 1 : -1));
  }, [sortedPayments, currentMonthKey]);

  const activeMonth = useMemo(() => {
    if (selectedMonth !== null) return selectedMonth;
    if (sortedPayments.some((p) => p.monthKey === currentMonthKey)) {
      return currentMonthKey;
    }
    return 'all';
  }, [selectedMonth, sortedPayments, currentMonthKey]);

  const classOptions = useMemo(() => {
    const grades = new Set<string>();
    for (const s of students) {
      if (s.grade) grades.add(s.grade);
    }
    for (const p of sortedPayments) {
      if (p.studentGrade) grades.add(p.studentGrade);
    }
    return Array.from(grades).sort((a, b) => a.localeCompare(b, 'fr'));
  }, [students, sortedPayments]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedPayments.filter((p) => {
      const matchMonth = activeMonth === 'all' || p.monthKey === activeMonth;
      const matchClass = activeClass === 'all' || p.studentGrade === activeClass;
      const matchSearch =
        !q ||
        p.studentName.toLowerCase().includes(q) ||
        p.paidDate.toLowerCase().includes(q) ||
        p.monthLabel.toLowerCase().includes(q);
      return matchMonth && matchClass && matchSearch;
    });
  }, [sortedPayments, activeMonth, activeClass, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPayments = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const totalAmount = useMemo(
    () => filtered.reduce((acc, p) => acc + p.amount, 0),
    [filtered]
  );

  const periodLabel =
    activeMonth === 'all' ? 'Toutes périodes' : formatMonthLabel(activeMonth);

  if (loading) return <CourseWorkspaceLoading />;
  if (notFound || !course) return <CourseWorkspaceNotFound />;

  const paymentWord = filtered.length > 1 ? 'encaissements' : 'encaissement';
  const receiptWordShort = filtered.length > 1 ? 'reçus' : 'reçu';
  const receiptWordFull =
    filtered.length > 1 ? 'reçus enregistrés' : 'reçu enregistré';
  const countWord = filtered.length > 1 ? 'paiements' : 'paiement';

  return (
    <CourseWorkspaceShell course={course} activeSection="historique">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-lg">
        <div className="min-w-0">
          <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface truncate">
            Historique des paiements
          </h1>
          <p className="font-label text-label-sm md:text-label-md text-light-on-surface-variant tabular-nums">
            {periodLabel} · {filtered.length} {paymentWord}
          </p>
        </div>

        <ThemeToggle variant="icon" className="md:hidden" />

        <Link
          href={`/cours/${course.id}/eleves/ajouter`}
          className="hidden md:inline-flex items-center justify-center gap-gutter-sm min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors shrink-0"
        >
          <UserPlus className="w-4.5 h-4.5" aria-hidden="true" />
          <span>Ajouter un élève</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl flex flex-col gap-gutter-lg md:gap-gutter-xl max-w-255 w-full">
        {/* Mobile Period Total Card */}
        <section
          aria-label="Total encaissé sur la période"
          className="md:hidden p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Total encaissé
            </span>
            <p className="font-display text-display-md-mobile text-light-on-surface tabular-nums">
              {formatFCFA(totalAmount)}
            </p>
          </div>
          <span className="px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md tabular-nums shrink-0">
            {filtered.length} {receiptWordShort}
          </span>
        </section>

        {/* Desktop 3-Column KPI Summary */}
        <section
          aria-label="Bilan de la période"
          className="hidden md:grid grid-cols-3 gap-gutter-lg items-stretch"
        >
          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Total encaissé
            </span>
            <p className="font-display text-headline-lg lg:text-display-md text-light-on-surface tabular-nums">
              {formatFCFA(totalAmount)}
            </p>
            <p className="font-body text-body-md text-success tabular-nums">
              {filtered.length} {receiptWordFull}
            </p>
          </article>

          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Période affichée
            </span>
            <p className="font-display text-headline-lg lg:text-[32px] lg:leading-9.5 text-light-primary text-balance">
              {periodLabel}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Classement du plus récent au plus ancien
            </p>
          </article>

          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Montant mensuel fixe
            </span>
            <p className="font-display text-headline-lg lg:text-display-md text-light-on-surface tabular-nums">
              {formatFCFA(course.monthlyFee)}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Par élève et par mois
            </p>
          </article>
        </section>

        {/* Search & Filters */}
        <section
          aria-label="Recherche et filtres"
          className="flex flex-col gap-gutter-sm md:gap-gutter-md"
        >
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-gutter-sm md:gap-gutter-md">
            <div className="relative w-full sm:w-80">
              <Search
                className="w-5 h-5 text-light-on-surface-variant absolute left-gutter-md top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Rechercher un élève ou une date..."
                aria-label="Rechercher un élève ou une date"
                className="w-full min-h-11 md:min-h-10 pl-10 pr-gutter-md py-gutter-xs rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar md:flex-wrap">
              {monthOptions.map((key) => {
                const isSelected = activeMonth === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(key);
                      setCurrentPage(1);
                    }}
                    aria-pressed={isSelected}
                    className={`shrink-0 inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    <span>{formatMonthLabel(key)}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setSelectedMonth('all');
                  setCurrentPage(1);
                }}
                aria-pressed={activeMonth === 'all'}
                className={`shrink-0 inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                  activeMonth === 'all'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span>Tout</span>
              </button>
            </div>
          </div>

          {classOptions.length > 0 && (
            <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar md:flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setActiveClass('all');
                  setCurrentPage(1);
                }}
                aria-pressed={activeClass === 'all'}
                className={`shrink-0 inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                  activeClass === 'all'
                    ? 'bg-light-secondary text-light-on-secondary'
                    : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span>Toutes les classes</span>
              </button>

              {classOptions.map((grade) => {
                const isSelected = activeClass === grade;
                return (
                  <button
                    key={grade}
                    type="button"
                    onClick={() => {
                      setActiveClass(grade);
                      setCurrentPage(1);
                    }}
                    aria-pressed={isSelected}
                    className={`shrink-0 inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                      isSelected
                        ? 'bg-light-secondary text-light-on-secondary'
                        : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    <span>{grade}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Mobile Chronological Payment Feed */}
        <section
          aria-label="Liste chronologique des paiements"
          className="md:hidden flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              Encaissements récents
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              {filtered.length} {countWord}
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
              <p className="font-body text-body-md text-light-on-surface-variant">
                Aucun paiement enregistré pour ces critères.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {paginatedPayments.map((p) => (
                <Link
                  key={p.id}
                  href={`/cours/${course.id}/eleves/${p.studentId}`}
                  className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-md hover:bg-light-surface-container-low transition-colors"
                >
                  <div className="min-w-0 flex flex-col gap-gutter-xs">
                    <div className="flex items-center flex-wrap gap-gutter-xs">
                      <h3 className="font-title text-title-md text-light-on-surface">
                        {p.studentName}
                      </h3>
                      <span className="font-label text-label-sm px-gutter-xs py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant">
                        {p.studentGrade}
                      </span>
                    </div>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {p.paidDate} · {p.monthLabel}
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-success tabular-nums shrink-0">
                    {formatFCFA(p.amount)}
                  </span>
                </Link>
              ))}
              <Pagination
                currentPage={safePage}
                totalItems={filtered.length}
                onPageChange={setCurrentPage}
                itemLabel={{ singular: 'paiement', plural: 'paiements' }}
                variant="card"
              />
            </div>
          )}
        </section>

        {/* Desktop Chronological Payment Table */}
        <section
          aria-label="Journal des encaissements"
          className="hidden md:block rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden"
        >
          <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              Encaissements enregistrés
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              {filtered.length} {countWord}
            </span>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Date
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Élève
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Classe
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Mois réglé
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                  Montant
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    Aucun paiement enregistré pour ces critères.
                  </td>
                </tr>
              ) : (
                paginatedPayments.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-light-surface-container-low transition-colors"
                  >
                    <td className="px-gutter-lg py-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {p.paidDate}
                    </td>
                    <td className="px-gutter-lg py-gutter-md font-title text-title-md text-light-on-surface">
                      <Link
                        href={`/cours/${course.id}/eleves/${p.studentId}`}
                        className="hover:text-light-primary hover:underline transition-colors"
                      >
                        {p.studentName}
                      </Link>
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant">
                        {p.studentGrade}
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md font-body text-body-md text-light-on-surface">
                      {p.monthLabel}
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-right font-mono text-mono-md text-success tabular-nums">
                      {formatFCFA(p.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            onPageChange={setCurrentPage}
            itemLabel={{ singular: 'paiement', plural: 'paiements' }}
            variant="footer"
          />
        </section>
      </main>
    </CourseWorkspaceShell>
  );
}
