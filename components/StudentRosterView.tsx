'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Search, UserPlus } from 'lucide-react';
import {
  computeStudentSummaries,
  formatFCFA,
  getCurrentMonthKey,
} from '@/lib/format';
import { CourseWorkspaceShell } from './CourseWorkspaceShell';
import {
  CourseWorkspaceLoading,
  CourseWorkspaceNotFound,
} from './CourseWorkspaceMissing';
import { Pagination, PAGE_SIZE } from './Pagination';
import { StatusBadge } from './StatusBadge';
import { ThemeToggle } from './ThemeToggle';
import { useCourseWorkspace } from './useCourseWorkspace';

export function StudentRosterView({ courseId }: { courseId: string }) {
  const { course, students, payments, loading, notFound } =
    useCourseWorkspace(courseId);

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const currentMonthKey = getCurrentMonthKey();

  const summaries = useMemo(() => {
    if (!course) return [];
    return computeStudentSummaries(
      students,
      payments,
      currentMonthKey,
      course.monthlyFee
    );
  }, [course, students, payments, currentMonthKey]);

  const classOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of students) {
      counts.set(s.grade, (counts.get(s.grade) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], 'fr')
    );
  }, [students]);

  const kpis = useMemo(() => {
    const total = summaries.length;
    const paidCount = summaries.filter((s) => s.status === 'paid').length;
    const arrearsCount = summaries.filter((s) => s.status === 'arrears').length;
    const dueCount = total - paidCount;
    const pct = total > 0 ? Math.round((paidCount / total) * 100) : 0;
    return { total, paidCount, arrearsCount, dueCount, pct };
  }, [summaries]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return summaries
      .filter((s) => {
        const matchClass =
          classFilter === 'all' || s.student.grade === classFilter;
        const matchSearch =
          !q ||
          s.student.name.toLowerCase().includes(q) ||
          s.student.grade.toLowerCase().includes(q) ||
          s.student.parentPhone.toLowerCase().includes(q);
        return matchClass && matchSearch;
      })
      .sort((a, b) => a.student.name.localeCompare(b.student.name, 'fr'));
  }, [summaries, classFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedStudents = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  if (loading) return <CourseWorkspaceLoading />;
  if (notFound || !course) return <CourseWorkspaceNotFound />;

  return (
    <CourseWorkspaceShell course={course} activeSection="eleves">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="min-w-0">
          <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface truncate">
            Liste des élèves
          </h1>
          <p className="font-label text-label-sm md:text-label-md text-light-on-surface-variant tabular-nums">
            {kpis.total} {kpis.total > 1 ? 'élèves inscrits' : 'élève inscrit'} ·{' '}
            {classOptions.length}{' '}
            {classOptions.length > 1 ? 'classes' : 'classe'} ·{' '}
            {formatFCFA(course.monthlyFee)} / mois
          </p>
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          <ThemeToggle variant="icon" className="md:hidden" />
          <Link
            href={`/cours/${course.id}/eleves/ajouter`}
            aria-label="Ajouter un élève"
            className="inline-flex items-center justify-center gap-gutter-sm w-10 h-10 md:w-auto md:min-h-11 md:px-gutter-lg md:py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors shrink-0"
          >
            <UserPlus className="w-4.5 h-4.5" aria-hidden="true" />
            <span className="hidden md:inline">Ajouter un élève</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl flex flex-col gap-gutter-lg md:gap-gutter-xl max-w-265 w-full">
        {/* Desktop 3-Column Roster KPIs */}
        <section
          aria-label="Aperçu des effectifs"
          className="hidden md:grid grid-cols-3 gap-gutter-lg items-stretch"
        >
          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Total inscrits
            </span>
            <p className="font-display text-display-md text-light-on-surface tabular-nums">
              {kpis.total} {kpis.total > 1 ? 'élèves' : 'élève'}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Répartis sur {classOptions.length}{' '}
              {classOptions.length > 1 ? 'classes' : 'classe'}
            </p>
          </article>

          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              À jour ce mois
            </span>
            <p className="font-display text-display-md text-success tabular-nums">
              {kpis.paidCount} {kpis.paidCount > 1 ? 'élèves' : 'élève'}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
              {kpis.pct} % de l&apos;effectif
            </p>
          </article>

          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              En attente ou arriéré
            </span>
            <p className="font-display text-display-md text-light-error tabular-nums">
              {kpis.dueCount} {kpis.dueCount > 1 ? 'élèves' : 'élève'}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
              Dont {kpis.arrearsCount} avec arriérés
            </p>
          </article>
        </section>

        {/* Search & Class Filters */}
        <section
          aria-label="Recherche et filtres"
          className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-gutter-sm md:gap-gutter-md"
        >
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
              placeholder="Rechercher un élève ou une classe..."
              aria-label="Rechercher un élève ou une classe"
              className="w-full min-h-11 md:min-h-10 pl-10 pr-gutter-md py-gutter-xs rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setClassFilter('all');
                setCurrentPage(1);
              }}
              aria-pressed={classFilter === 'all'}
              className={`shrink-0 inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                classFilter === 'all'
                  ? 'bg-light-secondary text-light-on-secondary'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span>Toutes ({kpis.total})</span>
            </button>

            {classOptions.map(([grade, count]) => (
              <button
                key={grade}
                type="button"
                onClick={() => {
                  setClassFilter(grade);
                  setCurrentPage(1);
                }}
                aria-pressed={classFilter === grade}
                className={`shrink-0 inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                  classFilter === grade
                    ? 'bg-light-secondary text-light-on-secondary'
                    : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span>
                  {grade} ({count})
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Mobile List */}
        <section
          aria-label="Répertoire des élèves"
          className="md:hidden flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              Inscrits
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              {filtered.length} {filtered.length > 1 ? 'élèves' : 'élève'}
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
              <p className="font-body text-body-md text-light-on-surface-variant">
                Aucun élève trouvé.
              </p>
            </div>
          ) : (
            paginatedStudents.map((s) => (
              <Link
                key={s.student.id}
                href={`/cours/${course.id}/eleves/${s.student.id}`}
                className="w-full p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-md hover:bg-light-surface-container-low transition-colors"
              >
                <div className="min-w-0 flex flex-col gap-gutter-xs">
                  <div className="flex items-center flex-wrap gap-gutter-xs">
                    <span className="font-title text-title-md text-light-on-surface">
                      {s.student.name}
                    </span>
                    <span className="font-label text-label-sm px-gutter-xs py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant">
                      {s.student.grade}
                    </span>
                  </div>
                  <div className="flex items-center flex-wrap gap-gutter-sm">
                    <StatusBadge
                      status={s.status}
                      arrearsCount={s.arrearsMonths.length}
                    />
                    <span className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                      {s.lastPayment
                        ? `Dernier paiement : ${s.lastPayment.paidDate}`
                        : 'Aucun paiement enregistré'}
                    </span>
                  </div>
                </div>
                <ChevronRight
                  className="w-5 h-5 text-light-on-surface-variant shrink-0"
                  aria-hidden="true"
                />
              </Link>
            ))
          )}
          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            onPageChange={setCurrentPage}
            itemLabel={{ singular: 'élève', plural: 'élèves' }}
            variant="card"
          />
        </section>

        {/* Desktop Student Directory Table */}
        <section
          aria-label="Répertoire des élèves"
          className="hidden md:block rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden"
        >
          <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              Répertoire alphabétique
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              {filtered.length}{' '}
              {filtered.length > 1 ? 'élèves affichés' : 'élève affiché'}
            </span>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Élève
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Classe
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Téléphone parent
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Statut
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Dernier paiement
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                  Fiche
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    Aucun élève trouvé.
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((s) => (
                  <tr
                    key={s.student.id}
                    className="hover:bg-light-surface-container-low transition-colors"
                  >
                    <td className="px-gutter-lg py-gutter-md font-title text-title-md text-light-on-surface">
                      {s.student.name}
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant">
                        {s.student.grade}
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {s.student.parentPhone || 'Non renseigné'}
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      <StatusBadge
                        status={s.status}
                        arrearsCount={s.arrearsMonths.length}
                      />
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      {s.lastPayment ? (
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {s.lastPayment.paidDate} · {s.lastPayment.monthLabel}
                        </span>
                      ) : (
                        <span className="font-body text-body-md text-light-on-surface-variant">
                          Aucun paiement
                        </span>
                      )}
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-right">
                      <Link
                        href={`/cours/${course.id}/eleves/${s.student.id}`}
                        className="inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low transition-colors"
                      >
                        Détails
                      </Link>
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
            itemLabel={{ singular: 'élève', plural: 'élèves' }}
            variant="footer"
          />
        </section>
      </main>
    </CourseWorkspaceShell>
  );
}
