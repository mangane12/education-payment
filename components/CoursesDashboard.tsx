'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  LogOut,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  createCourse,
  deleteCourseDeep,
  listCourses,
  updateCourse,
} from '@/lib/dataService';
import { formatFCFA } from '@/lib/format';
import {
  COURSE_COLOR_STYLES,
  type Course,
  type CourseColor,
} from '@/lib/types';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastContext';
import { Pagination, PAGE_SIZE } from './Pagination';
import { PWAInstallButton } from './PWAInstallButton';
import { StatusBadge } from './StatusBadge';
import { ThemeToggle } from './ThemeToggle';
import { CourseModal } from './CourseModal';

export function CoursesDashboard() {
  const { user, authReady, signOut } = useAuth();
  const { showToast } = useToast();
  const uid = user?.uid;

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeYear, setActiveYear] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  const loadCourses = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const data = await listCourses(uid);
      setCourses(data);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Impossible de charger les cours.'
      );
    } finally {
      setLoading(false);
    }
  }, [uid, showToast]);

  useEffect(() => {
    if (!authReady || !uid) return;
    let cancelled = false;
    listCourses(uid)
      .then((data) => {
        if (!cancelled) {
          setCourses(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(
            err instanceof Error
              ? err.message
              : 'Impossible de charger les cours.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, showToast]);

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(courses.map((c) => c.year)));
    return years.sort((a, b) => (a < b ? 1 : -1));
  }, [courses]);

  const filteredCourses = useMemo(() => {
    if (activeYear === 'all') return courses;
    return courses.filter((c) => c.year === activeYear);
  }, [courses, activeYear]);

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCourses = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCourses.slice(start, start + PAGE_SIZE);
  }, [filteredCourses, safePage]);

  const totalStudents = useMemo(
    () => courses.reduce((sum, c) => sum + (c.studentCount || 0), 0),
    [courses]
  );

  async function handleSaveCourse(data: {
    title: string;
    year: string;
    monthlyFee: number;
    color: CourseColor;
    isClosed: boolean;
  }) {
    if (!uid) return;
    if (editingCourse) {
      await updateCourse(editingCourse.id, data);
      setCourses((prev) =>
        prev.map((c) => (c.id === editingCourse.id ? { ...c, ...data } : c))
      );
      showToast('Cours mis à jour');
    } else {
      const id = await createCourse(uid, data);
      setCourses((prev) => [
        {
          id,
          ownerId: uid,
          title: data.title,
          year: data.year,
          monthlyFee: data.monthlyFee,
          color: data.color,
          isClosed: data.isClosed,
          studentCount: 0,
          arrearsCount: 0,
        },
        ...prev,
      ]);
      showToast(`Cours créé pour ${data.year}`);
    }
  }

  async function handleDeleteCourse(courseId: string) {
    if (!uid) return;
    await deleteCourseDeep(uid, courseId);
    setCourses((prev) => prev.filter((c) => c.id !== courseId));
    showToast('Cours supprimé');
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-300 mx-auto px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <Image
              src="/pwa-192x192.png"
              alt="Carnet de Suivi"
              width={40}
              height={40}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-md shrink-0"
              priority
            />
            <div className="min-w-0">
              <h1 className="font-headline text-headline-md text-light-on-surface truncate">
                Carnet de Suivi
              </h1>
              <p className="font-label text-label-sm text-light-on-surface-variant truncate hidden sm:block">
                Gestion des cours de renforcement par année
              </p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <PWAInstallButton variant="header" />
            <ThemeToggle variant="icon" />
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="inline-flex items-center justify-center w-10 h-10 md:w-auto md:px-gutter-md md:gap-gutter-xs rounded-md bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low transition-colors font-label text-label-md"
            >
              <LogOut className="w-4.5 h-4.5" aria-hidden="true" />
              <span className="hidden md:inline">Déconnexion</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingCourse(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-10 md:min-h-11 px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-md md:text-label-lg hover:bg-light-primary-container transition-colors shrink-0"
            >
              <Plus className="w-4.5 h-4.5" aria-hidden="true" />
              <span>Nouveau cours</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-300 mx-auto px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl flex flex-col gap-gutter-lg md:gap-gutter-xl">
        {/* Overview Metrics */}
        <section
          aria-label="Aperçu des cours"
          className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md md:gap-gutter-lg items-stretch"
        >
          <div className="md:col-span-2 p-gutter-lg md:p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface text-balance">
                Mes cours de renforcement
              </h2>
              <p className="font-body text-body-md md:text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
                Sélectionnez un cours pour suivre les paiements mensuels, les
                arriérés et l&apos;historique de l&apos;année.
              </p>
            </div>
            <div className="flex flex-col sm:items-end gap-gutter-xs shrink-0">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Cours actifs
              </span>
              <p className="font-display text-display-md-mobile md:text-display-md text-light-primary tabular-nums">
                {courses.length} cours
              </p>
            </div>
          </div>

          <div className="p-gutter-lg md:p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Total élèves suivis
            </span>
            <p className="font-display text-display-md-mobile md:text-display-md text-light-on-surface tabular-nums">
              {totalStudents} {totalStudents > 1 ? 'élèves' : 'élève'}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Répartis sur {availableYears.length}{' '}
              {availableYears.length > 1 ? 'années scolaires' : 'année scolaire'}
            </p>
          </div>
        </section>

        {/* Filter Bar */}
        <section
          aria-label="Filtrer les cours"
          className="flex flex-wrap items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setActiveYear('all');
                setCurrentPage(1);
              }}
              aria-pressed={activeYear === 'all'}
              className={`shrink-0 inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                activeYear === 'all'
                  ? 'bg-light-secondary text-light-on-secondary'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span>Toutes les années</span>
            </button>

            {availableYears.map((year) => {
              const selected = activeYear === year;
              return (
                <button
                  key={year}
                  type="button"
                  onClick={() => {
                    setActiveYear(year);
                    setCurrentPage(1);
                  }}
                  aria-pressed={selected}
                  className={`shrink-0 inline-flex items-center justify-center min-h-9 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                    selected
                      ? 'bg-light-secondary text-light-on-secondary'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <span>{year}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-gutter-md">
            <Link
              href="/nouveau-cours"
              className="font-label text-label-sm text-light-primary hover:underline hidden sm:inline"
            >
              Création détaillée avec aperçu
            </Link>
            <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
              {filteredCourses.length} cours{' '}
              {filteredCourses.length > 1 ? 'affichés' : 'affiché'}
            </span>
          </div>
        </section>

        {/* Course Grid */}
        {loading ? (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant animate-pulse p-gutter-lg"
              />
            ))}
          </section>
        ) : courses.length === 0 ? (
          <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col items-center justify-center text-center gap-gutter-md py-14">
            <span className="inline-flex items-center justify-center w-13 h-13 rounded-md bg-light-surface-container text-light-primary">
              <BookOpen className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-gutter-xs max-w-110">
              <h3 className="font-headline text-headline-md text-light-on-surface">
                Aucun cours enregistré
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Créez votre premier cours de renforcement ou chargez le jeu
                d&apos;exemple pour découvrir l&apos;application immédiatement.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
              <Link
                href="/nouveau-cours"
                className="inline-flex items-center justify-center gap-gutter-xs min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
              >
                <Plus className="w-4.5 h-4.5" aria-hidden="true" />
                <span>Créer mon premier cours</span>
              </Link>
            </div>
          </section>
        ) : filteredCourses.length === 0 ? (
          <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Aucun cours pour cette année.
            </p>
          </section>
        ) : (
          <section
            aria-label="Grille des cours"
            className="flex flex-col gap-gutter-lg"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md md:gap-gutter-lg items-stretch">
              {paginatedCourses.map((course, idx) => {
              const palette =
                COURSE_COLOR_STYLES[course.color] || COURSE_COLOR_STYLES.cobalt;
              const isNewEmpty = course.studentCount === 0 && !course.isClosed;

              return (
                <motion.article
                  key={course.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: Math.min(idx * 0.04, 0.2),
                    ease: [0.2, 0, 0, 1],
                  }}
                  className="h-full p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-gutter-lg hover:border-light-primary/40 transition-colors"
                >
                  <div className="flex flex-col gap-gutter-md">
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <span
                        className={`inline-flex items-center justify-center w-11 h-11 rounded-md ${palette.badgeBg} ${palette.badgeText} shrink-0`}
                        aria-hidden="true"
                      >
                        <BookOpen className="w-5.5 h-5.5" />
                      </span>
                      <button
                        type="button"
                        aria-label={`Configurer ${course.title}`}
                        onClick={() => {
                          setEditingCourse(course);
                          setModalOpen(true);
                        }}
                        className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low shrink-0 transition-colors"
                      >
                        <SlidersHorizontal className="w-4.5 h-4.5" />
                      </button>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <h3 className="font-title text-title-md text-light-on-surface text-balance">
                        {course.title}
                      </h3>
                      <div className="flex items-center flex-wrap gap-gutter-xs">
                        <span className="font-mono text-mono-sm px-gutter-xs py-0.5 rounded-sm bg-light-surface-container text-light-on-surface tabular-nums">
                          {course.year}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {formatFCFA(course.monthlyFee)} / mois
                        </span>
                      </div>
                    </div>
                  </div>

                  <footer className="flex items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
                    <div className="flex items-center flex-wrap gap-gutter-sm">
                      <span className="font-label text-label-md text-light-on-surface tabular-nums">
                        {course.studentCount}{' '}
                        {course.studentCount > 1 ? 'élèves' : 'élève'}
                      </span>
                      {course.isClosed ? (
                        <StatusBadge
                          status="paid"
                          labelOverride="Année clôturée"
                        />
                      ) : course.arrearsCount > 0 ? (
                        <StatusBadge
                          status="arrears"
                          arrearsCount={course.arrearsCount}
                        />
                      ) : isNewEmpty ? (
                        <StatusBadge
                          status="paid"
                          labelOverride="Nouveau cours"
                        />
                      ) : (
                        <StatusBadge
                          status="paid"
                          labelOverride="Tous à jour"
                        />
                      )}
                    </div>

                    <Link
                      href={`/cours/${course.id}`}
                      className="inline-flex items-center justify-center gap-gutter-xs min-h-10 px-gutter-md py-gutter-xs rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors shrink-0"
                    >
                      <span>Ouvrir</span>
                      <ArrowRight
                        className="w-4 h-4"
                        aria-hidden="true"
                      />
                    </Link>
                  </footer>
                </motion.article>
              );
              })}
            </div>
            <Pagination
              currentPage={safePage}
              totalItems={filteredCourses.length}
              onPageChange={setCurrentPage}
              itemLabel={{ singular: 'cours', plural: 'cours' }}
              variant="card"
            />
          </section>
        )}
      </main>

      <CourseModal
        open={modalOpen}
        editingCourse={editingCourse}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveCourse}
        onDelete={handleDeleteCourse}
      />
    </div>
  );
}
