import type { CourseColor } from './types';
import { COURSE_COLORS } from './types';

// Shared limits for client-side and server-side input validation.
export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  monthPattern: /^\d{4}-(0[1-9]|1[0-2])$/,
  datePattern: /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/[0-9]{4}$/,
  phonePattern: /^[0-9+()\-\s.]*$/,
  idMaxLength: 128,
  courseTitleMin: 1,
  courseTitleMax: 120,
  courseYearMin: 4,
  courseYearMax: 30,
  monthlyFeeMin: 500,
  monthlyFeeMax: 10000000,
  studentNameMin: 1,
  studentNameMax: 120,
  studentGradeMin: 1,
  studentGradeMax: 40,
  parentPhoneMax: 40,
  monthLabelMin: 1,
  monthLabelMax: 40,
  paymentAmountMin: 1,
  paymentAmountMax: 10000000,
} as const;

export function isValidId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= BLUEPRINT_LIMITS.idMaxLength &&
    BLUEPRINT_LIMITS.idPattern.test(id)
  );
}

export function assertValidId(id: string, label = 'Identifiant'): string {
  if (!isValidId(id)) {
    throw new Error(`${label} invalide.`);
  }
  return id;
}

export function assertValidMonthKey(monthKey: string): string {
  if (
    typeof monthKey !== 'string' ||
    !BLUEPRINT_LIMITS.monthPattern.test(monthKey)
  ) {
    throw new Error('La période (mois) est invalide.');
  }
  return monthKey;
}

export function assertValidPaidDate(paidDate: string): string {
  if (
    typeof paidDate !== 'string' ||
    !BLUEPRINT_LIMITS.datePattern.test(paidDate)
  ) {
    throw new Error('La date de paiement est invalide.');
  }
  return paidDate;
}

export function assertValidPaymentAmount(amount: number): number {
  const rounded = Math.round(Number(amount));
  if (
    !Number.isFinite(rounded) ||
    rounded < BLUEPRINT_LIMITS.paymentAmountMin ||
    rounded > BLUEPRINT_LIMITS.paymentAmountMax
  ) {
    throw new Error('Le montant du paiement est invalide.');
  }
  return rounded;
}

export function sanitizePhoneForTel(phone: string): string {
  return phone.replace(/[^0-9+*#]/g, '');
}

export function sanitizeCourseInput(input: {
  title: string;
  year: string;
  monthlyFee: number;
  color: CourseColor;
  isClosed?: boolean;
}) {
  const title = input.title.trim().slice(0, BLUEPRINT_LIMITS.courseTitleMax);
  const year = input.year.trim().slice(0, BLUEPRINT_LIMITS.courseYearMax);
  const monthlyFee = Math.round(Number(input.monthlyFee));
  const color: CourseColor = COURSE_COLORS.includes(input.color)
    ? input.color
    : 'cobalt';

  if (title.length < BLUEPRINT_LIMITS.courseTitleMin) {
    throw new Error('Le titre du cours est requis.');
  }
  if (year.length < BLUEPRINT_LIMITS.courseYearMin) {
    throw new Error("L'année scolaire doit comporter au moins 4 caractères.");
  }
  if (
    !Number.isFinite(monthlyFee) ||
    monthlyFee < BLUEPRINT_LIMITS.monthlyFeeMin ||
    monthlyFee > BLUEPRINT_LIMITS.monthlyFeeMax
  ) {
    throw new Error(
      `La mensualité doit être comprise entre ${BLUEPRINT_LIMITS.monthlyFeeMin} et ${BLUEPRINT_LIMITS.monthlyFeeMax} FCFA.`
    );
  }

  return {
    title,
    year,
    monthlyFee,
    color,
    isClosed: Boolean(input.isClosed),
  };
}

export function sanitizeStudentInput(input: {
  name: string;
  grade: string;
  parentPhone: string;
  startMonth: string;
}) {
  const name = input.name.trim().slice(0, BLUEPRINT_LIMITS.studentNameMax);
  const grade = input.grade.trim().slice(0, BLUEPRINT_LIMITS.studentGradeMax);
  const parentPhone = input.parentPhone
    .trim()
    .slice(0, BLUEPRINT_LIMITS.parentPhoneMax);
  const startMonth = input.startMonth.trim();

  if (name.length < BLUEPRINT_LIMITS.studentNameMin) {
    throw new Error("Le nom complet de l'élève est requis.");
  }
  if (grade.length < BLUEPRINT_LIMITS.studentGradeMin) {
    throw new Error('La classe est requise.');
  }
  if (!BLUEPRINT_LIMITS.phonePattern.test(parentPhone)) {
    throw new Error('Le numéro de téléphone contient des caractères invalides.');
  }
  if (!BLUEPRINT_LIMITS.monthPattern.test(startMonth)) {
    throw new Error('Le mois de début est invalide.');
  }

  return {
    name,
    grade,
    parentPhone,
    startMonth,
  };
}

export function generateSafeId(prefix = 'id'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 16) || 'id';
  let rand: string;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    rand = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  } else if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function'
  ) {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  } else {
    throw new Error('Générateur aléatoire cryptographique indisponible.');
  }
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`.slice(
    0,
    BLUEPRINT_LIMITS.idMaxLength
  );
}
