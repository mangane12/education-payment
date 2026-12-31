'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  History,
  LogOut,
  Users,
} from 'lucide-react';
import type { Course } from '@/lib/types';
import { COURSE_COLOR_STYLES } from '@/lib/types';
import { formatFCFA } from '@/lib/format';
import { useAuth } from './AuthProvider';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeToggle } from './ThemeToggle';

export type WorkspaceSection = 'suivi' | 'eleves' | 'historique';

export function CourseWorkspaceShell({
  course,
  activeSection,
  children,
}: {
  course: Course;
  activeSection: WorkspaceSection;
  children: React.ReactNode;
}) {
  const { signOut } = useAuth();
  const palette = COURSE_COLOR_STYLES[course.color] || COURSE_COLOR_STYLES.cobalt;

  const navItems: Array<{
    key: WorkspaceSection;
    href: string;
    desktopLabel: string;
    mobileLabel: string;
    Icon: typeof ClipboardCheck;
  }> = [
    {
      key: 'suivi',
      href: `/cours/${course.id}`,
      desktopLabel: 'Suivi du mois',
      mobileLabel: 'Suivi',
      Icon: ClipboardCheck,
    },
    {
      key: 'eleves',
      href: `/cours/${course.id}/eleves`,
      desktopLabel: 'Liste des élèves',
      mobileLabel: 'Élèves',
      Icon: Users,
    },
    {
      key: 'historique',
      href: `/cours/${course.id}/historique`,
      desktopLabel: 'Historique',
      mobileLabel: 'Historique',
      Icon: History,
    },
  ];

  return (
    <div className="min-h-screen flex bg-light-surface">
      {/* Persistent Desktop Sidebar */}
      <aside className="hidden md:flex w-65 shrink-0 min-h-screen sticky top-0 h-screen bg-light-surface-container-lowest border-r border-light-outline-variant p-gutter-lg flex-col justify-between">
        <div className="flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-md">
            <Link
              href="/"
              className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary hover:underline"
            >
              <ArrowLeft className="w-4.5 h-4.5" aria-hidden="true" />
              <span>Tous mes cours</span>
            </Link>

            <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
              <div className="flex items-center gap-gutter-sm">
                <span
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-md ${palette.badgeBg} ${palette.badgeText} shrink-0`}
                  aria-hidden="true"
                >
                  <BookOpen className="w-4.5 h-4.5" />
                </span>
                <span className="font-title text-title-md text-light-on-surface line-clamp-2">
                  {course.title}
                </span>
              </div>
              <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {course.year} · {formatFCFA(course.monthlyFee)} / mois
              </p>
            </div>
          </div>

          <nav aria-label="Navigation du cours" className="flex flex-col gap-gutter-xs">
            {navItems.map(({ key, href, desktopLabel, Icon }) => {
              const isActive = activeSection === key;
              return (
                <Link
                  key={key}
                  href={href}
                  className={`flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors ${
                    isActive
                      ? 'bg-light-surface-container text-light-primary'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{desktopLabel}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-md">
          <div>
            <p className="font-label text-label-sm text-light-on-surface-variant">
              Tarif mensuel fixe
            </p>
            <p className="font-mono text-mono-md text-light-on-surface tabular-nums">
              {formatFCFA(course.monthlyFee)}
            </p>
          </div>
          <PWAInstallButton variant="row" />
          <ThemeToggle variant="row" />
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface transition-colors"
          >
            <LogOut className="w-3.75 h-3.75" aria-hidden="true" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 pb-19 md:pb-0">
        {children}
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigation principale"
        className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-md py-gutter-sm"
      >
        <div className="grid grid-cols-3 gap-gutter-xs max-w-120 mx-auto">
          {navItems.map(({ key, href, mobileLabel, Icon }) => {
            const isActive = activeSection === key;
            return (
              <Link
                key={key}
                href={href}
                className={`flex flex-col items-center justify-center gap-0.5 py-gutter-xs rounded-md transition-colors ${
                  isActive
                    ? 'text-light-primary bg-light-surface-container-low'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <Icon className="w-5.5 h-5.5" aria-hidden="true" />
                <span className="font-label text-label-sm">{mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
