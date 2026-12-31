export type CourseColor = 'cobalt' | 'vert' | 'ambre' | 'framboise' | 'indigo';

export interface Course {
  id: string;
  ownerId: string;
  title: string;
  year: string;
  monthlyFee: number;
  color: CourseColor;
  isClosed: boolean;
  studentCount: number;
  arrearsCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Student {
  id: string;
  ownerId: string;
  courseId: string;
  name: string;
  grade: string;
  parentPhone: string;
  startMonth: string; // YYYY-MM
  createdAt?: string;
  updatedAt?: string;
}

export interface Payment {
  id: string;
  ownerId: string;
  courseId: string;
  studentId: string;
  studentName: string;
  studentGrade: string;
  monthKey: string; // YYYY-MM
  monthLabel: string; // e.g. "Décembre 2026"
  amount: number;
  paidDate: string; // DD/MM/YYYY
  createdAt?: string;
}

export type StudentPaymentStatus = 'paid' | 'pending' | 'arrears';

export interface StudentMonthSummary {
  student: Student;
  status: StudentPaymentStatus;
  arrearsMonths: string[]; // monthKeys strictly < activeMonth
  owedMonths: string[]; // monthKeys <= activeMonth that are unpaid
  currentMonthPayment: Payment | null;
  totalOwedAmount: number;
  lastPayment: Payment | null;
  studentPayments: Payment[];
}

export const COURSE_COLOR_STYLES: Record<
  CourseColor,
  { badgeBg: string; badgeText: string; ring: string; label: string }
> = {
  cobalt: {
    badgeBg: 'bg-light-primary',
    badgeText: 'text-light-on-primary',
    ring: 'ring-light-primary',
    label: 'Bleu cobalt',
  },
  vert: {
    badgeBg: 'bg-success',
    badgeText: 'text-on-success',
    ring: 'ring-success',
    label: 'Vert',
  },
  ambre: {
    badgeBg: 'bg-warning',
    badgeText: 'text-on-warning',
    ring: 'ring-warning',
    label: 'Ambre',
  },
  framboise: {
    badgeBg: 'bg-light-tertiary',
    badgeText: 'text-light-on-tertiary',
    ring: 'ring-light-tertiary',
    label: 'Framboise',
  },
  indigo: {
    badgeBg: 'bg-light-secondary',
    badgeText: 'text-light-on-secondary',
    ring: 'ring-light-secondary',
    label: 'Indigo',
  },
};

export const COURSE_COLORS: CourseColor[] = [
  'cobalt',
  'vert',
  'ambre',
  'framboise',
  'indigo',
];

export const DEFAULT_GRADES = ['6ème', '5ème', '4ème', '3ème', 'Seconde', '1ère', 'Terminale', ] as const;





