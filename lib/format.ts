import type { Payment, Student, StudentMonthSummary } from './types';

const MONTHS_FR = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
] as const;

const MONTHS_SHORT_FR = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
] as const;

export function formatFCFA(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatDateDDMMYYYY(date: Date = new Date()): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

export function parseMonthKey(monthKey: string): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  }
  return {
    year: Number(match[1]),
    month: Math.min(12, Math.max(1, Number(match[2]))),
  };
}

export function addMonths(monthKey: string, delta: number): string {
  const { year, month } = parseMonthKey(monthKey);
  const total = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(total / 12);
  const nextMonth = ((total % 12) + 12) % 12 + 1;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const { year, month } = parseMonthKey(monthKey);
  return `${MONTHS_FR[month - 1]} ${year}`;
}

export function formatMonthShort(monthKey: string): string {
  const { month } = parseMonthKey(monthKey);
  return MONTHS_SHORT_FR[month - 1];
}

export function formatOwedMonthsList(monthKeys: string[]): string {
  if (monthKeys.length === 0) return '';
  if (monthKeys.length === 1) {
    const { year, month } = parseMonthKey(monthKeys[0]);
    return `${MONTHS_SHORT_FR[month - 1]} ${year}`;
  }
  const uniqueYears = new Set(monthKeys.map((k) => parseMonthKey(k).year));
  if (uniqueYears.size === 1) {
    const year = parseMonthKey(monthKeys[0]).year;
    return `${monthKeys.map(formatMonthShort).join(', ')} ${year}`;
  }
  return monthKeys
    .map((k) => `${formatMonthShort(k)} ${parseMonthKey(k).year}`)
    .join(', ');
}

export function listMonthsBetween(startMonth: string, endMonth: string, maxMonths = 24): string[] {
  if (startMonth > endMonth) return [];
  const result: string[] = [];
  let cursor = startMonth;
  let guard = 0;
  while (cursor <= endMonth && guard < maxMonths) {
    result.push(cursor);
    cursor = addMonths(cursor, 1);
    guard++;
  }
  return result;
}

export function buildPaymentId(studentId: string, monthKey: string): string {
  return `${studentId}_${monthKey}`;
}

export function sortPaymentsDesc(payments: Payment[]): Payment[] {
  return [...payments].sort((a, b) => {
    if (a.monthKey !== b.monthKey) {
      return a.monthKey < b.monthKey ? 1 : -1;
    }
    const [da, ma, ya] = a.paidDate.split('/').map(Number);
    const [db, mb, yb] = b.paidDate.split('/').map(Number);
    const timeA = new Date(ya || 0, (ma || 1) - 1, da || 1).getTime();
    const timeB = new Date(yb || 0, (mb || 1) - 1, db || 1).getTime();
    return timeB - timeA;
  });
}

export function sortPaymentsByDateDesc(payments: Payment[]): Payment[] {
  return [...payments].sort((a, b) => {
    const [da, ma, ya] = a.paidDate.split('/').map(Number);
    const [db, mb, yb] = b.paidDate.split('/').map(Number);
    const timeA = new Date(ya || 0, (ma || 1) - 1, da || 1).getTime();
    const timeB = new Date(yb || 0, (mb || 1) - 1, db || 1).getTime();
    if (timeA !== timeB) return timeB - timeA;
    if (a.monthKey !== b.monthKey) return a.monthKey < b.monthKey ? 1 : -1;
    return a.studentName.localeCompare(b.studentName, 'fr');
  });
}

export function computeStudentSummaries(
  students: Student[],
  payments: Payment[],
  activeMonthKey: string,
  monthlyFee: number
): StudentMonthSummary[] {
  const byStudent = new Map<string, Payment[]>();
  for (const p of payments) {
    const arr = byStudent.get(p.studentId);
    if (arr) {
      arr.push(p);
    } else {
      byStudent.set(p.studentId, [p]);
    }
  }

  return students.map((student) => {
    const studentPayments = sortPaymentsDesc(byStudent.get(student.id) || []);
    const paidKeys = new Set(studentPayments.map((p) => p.monthKey));
    const billableMonths = listMonthsBetween(student.startMonth, activeMonthKey, 24);
    const owedMonths = billableMonths.filter((m) => !paidKeys.has(m));
    const arrearsMonths = owedMonths.filter((m) => m < activeMonthKey);
    const currentMonthPayment =
      studentPayments.find((p) => p.monthKey === activeMonthKey) || null;

    let status: StudentMonthSummary['status'] = 'paid';
    if (arrearsMonths.length > 0) {
      status = 'arrears';
    } else if (owedMonths.length > 0) {
      status = 'pending';
    }

    return {
      student,
      status,
      arrearsMonths,
      owedMonths,
      currentMonthPayment,
      totalOwedAmount: owedMonths.length * monthlyFee,
      lastPayment: studentPayments[0] || null,
      studentPayments,
    };
  });
}

export function countArrearsStudents(
  students: Student[],
  payments: Payment[],
  referenceMonthKey: string = getCurrentMonthKey()
): number {
  const summaries = computeStudentSummaries(students, payments, referenceMonthKey, 0);
  return summaries.filter((s) => s.status === 'arrears').length;
}
