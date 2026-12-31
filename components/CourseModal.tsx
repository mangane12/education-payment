"use client";

import React, { useState } from "react";
import { Check, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  COURSE_COLORS,
  COURSE_COLOR_STYLES,
  type Course,
  type CourseColor,
} from "@/lib/types";

type CourseSaveData = {
  title: string;
  year: string;
  monthlyFee: number;
  color: CourseColor;
  isClosed: boolean;
};

export function CourseModal({
  open,
  editingCourse,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  editingCourse: Course | null;
  onClose: () => void;
  onSave: (data: CourseSaveData) => Promise<void>;
  onDelete?: (courseId: string) => Promise<void>;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-scrim p-0 sm:p-gutter-lg"
          onClick={onClose}
        >
          <CourseModalForm
            key={editingCourse?.id ?? "new"}
            editingCourse={editingCourse}
            onClose={onClose}
            onSave={onSave}
            onDelete={onDelete}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CourseModalForm({
  editingCourse,
  onClose,
  onSave,
  onDelete,
}: {
  editingCourse: Course | null;
  onClose: () => void;
  onSave: (data: CourseSaveData) => Promise<void>;
  onDelete?: (courseId: string) => Promise<void>;
}) {
  const [title, setTitle] = useState(editingCourse?.title ?? "");
  const [year, setYear] = useState(editingCourse?.year ?? "2026–2027");
  const [monthlyFee, setMonthlyFee] = useState(
    editingCourse ? String(editingCourse.monthlyFee) : "10000",
  );
  const [color, setColor] = useState<CourseColor>(
    editingCourse?.color ?? "cobalt",
  );
  const [isClosed, setIsClosed] = useState(editingCourse?.isClosed ?? false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedTitle = title.trim();
    const trimmedYear = year.trim();
    const fee = Number(monthlyFee);

    if (!trimmedTitle) {
      setError("Veuillez saisir un titre pour le cours.");
      return;
    }
    if (trimmedYear.length < 4) {
      setError("Veuillez saisir une année scolaire valide (ex : 2026–2027).");
      return;
    }
    if (!Number.isFinite(fee) || fee < 500 || fee > 10000000) {
      setError(
        "La mensualité doit être comprise entre 500 et 10 000 000 FCFA.",
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        title: trimmedTitle,
        year: trimmedYear,
        monthlyFee: Math.round(fee),
        color,
        isClosed,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer ce cours.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteConfirmed() {
    if (!editingCourse || !onDelete) return;
    setSubmitting(true);
    setError(null);
    try {
      await onDelete(editingCourse.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de supprimer ce cours.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
      onClick={(e) => e.stopPropagation()}
      onSubmit={handleSubmit}
      className="w-full max-w-120 bg-light-surface-container-lowest rounded-t-lg sm:rounded-lg border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
    >
      <header className="flex items-center justify-between">
        <h3 className="font-headline text-headline-md text-light-on-surface">
          {editingCourse ? "Configurer le cours" : "Nouveau cours"}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      <div className="flex flex-col gap-gutter-xs">
        <label
          htmlFor="modal-course-title"
          className="font-label text-label-md text-light-on-surface"
        >
          Titre du cours
        </label>
        <input
          id="modal-course-title"
          type="text"
          required
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex : Renforcement Mathématiques"
          className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="modal-course-year"
            className="font-label text-label-md text-light-on-surface"
          >
            Année
          </label>
          <input
            id="modal-course-year"
            type="text"
            required
            maxLength={30}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="Ex : 2026–2027"
            className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary tabular-nums"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="modal-course-fee"
            className="font-label text-label-md text-light-on-surface"
          >
            Mensualité (FCFA)
          </label>
          <input
            id="modal-course-fee"
            type="number"
            min={500}
            max={10000000}
            step={500}
            required
            value={monthlyFee}
            onChange={(e) => setMonthlyFee(e.target.value)}
            placeholder="10000"
            className="w-full min-h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary tabular-nums"
          />
        </div>
      </div>

      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-light-on-surface">
          Couleur distinctive (optionnel)
        </span>
        <div className="flex items-center gap-gutter-md pt-gutter-xs">
          {COURSE_COLORS.map((key) => {
            const palette = COURSE_COLOR_STYLES[key];
            const selected = color === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setColor(key)}
                aria-label={palette.label}
                aria-pressed={selected}
                className={`w-9 h-9 rounded-full ${palette.badgeBg} ${palette.badgeText} inline-flex items-center justify-center transition-all ${
                  selected ? `ring-2 ring-offset-2 ${palette.ring}` : ""
                }`}
              >
                {selected && <Check className="w-4.5 h-4.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {editingCourse && (
        <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
          <div>
            <p className="font-label text-label-md text-light-on-surface">
              Année clôturée
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Affiche le statut « Année clôturée » sur la carte.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isClosed}
            onClick={() => setIsClosed((v) => !v)}
            className={`relative inline-flex h-7 w-48 shrink-0 items-center rounded-full border transition-colors ${
              isClosed
                ? "bg-light-primary border-light-primary"
                : "bg-light-surface-container-high border-light-outline-variant"
            }`}
          >
            <span
              className={`inline-block h-5.5 w-5.5 rounded-full bg-light-surface-container-lowest transition-transform ${
                isClosed ? "translate-x-5.5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="font-body text-body-md text-light-error">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-gutter-md pt-gutter-sm">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="inline-flex items-center justify-center min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center min-h-11 px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
        >
          {submitting ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>

      {editingCourse && onDelete && (
        <div className="pt-gutter-sm border-t border-light-outline-variant">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-error hover:underline"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Supprimer ce cours</span>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-error-container text-light-on-error-container">
              <span className="font-label text-label-sm">
                Confirmer la suppression définitive ?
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
                  disabled={submitting}
                  onClick={() => void handleDeleteConfirmed()}
                  className="px-gutter-sm py-1 rounded-md bg-light-error text-light-on-error font-label text-label-sm"
                >
                  Supprimer
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </motion.form>
  );
}
