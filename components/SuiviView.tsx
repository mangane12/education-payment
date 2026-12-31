'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Home,
  UserPlus,
} from 'lucide-react';
import { recordStudentPayments } from '@/lib/dataService';
import {
  addMonths,
  computeStudentSummaries,
  countArrearsStudents,
  formatFCFA,
  formatMonthLabel,
  formatMonthShort,
  formatOwedMonthsList,
  getCurrentMonthKey,
} from '@/lib/format';
import type { StudentMonthSummary, StudentPaymentStatus } from '@/lib/types';
import { CourseWorkspaceShell } from './CourseWorkspaceShell';
import {
  CourseWorkspaceLoading,
  CourseWorkspaceNotFound,
} from './CourseWorkspaceMissing';
import { Pagination, PAGE_SIZE } from './Pagination';
import { QuickPayModal } from './QuickPayModal';
import { StatusBadge } from './StatusBadge';
import { ThemeToggle } from './ThemeToggle';
import { useToast } from './ToastContext';
import { useCourseWorkspace } from './useCourseWorkspace';

export function SuiviView({ courseId }: { courseId: string }) {
  const {
    course,
    setCourse,
    students,
    payments,
    setPayments,
    loading,
    notFound,
    uid,
  } = useCourseWorkspace(courseId);
  const { showToast } = useToast();

  const [activeMonthKey, setActiveMonthKey] = useState<string>(() =>
    getCurrentMonthKey()
  );
  const [statusFilter, setStatusFilter] = useState<'all' | StudentPaymentStatus>(
    'all'
  );
  const [classFilter, setClassFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSummary, setSelectedSummary] =
    useState<StudentMonthSummary | null>(null);

  const summaries = useMemo(() => {
    if (!course) return [];
    return computeStudentSummaries(
      students,
      payments,
      activeMonthKey,
      course.monthlyFee
    );
  }, [course, students, payments, activeMonthKey]);

  const classOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of students) {
      counts.set(s.grade, (counts.get(s.grade) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], 'fr')
    );
  }, [students]);

  const stats = useMemo(() => {
    if (!course) {
      return {
        total: 0,
        paidCount: 0,
        pendingCount: 0,
        arrearsCount: 0,
        collected: 0,
        expected: 0,
        pct: 0,
        arrearsTotal: 0,
      };
    }
    const total = summaries.length;
    const paidCount = summaries.filter((s) => s.status === 'paid').length;
    const pendingCount = summaries.filter((s) => s.status === 'pending').length;
    const arrearsList = summaries.filter((s) => s.status === 'arrears');
    const collected = summaries.reduce(
      (sum, s) => sum + (s.currentMonthPayment ? s.currentMonthPayment.amount : 0),
      0
    );
    const expected = total * course.monthlyFee;
    const pct = expected > 0 ? Math.round((collected / expected) * 100) : 0;
    const arrearsTotal = arrearsList.reduce(
      (sum, s) => sum + s.totalOwedAmount,
      0
    );

    return {
      total,
      paidCount,
      pendingCount,
      arrearsCount: arrearsList.length,
      collected,
      expected,
      pct,
      arrearsTotal,
    };
  }, [course, summaries]);

  const filteredSummaries = useMemo(() => {
    return summaries
      .filter((s) => {
        const matchStatus = statusFilter === 'all' || s.status === statusFilter;
        const matchClass = classFilter === 'all' || s.student.grade === classFilter;
        return matchStatus && matchClass;
      })
      .sort((a, b) => {
        const priority: Record<StudentPaymentStatus, number> = {
          arrears: 0,
          pending: 1,
          paid: 2,
        };
        if (priority[a.status] !== priority[b.status]) {
          return priority[a.status] - priority[b.status];
        }
        return a.student.name.localeCompare(b.student.name, 'fr');
      });
  }, [summaries, statusFilter, classFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSummaries.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSummaries = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSummaries.slice(start, start + PAGE_SIZE);
  }, [filteredSummaries, safePage]);

  async function handleConfirmPayment(summary: StudentMonthSummary) {
    if (!uid || !course) return;
    const created = await recordStudentPayments({
      uid,
      course,
      student: summary.student,
      monthKeys: summary.owedMonths,
      existingStudents: students,
      existingPayments: payments,
      referenceMonthKey: getCurrentMonthKey(),
    });
    if (created.length > 0) {
      const nextPayments = [...payments, ...created];
      setPayments(nextPayments);
      setCourse({
        ...course,
        arrearsCount: countArrearsStudents(
          students,
          nextPayments,
          getCurrentMonthKey()
        ),
      });
      showToast(`Paiement enregistré pour ${summary.student.name}`);
    }
  }

  if (loading) return <CourseWorkspaceLoading />;
  if (notFound || !course) return <CourseWorkspaceNotFound />;

  const monthLabel = formatMonthLabel(activeMonthKey);
  const shortMonth = formatMonthShort(activeMonthKey);
  const activeYear = activeMonthKey.slice(0, 4);

  return (
    <CourseWorkspaceShell course={course} activeSection="suivi">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-sm md:gap-gutter-lg">
        <div className="flex items-center gap-gutter-xs md:gap-gutter-sm min-w-0">
          <Link
            href="/"
            aria-label="Retour à l'accueil des cours"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low shrink-0"
          >
            <Home className="w-5 h-5" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setActiveMonthKey((m) => addMonths(m, -1));
              setCurrentPage(1);
            }}
            aria-label="Mois précédent"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="px-gutter-xs md:px-gutter-sm min-w-0">
            <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface truncate">
              {monthLabel}
            </h1>
            <p className="md:hidden font-label text-label-sm text-light-on-surface-variant tabular-nums">
              Tarif : {formatFCFA(course.monthlyFee)} / mois
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveMonthKey((m) => addMonths(m, 1));
              setCurrentPage(1);
            }}
            aria-label="Mois suivant"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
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
        {/* Mobile Compact Monthly Summary Card (matching Suivi_des_paiements.html) */}
        <section
          aria-label="Bilan mensuel"
          className="md:hidden p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface">
              Bilan du mois
            </h2>
            <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
              {stats.total} {stats.total > 1 ? 'élèves' : 'élève'}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <p className="font-display text-display-md-mobile text-light-on-surface tabular-nums">
                {formatFCFA(stats.collected)}
              </p>
              <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                {stats.pct} %
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
              Encaissés sur {formatFCFA(stats.expected)} attendus
            </p>
          </div>

          <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
            <div
              className="h-full bg-light-primary rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, stats.pct)}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
            <div className="flex items-center gap-gutter-xs">
              <CheckCircle2
                className="w-4 h-4 text-success shrink-0"
                aria-hidden="true"
              />
              <span className="font-label text-label-md text-light-on-surface tabular-nums">
                {stats.paidCount} à jour
              </span>
            </div>
            <div className="flex items-center justify-end gap-gutter-xs">
              <AlertCircle
                className="w-4 h-4 text-light-error shrink-0"
                aria-hidden="true"
              />
              <span className="font-label text-label-md text-light-error tabular-nums">
                {stats.arrearsCount} en arriéré
              </span>
            </div>
          </div>
        </section>

        {/* Desktop 3-Column KPI Summary (matching Suivi_des_paiements__Web_.html) */}
        <section
          aria-label="Bilan mensuel"
          className="hidden md:grid grid-cols-3 gap-gutter-lg items-stretch"
        >
          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Encaissés ce mois
              </span>
              <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                {stats.pct} %
              </span>
            </div>
            <p className="font-display text-display-md text-light-on-surface tabular-nums">
              {formatFCFA(stats.collected)}
            </p>
            <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
              <div
                className="h-full bg-light-primary rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, stats.pct)}%` }}
              />
            </div>
          </article>

          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Attendu total
            </span>
            <p className="font-display text-display-md text-light-on-surface tabular-nums">
              {formatFCFA(stats.expected)}
            </p>
            <p className="font-body text-body-md text-success tabular-nums">
              {stats.paidCount} {stats.paidCount > 1 ? 'élèves à jour' : 'élève à jour'} sur{' '}
              {stats.total}
            </p>
          </article>

          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Élèves en arriéré
            </span>
            <p className="font-display text-display-md text-light-error tabular-nums">
              {stats.arrearsCount}{' '}
              {stats.arrearsCount > 1 ? 'élèves' : 'élève'}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
              {formatFCFA(stats.arrearsTotal)} à régulariser
            </p>
          </article>
        </section>

        {/* Filters Row */}
        <section
          aria-label="Filtres"
          className="flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-gutter-sm md:gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setCurrentPage(1);
              }}
              aria-pressed={statusFilter === 'all'}
              className={`shrink-0 inline-flex items-center gap-gutter-xs min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                statusFilter === 'all'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span>Tous ({stats.total})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('arrears');
                setCurrentPage(1);
              }}
              aria-pressed={statusFilter === 'arrears'}
              className={`shrink-0 inline-flex items-center gap-gutter-xs min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                statusFilter === 'arrears'
                  ? 'bg-light-error text-light-on-error'
                  : 'bg-light-error-container text-light-on-error-container hover:opacity-90'
              }`}
            >
              <AlertTriangle className="w-3.75 h-3.75" aria-hidden="true" />
              <span>Arriérés ({stats.arrearsCount})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('pending');
                setCurrentPage(1);
              }}
              aria-pressed={statusFilter === 'pending'}
              className={`shrink-0 inline-flex items-center gap-gutter-xs min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                statusFilter === 'pending'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span>En attente ({stats.pendingCount})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('paid');
                setCurrentPage(1);
              }}
              aria-pressed={statusFilter === 'paid'}
              className={`shrink-0 inline-flex items-center gap-gutter-xs min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                statusFilter === 'paid'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span>À jour ({stats.paidCount})</span>
            </button>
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
              <span>Toutes les classes</span>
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

        {/* Empty State when no students */}
        {students.length === 0 ? (
          <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col items-center justify-center text-center gap-gutter-md py-12">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Aucun élève inscrit à ce cours
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-100">
              Ajoutez votre premier élève pour commencer le suivi des paiements
              mensuels de {course.title}.
            </p>
            <Link
              href={`/cours/${course.id}/eleves/ajouter`}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
            >
              <UserPlus className="w-4.5 h-4.5" aria-hidden="true" />
              <span>Ajouter un élève</span>
            </Link>
          </section>
        ) : (
          <>
            {/* Mobile Card List */}
            <section
              aria-label="Liste des élèves"
              className="md:hidden flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface">
                  Élèves
                </h2>
                <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                  {filteredSummaries.length}{' '}
                  {filteredSummaries.length > 1 ? 'affichés' : 'affiché'}
                </span>
              </div>

              {filteredSummaries.length === 0 ? (
                <div className="p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Aucun élève dans cette catégorie.
                  </p>
                </div>
              ) : (
                paginatedSummaries.map((s) => (
                  <article
                    key={s.student.id}
                    className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-md"
                  >
                    <Link
                      href={`/cours/${course.id}/eleves/${s.student.id}`}
                      className="min-w-0 flex flex-col gap-gutter-xs flex-1"
                    >
                      <div className="flex items-center flex-wrap gap-gutter-xs">
                        <h3 className="font-title text-title-md text-light-on-surface">
                          {s.student.name}
                        </h3>
                        <span className="font-label text-label-sm px-gutter-xs py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant">
                          {s.student.grade}
                        </span>
                      </div>
                      <div className="flex items-center flex-wrap gap-gutter-xs">
                        <StatusBadge
                          status={s.status}
                          arrearsCount={s.arrearsMonths.length}
                        />
                      </div>
                      {s.status === 'arrears' ? (
                        <p className="font-body text-body-md text-light-error tabular-nums">
                          {formatFCFA(s.totalOwedAmount)} (
                          {formatOwedMonthsList(s.owedMonths)})
                        </p>
                      ) : s.status === 'pending' ? (
                        <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                          {formatFCFA(course.monthlyFee)} · Fin de mois
                        </p>
                      ) : (
                        <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                          {formatFCFA(
                            s.currentMonthPayment?.amount ?? course.monthlyFee
                          )}{' '}
                          ·{' '}
                          {s.currentMonthPayment
                            ? `Payé le ${s.currentMonthPayment.paidDate}`
                            : 'Non concerné'}
                        </p>
                      )}
                    </Link>

                    <div className="shrink-0">
                      {s.status === 'paid' ? (
                        <span
                          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-success-container text-on-success-container"
                          aria-label="Payé"
                        >
                          <Check className="w-4.5 h-4.5" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedSummary(s)}
                          className="inline-flex items-center justify-center min-h-10 px-gutter-md py-gutter-xs rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors"
                        >
                          Encaisser
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
              <Pagination
                currentPage={safePage}
                totalItems={filteredSummaries.length}
                onPageChange={setCurrentPage}
                itemLabel={{ singular: 'élève', plural: 'élèves' }}
                variant="card"
              />
            </section>

            {/* Desktop Student Payment Table */}
            <section
              aria-label="Tableau des paiements"
              className="hidden md:block rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden"
            >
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
                      Statut
                    </th>
                    <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant">
                      Détail / Date
                    </th>
                    <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                      Montant
                    </th>
                    <th className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filteredSummaries.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                      >
                        Aucun élève dans cette catégorie.
                      </td>
                    </tr>
                  ) : (
                    paginatedSummaries.map((s) => (
                      <tr
                        key={s.student.id}
                        className="hover:bg-light-surface-container-low transition-colors"
                      >
                        <td className="px-gutter-lg py-gutter-md">
                          <Link
                            href={`/cours/${course.id}/eleves/${s.student.id}`}
                            className="font-title text-title-md text-light-on-surface hover:text-light-primary hover:underline"
                          >
                            {s.student.name}
                          </Link>
                        </td>
                        <td className="px-gutter-lg py-gutter-md">
                          <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant">
                            {s.student.grade}
                          </span>
                        </td>
                        <td className="px-gutter-lg py-gutter-md">
                          <StatusBadge
                            status={s.status}
                            arrearsCount={s.arrearsMonths.length}
                          />
                        </td>
                        <td className="px-gutter-lg py-gutter-md">
                          {s.status === 'arrears' ? (
                            <span className="font-body text-body-md text-light-error">
                              {formatOwedMonthsList(s.owedMonths)}
                            </span>
                          ) : s.status === 'pending' ? (
                            <span className="font-body text-body-md text-light-on-surface-variant">
                              Fin de mois ({shortMonth} {activeYear})
                            </span>
                          ) : (
                            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                              {s.currentMonthPayment
                                ? `Payé le ${s.currentMonthPayment.paidDate}`
                                : 'Non facturé ce mois'}
                            </span>
                          )}
                        </td>
                        <td className="px-gutter-lg py-gutter-md text-right">
                          {s.status === 'arrears' ? (
                            <span className="font-mono text-mono-md text-light-error tabular-nums">
                              {formatFCFA(s.totalOwedAmount)}
                            </span>
                          ) : s.status === 'pending' ? (
                            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                              {formatFCFA(course.monthlyFee)}
                            </span>
                          ) : (
                            <span className="font-mono text-mono-md text-success tabular-nums">
                              {formatFCFA(
                                s.currentMonthPayment?.amount ??
                                  course.monthlyFee
                              )}
                            </span>
                          )}
                        </td>
                        <td className="px-gutter-lg py-gutter-md text-right">
                          {s.status === 'paid' ? (
                            <span className="font-label text-label-sm text-light-on-surface-variant">
                              Réglé
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedSummary(s)}
                              className="inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors"
                            >
                              Encaisser
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <Pagination
                currentPage={safePage}
                totalItems={filteredSummaries.length}
                onPageChange={setCurrentPage}
                itemLabel={{ singular: 'élève', plural: 'élèves' }}
                variant="footer"
              />
            </section>
          </>
        )}
      </main>

      <QuickPayModal
        course={course}
        summary={selectedSummary}
        activeMonthKey={activeMonthKey}
        onClose={() => setSelectedSummary(null)}
        onConfirm={handleConfirmPayment}
      />
    </CourseWorkspaceShell>
  );
}
