import type { Course, CourseColor, Payment, Student } from './types';

async function call<T>(action: string, values: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch('/api/data', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    cache: 'no-store',
    body: JSON.stringify({ action, ...values }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Une erreur est survenue.');
  return data as T;
}

export async function listCourses(_uid: string): Promise<Course[]> {
  return call('courses.list');
}

export async function getCourse(courseId: string): Promise<Course | null> {
  return call('courses.get', { courseId });
}

export async function createCourse(_uid: string, input: { title: string; year: string; monthlyFee: number; color: CourseColor; isClosed?: boolean }): Promise<string> {
  const course = await call<Course>('courses.create', input as unknown as Record<string, unknown>);
  return course.id;
}

export async function updateCourse(courseId: string, input: { title: string; year: string; monthlyFee: number; color: CourseColor; isClosed: boolean }): Promise<void> {
  await call('courses.update', { courseId, ...input });
}

export async function deleteCourseDeep(_uid: string, courseId: string): Promise<void> {
  await call('courses.delete', { courseId });
}

export async function listCourseStudents(_uid: string, courseId: string): Promise<Student[]> {
  return call('students.list', { courseId });
}

export async function listCoursePayments(_uid: string, courseId: string): Promise<Payment[]> {
  return call('payments.list', { courseId });
}

export async function getCourseWorkspaceData(_uid: string, courseId: string) {
  return call<{ course: Course | null; students: Student[]; payments: Payment[] }>('workspace.get', { courseId });
}

export async function createStudentWithOptionalPayment(params: {
  uid: string; course: Course; name: string; grade: string; parentPhone: string;
  startMonth: string; payCurrentMonthNow: boolean; currentMonthKey: string;
  existingStudents: Student[]; existingPayments: Payment[];
}): Promise<{ student: Student; createdPayment: Payment | null }> {
  return call('students.create', {
    courseId: params.course.id, name: params.name, grade: params.grade,
    parentPhone: params.parentPhone, startMonth: params.startMonth,
    payCurrentMonthNow: params.payCurrentMonthNow, currentMonthKey: params.currentMonthKey,
  });
}

export async function updateStudentAndSync(params: {
  courseId: string; studentId: string; name: string; grade: string; parentPhone: string;
  startMonth: string; existingStudents: Student[]; existingPayments: Payment[]; referenceMonthKey: string;
}): Promise<void> {
  await call('students.update', params as unknown as Record<string, unknown>);
}

export async function deleteStudentAndPayments(params: {
  courseId: string; studentId: string; existingStudents: Student[]; existingPayments: Payment[]; referenceMonthKey: string;
}): Promise<void> {
  await call('students.delete', { courseId: params.courseId, studentId: params.studentId });
}

export async function recordStudentPayments(params: {
  uid: string; course: Course; student: Student; monthKeys: string[]; existingStudents: Student[];
  existingPayments: Payment[]; referenceMonthKey: string; paidDate?: string;
}): Promise<Payment[]> {
  return call('payments.record', {
    courseId: params.course.id, studentId: params.student.id, monthKeys: params.monthKeys, paidDate: params.paidDate,
  });
}

export async function revertPaymentReceipt(params: {
  courseId: string; paymentId: string; existingStudents: Student[]; existingPayments: Payment[]; referenceMonthKey: string;
}): Promise<void> {
  await call('payments.revert', { courseId: params.courseId, paymentId: params.paymentId });
}
