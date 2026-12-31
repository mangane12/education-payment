'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Banknote,
  Check,
  Pencil,
  Phone,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  deleteStudentAndPayments,
  recordStudentPayments,
  revertPaymentReceipt,
  updateStudentAndSync,
} from '@/lib/dataService';
import {
  computeStudentSummaries,
  countArrearsStudents,
  formatFCFA,
  formatMonthLabel,
  formatOwedMonthsList,
  getCurrentMonthKey,
} from '@/lib/format';
import { DEFAULT_GRADES } from '@/lib/types';
import { sanitizePhoneForTel } from '@/lib/validation';
import { CourseWorkspaceShell } from './CourseWorkspaceShell';
import {
  CourseWorkspaceLoading,
  CourseWorkspaceNotFound,
} from './CourseWorkspaceMissing';
import { Pagination, PAGE_SIZE } from './Pagination';
import { StatusBadge } from './StatusBadge';
import { ThemeToggle } from './ThemeToggle';
import { useToast } from './ToastContext';
import { useCourseWorkspace } from './useCourseWorkspace';

export function StudentDetailView({
  courseId,
  studentId,
}: {
  courseId: string;
  studentId: string;
}) {
  const router = useRouter();
  const {
    course,
    setCourse,
    students,
    setStudents,
    payments,
    setPayments,
    loading,
    notFound,
    uid,
  } = useCourseWorkspace(courseId);
  const { showToast } = useToast();

  const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);
  const [busyMonthKey, setBusyMonthKey] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [revertingId, setRevertingId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editName, setEditName] = useState('');
  const [editGrade, setEditGrade] = useState('3ème');
  const [editPhone, setEditPhone] = useState('');
  const [editStartMonth, setEditStartMonth] = useState(currentMonthKey);
  const [editBusy, setEditBusy] = useState(false);
  const [owedPage, setOwedPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);

  const summary = useMemo(() => {
    if (!course) return null;
    const all = computeStudentSummaries(
      students,
      payments,
      currentMonthKey,
      course.monthlyFee
    );
    return all.find((s) => s.student.id === studentId) || null;
  }, [course, students, payments, currentMonthKey, studentId]);

  if (loading) return <CourseWorkspaceLoading />;
  if (notFound || !course) return <CourseWorkspaceNotFound />;

  if (!summary) {
    return (
      <CourseWorkspaceShell course={course} activeSection="eleves">
        <main className="flex-1 flex items-center justify-center p-gutter-xl">
          <div className="max-w-105 w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md text-center">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Élève introuvable
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Cet élève n&apos;existe plus dans ce cours.
            </p>
            <Link
              href={`/cours/${course.id}/eleves`}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour à la liste</span>
            </Link>
          </div>
        </main>
      </CourseWorkspaceShell>
    );
  }

  const { student, status, arrearsMonths, owedMonths, totalOwedAmount, studentPayments } =
    summary;

  const safeOwedPage = Math.min(
    owedPage,
    Math.max(1, Math.ceil(owedMonths.length / PAGE_SIZE))
  );
  const paginatedOwedMonths = owedMonths.slice(
    (safeOwedPage - 1) * PAGE_SIZE,
    safeOwedPage * PAGE_SIZE
  );

  const safeHistoryPage = Math.min(
    historyPage,
    Math.max(1, Math.ceil(studentPayments.length / PAGE_SIZE))
  );
  const paginatedHistory = studentPayments.slice(
    (safeHistoryPage - 1) * PAGE_SIZE,
    safeHistoryPage * PAGE_SIZE
  );

  function openEditModal() {
    setEditName(student.name);
    setEditGrade(student.grade);
    setEditPhone(student.parentPhone);
    setEditStartMonth(student.startMonth);
    setConfirmDelete(false);
    setEditOpen(true);
  }

  async function handlePaySingleMonth(monthKey: string) {
    if (!uid || !course || busyMonthKey) return;
    setBusyMonthKey(monthKey);
    try {
      const created = await recordStudentPayments({
        uid,
        course,
        student,
        monthKeys: [monthKey],
        existingStudents: students,
        existingPayments: payments,
        referenceMonthKey: currentMonthKey,
      });
      if (created.length > 0) {
        const nextPayments = [...payments, ...created];
        setPayments(nextPayments);
        setCourse({
          ...course,
          arrearsCount: countArrearsStudents(
            students,
            nextPayments,
            currentMonthKey
          ),
        });
        showToast(`${formatMonthLabel(monthKey)} encaissé`);
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer ce paiement."
      );
    } finally {
      setBusyMonthKey(null);
    }
  }

  async function handlePayAllOwed() {
    if (!uid || !course || owedMonths.length === 0 || busyAll) return;
    setBusyAll(true);
    try {
      const created = await recordStudentPayments({
        uid,
        course,
        student,
        monthKeys: owedMonths,
        existingStudents: students,
        existingPayments: payments,
        referenceMonthKey: currentMonthKey,
      });
      if (created.length > 0) {
        const nextPayments = [...payments, ...created];
        setPayments(nextPayments);
        setCourse({
          ...course,
          arrearsCount: countArrearsStudents(
            students,
            nextPayments,
            currentMonthKey
          ),
        });
        showToast('Tous les arriérés ont été encaissés');
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Impossible d'encaisser les arriérés."
      );
    } finally {
      setBusyAll(false);
    }
  }

  async function handleRevertPayment(paymentId: string, monthLabel: string) {
    if (!course || revertingId) return;
    setRevertingId(paymentId);
    try {
      await revertPaymentReceipt({
        courseId: course.id,
        paymentId,
        existingStudents: students,
        existingPayments: payments,
        referenceMonthKey: currentMonthKey,
      });
      const nextPayments = payments.filter((p) => p.id !== paymentId);
      setPayments(nextPayments);
      setCourse({
        ...course,
        arrearsCount: countArrearsStudents(
          students,
          nextPayments,
          currentMonthKey
        ),
      });
      showToast(`Reçu ${monthLabel} annulé`);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Impossible d'annuler ce reçu."
      );
    } finally {
      setRevertingId(null);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!course || !editName.trim()) return;
    setEditBusy(true);
    try {
      const clean = {
        name: editName.trim(),
        grade: editGrade,
        parentPhone: editPhone.trim(),
        startMonth: editStartMonth,
      };
      await updateStudentAndSync({
        courseId: course.id,
        studentId: student.id,
        ...clean,
        existingStudents: students,
        existingPayments: payments,
        referenceMonthKey: currentMonthKey,
      });
      const nextStudents = students.map((s) =>
        s.id === student.id ? { ...s, ...clean } : s
      );
      setStudents(nextStudents);
      setCourse({
        ...course,
        arrearsCount: countArrearsStudents(
          nextStudents,
          payments,
          currentMonthKey
        ),
      });
      setEditOpen(false);
      showToast('Fiche élève mise à jour');
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Impossible de mettre à jour la fiche élève.'
      );
    } finally {
      setEditBusy(false);
    }
  }

  async function handleDeleteStudent() {
    if (!course) return;
    setEditBusy(true);
    try {
      await deleteStudentAndPayments({
        courseId: course.id,
        studentId: student.id,
        existingStudents: students,
        existingPayments: payments,
        referenceMonthKey: currentMonthKey,
      });
      showToast(`${student.name} retiré du cours`);
      router.push(`/cours/${course.id}/eleves`);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Impossible de retirer cet élève du cours."
      );
    } finally {
      setEditBusy(false);
    }
  }

  return (
    <CourseWorkspaceShell course={course} activeSection="eleves">
      {/* Contextual Top Bar */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
          <Link
            href={`/cours/${course.id}/eleves`}
            aria-label="Retour à la liste des élèves"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface truncate">
              Détails de l&apos;élève
            </h1>
            <p className="hidden md:block font-label text-label-md text-light-on-surface-variant">
              Fiche individuelle et régularisation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-xs md:gap-gutter-sm shrink-0">
          <ThemeToggle variant="icon" className="md:hidden" />
          <button
            type="button"
            onClick={openEditModal}
            aria-label="Modifier la fiche élève"
            className="inline-flex items-center justify-center w-10 h-10 md:w-auto md:min-h-11 md:px-gutter-md md:gap-gutter-xs rounded-md bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low transition-colors font-label text-label-md"
          >
            <Pencil className="w-4.5 h-4.5" aria-hidden="true" />
            <span className="hidden md:inline">Modifier</span>
          </button>

          {student.parentPhone && sanitizePhoneForTel(student.parentPhone) && (
            <a
              href={`tel:${sanitizePhoneForTel(student.parentPhone)}`}
              aria-label="Appeler le parent"
              className="inline-flex items-center justify-center gap-gutter-sm w-10 h-10 md:w-auto md:min-h-11 md:px-gutter-lg rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
            >
              <Phone className="w-4.5 h-4.5" aria-hidden="true" />
              <span className="hidden md:inline font-mono text-mono-sm tabular-nums">
                {student.parentPhone}
              </span>
            </a>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl flex flex-col gap-gutter-lg md:gap-gutter-xl max-w-265 w-full">
        {/* Identity & Balance Summary Card */}
        <section
          aria-label="Résumé de l'élève"
          className="p-gutter-lg md:p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg md:gap-gutter-xl items-center"
        >
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center flex-wrap gap-gutter-sm">
              <h2 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface">
                {student.name}
              </h2>
              <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant">
                {student.grade}
              </span>
              <StatusBadge
                status={status}
                arrearsCount={arrearsMonths.length}
              />
            </div>
            <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              Parent : {student.parentPhone || 'Non renseigné'} · Tarif :{' '}
              {formatFCFA(course.monthlyFee)} / mois
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Début de facturation : {formatMonthLabel(student.startMonth)}
            </p>
          </div>

          <div className="p-gutter-md md:p-gutter-lg rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Total restant dû
              </span>
              <p
                className={`font-display text-display-md-mobile md:text-display-md tabular-nums ${
                  status === 'arrears'
                    ? 'text-light-error'
                    : status === 'pending'
                    ? 'text-warning'
                    : 'text-success'
                }`}
              >
                {formatFCFA(totalOwedAmount)}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                {owedMonths.length === 0
                  ? 'Tous les mois sont régularisés'
                  : `${owedMonths.length} mois à régulariser (${formatOwedMonthsList(owedMonths)})`}
              </p>
            </div>

            {owedMonths.length > 0 && (
              <button
                type="button"
                disabled={busyAll}
                onClick={() => void handlePayAllOwed()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
              >
                <Banknote className="w-4.5 h-4.5" aria-hidden="true" />
                <span>
                  {busyAll
                    ? 'Encaissement…'
                    : `Tout encaisser (${formatFCFA(totalOwedAmount)})`}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* 2-Column Owed Months + Payment History */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg md:gap-gutter-xl items-start">
          {/* Owed Months */}
          <section
            aria-label="Mois à encaisser"
            className="flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-light-on-surface">
                Mois à encaisser
              </h2>
              <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                {owedMonths.length} mois
              </span>
            </div>

            {owedMonths.length === 0 ? (
              <div className="p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
                <p className="font-body text-body-md text-success">
                  Aucun mois en attente.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {paginatedOwedMonths.map((mKey) => {
                  const isArrear = mKey < currentMonthKey;
                  const isBusy = busyMonthKey === mKey;
                  return (
                    <article
                      key={mKey}
                      className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-md"
                    >
                      <div className="flex flex-col gap-0.5">
                        <h3 className="font-title text-title-md text-light-on-surface">
                          {formatMonthLabel(mKey)}
                        </h3>
                        <p
                          className={`font-body text-body-md tabular-nums ${
                            isArrear
                              ? 'text-light-error'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {isArrear ? 'Arriéré' : 'Mois en cours'} ·{' '}
                          {formatFCFA(course.monthlyFee)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy || busyAll}
                        onClick={() => void handlePaySingleMonth(mKey)}
                        className="shrink-0 inline-flex items-center justify-center min-h-10 px-gutter-md py-gutter-xs rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low disabled:opacity-60 transition-colors"
                      >
                        {isBusy ? '…' : 'Encaisser'}
                      </button>
                    </article>
                  );
                })}
                <Pagination
                  currentPage={safeOwedPage}
                  totalItems={owedMonths.length}
                  onPageChange={setOwedPage}
                  itemLabel={{ singular: 'mois', plural: 'mois' }}
                  variant="card"
                />
              </div>
            )}
          </section>

          {/* Student Payment History */}
          <section
            aria-label="Historique des paiements"
            className="flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-light-on-surface">
                Historique des paiements
              </h2>
              <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                {studentPayments.length}{' '}
                {studentPayments.length > 1 ? 'reçus' : 'reçu'}
              </span>
            </div>

            {studentPayments.length === 0 ? (
              <div className="p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Aucun paiement enregistré pour cet élève.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {paginatedHistory.map((h) => (
                  <div
                    key={h.id}
                    className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-success-container text-on-success-container shrink-0">
                        <Check className="w-4.5 h-4.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-light-on-surface truncate">
                          {h.monthLabel}
                        </p>
                        <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          Payé le {h.paidDate}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-gutter-sm shrink-0">
                      <span className="font-mono text-mono-md text-success tabular-nums">
                        {formatFCFA(h.amount)}
                      </span>
                      <button
                        type="button"
                        disabled={revertingId === h.id}
                        onClick={() =>
                          void handleRevertPayment(h.id, h.monthLabel)
                        }
                        title={`Annuler le reçu ${h.monthLabel}`}
                        aria-label={`Annuler le reçu ${h.monthLabel}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/40 transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                <Pagination
                  currentPage={safeHistoryPage}
                  totalItems={studentPayments.length}
                  onPageChange={setHistoryPage}
                  itemLabel={{ singular: 'reçu', plural: 'reçus' }}
                  variant="card"
                />
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Edit Student Modal */}
      <AnimatePresence>
        {editOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-scrim p-0 sm:p-gutter-lg"
            onClick={() => setEditOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveEdit}
              className="w-full max-w-115 bg-light-surface-container-lowest rounded-t-lg sm:rounded-lg border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
            >
              <header className="flex items-center justify-between">
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  Modifier l&apos;élève
                </h3>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  aria-label="Fermer"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-low text-light-on-surface"
                >
                  <X className="w-5 h-5" />
                </button>
              </header>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="edit-student-name"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Nom complet
                </label>
                <input
                  id="edit-student-name"
                  type="text"
                  required
                  maxLength={120}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="edit-student-grade"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Classe
                  </label>
                  <select
                    id="edit-student-grade"
                    value={editGrade}
                    onChange={(e) => setEditGrade(e.target.value)}
                    className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  >
                    {DEFAULT_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="edit-student-start"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Mois de début
                  </label>
                  <input
                    id="edit-student-start"
                    type="month"
                    required
                    value={editStartMonth}
                    onChange={(e) => setEditStartMonth(e.target.value)}
                    className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="edit-student-phone"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Téléphone parent
                </label>
                <input
                  id="edit-student-phone"
                  type="tel"
                  maxLength={40}
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="Ex : +221 77 000 00 00"
                  className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="min-h-11 rounded-md border border-light-outline-variant font-label text-label-lg text-light-on-surface-variant hover:bg-light-surface-container-low"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={editBusy}
                  className="min-h-11 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60"
                >
                  {editBusy ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>

              <div className="pt-gutter-sm border-t border-light-outline-variant">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-error hover:underline"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Retirer cet élève du cours</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-error-container text-light-on-error-container">
                    <span className="font-label text-label-sm">
                      Supprimer l&apos;élève et ses reçus ?
                    </span>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-gutter-sm py-1 rounded-md bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm"
                      >
                        Non
                      </button>
                      <button
                        type="button"
                        disabled={editBusy}
                        onClick={() => void handleDeleteStudent()}
                        className="px-gutter-sm py-1 rounded-md bg-light-error text-light-on-error font-label text-label-sm"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </CourseWorkspaceShell>
  );
}
