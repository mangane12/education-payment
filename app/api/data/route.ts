import { NextResponse } from 'next/server';
import { formatMonthLabel, getCurrentMonthKey, formatDateDDMMYYYY } from '@/lib/format';
import { assertValidId, assertValidMonthKey, assertValidPaidDate, assertValidPaymentAmount, generateSafeId, sanitizeCourseInput, sanitizeStudentInput } from '@/lib/validation';
import type { Course, Payment, Student } from '@/lib/types';
import { getSessionUser } from '@/lib/server-auth';
import { getPool, withTransaction } from '@/lib/server-db';

function isInfrastructureError(error: unknown): boolean {
  if (!(error instanceof Error)) return true;
  if ('code' in error && error.code) return true;
  if (error.name === 'AggregateError' || error.name === 'DatabaseError') return true;
  return /DATABASE_URL|certificate|SSL|TLS|timeout|Connection terminated|ECONN|ENOTFOUND|MaxClients/i.test(error.message);
}

function courseRow(row: Record<string, unknown>): Course {
  return { id: String(row.id), ownerId: String(row.owner_id), title: String(row.title), year: String(row.year), monthlyFee: Number(row.monthly_fee), color: row.color as Course['color'], isClosed: Boolean(row.is_closed), studentCount: Number(row.student_count), arrearsCount: Number(row.arrears_count), createdAt: row.created_at as Course['createdAt'], updatedAt: row.updated_at as Course['updatedAt'] };
}
function studentRow(row: Record<string, unknown>): Student {
  return { id: String(row.id), ownerId: String(row.owner_id), courseId: String(row.course_id), name: String(row.name), grade: String(row.grade), parentPhone: String(row.parent_phone), startMonth: String(row.start_month), createdAt: row.created_at as Student['createdAt'], updatedAt: row.updated_at as Student['updatedAt'] };
}
function paymentRow(row: Record<string, unknown>): Payment {
  return { id: String(row.id), ownerId: String(row.owner_id), courseId: String(row.course_id), studentId: String(row.student_id), studentName: String(row.student_name), studentGrade: String(row.student_grade), monthKey: String(row.month_key), monthLabel: String(row.month_label), amount: Number(row.amount), paidDate: String(row.paid_date), createdAt: row.created_at as Payment['createdAt'] };
}
function courseInput(body: Record<string, unknown>) {
  return sanitizeCourseInput({ title: String(body.title ?? ''), year: String(body.year ?? ''), monthlyFee: Number(body.monthlyFee), color: body.color as Course['color'], isClosed: Boolean(body.isClosed) });
}
async function syncCourseCounts(client: import('pg').PoolClient, courseId: string, ownerId: string) {
  const { rows } = await client.query(`
    WITH current_month AS (SELECT to_char(date_trunc('month', CURRENT_DATE), 'YYYY-MM') AS key),
    counts AS (
      SELECT count(*)::int AS student_count,
        count(*) FILTER (WHERE EXISTS (
          SELECT 1 FROM generate_series(to_date(s.start_month || '-01', 'YYYY-MM-DD'), date_trunc('month', CURRENT_DATE)::date - interval '1 month', interval '1 month') m
          WHERE NOT EXISTS (SELECT 1 FROM payments p WHERE p.student_id = s.id AND p.month_key = to_char(m, 'YYYY-MM'))
        ))::int AS arrears_count
      FROM students s WHERE s.course_id = $1 AND s.owner_id = $2
    )
    UPDATE courses c SET student_count = counts.student_count, arrears_count = counts.arrears_count, updated_at = now()
    FROM counts WHERE c.id = $1 AND c.owner_id = $2 RETURNING c.*`, [courseId, ownerId]);
  return rows[0] ? courseRow(rows[0]) : null;
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: 'Origine de requête invalide.' }, { status: 403 });
  let user;
  try {
    user = await getSessionUser();
  } catch (error) {
    const meta =
      error instanceof Error
        ? {
            name: error.name,
            ...('code' in error && error.code ? { code: String(error.code) } : {}),
          }
        : { name: 'UnknownError' };
    console.error('Session check failed', meta);
    return NextResponse.json({ error: 'Une erreur est survenue lors de l’opération.' }, { status: 500 });
  }
  if (!user) return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 });
  try {
    const pool = getPool();
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: 'Requête JSON invalide.' }, { status: 400 });
    }
    const action = String(body.action ?? '');
    const courseId = typeof body.courseId === 'string' ? body.courseId : '';
    if (courseId) assertValidId(courseId, 'Identifiant du cours');

    if (action === 'courses.list') {
      const { rows } = await pool.query('SELECT * FROM courses WHERE owner_id = $1 ORDER BY year DESC, title ASC LIMIT 500', [user.uid]);
      return NextResponse.json(rows.map(courseRow));
    }
    if (action === 'courses.get' || action === 'workspace.get') {
      const courseResult = await pool.query('SELECT * FROM courses WHERE id = $1 AND owner_id = $2', [courseId, user.uid]);
      const course = courseResult.rows[0] ? courseRow(courseResult.rows[0]) : null;
      if (action === 'courses.get') return NextResponse.json(course);
      if (!course) return NextResponse.json({ course: null, students: [], payments: [] });
      const [students, payments] = await Promise.all([
        pool.query('SELECT * FROM students WHERE course_id = $1 AND owner_id = $2 ORDER BY name', [courseId, user.uid]),
        pool.query('SELECT * FROM payments WHERE course_id = $1 AND owner_id = $2', [courseId, user.uid]),
      ]);
      return NextResponse.json({ course, students: students.rows.map(studentRow), payments: payments.rows.map(paymentRow) });
    }
    if (action === 'courses.create') {
      const input = courseInput(body);
      const id = generateSafeId('crs');
      const { rows } = await pool.query('INSERT INTO courses(id, owner_id, title, year, monthly_fee, color, is_closed) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *', [id, user.uid, input.title, input.year, input.monthlyFee, input.color, input.isClosed]);
      return NextResponse.json(courseRow(rows[0]), { status: 201 });
    }
    if (action === 'courses.update') {
      const input = courseInput(body);
      const { rows } = await pool.query('UPDATE courses SET title=$3, year=$4, monthly_fee=$5, color=$6, is_closed=$7, updated_at=now() WHERE id=$1 AND owner_id=$2 RETURNING *', [courseId, user.uid, input.title, input.year, input.monthlyFee, input.color, input.isClosed]);
      return rows[0] ? NextResponse.json(courseRow(rows[0])) : NextResponse.json({ error: 'Cours introuvable.' }, { status: 404 });
    }
    if (action === 'courses.delete') {
      const result = await pool.query('DELETE FROM courses WHERE id=$1 AND owner_id=$2', [courseId, user.uid]);
      return result.rowCount ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Cours introuvable.' }, { status: 404 });
    }
    if (action === 'students.list' || action === 'payments.list') {
      const table = action === 'students.list' ? 'students' : 'payments';
      const { rows } = await pool.query(`SELECT * FROM ${table} WHERE course_id=$1 AND owner_id=$2 ORDER BY ${table === 'students' ? 'name' : 'month_key DESC'}`, [courseId, user.uid]);
      return NextResponse.json(table === 'students' ? rows.map(studentRow) : rows.map(paymentRow));
    }
    if (action === 'students.create') {
      const valid = sanitizeStudentInput({ name: String(body.name ?? ''), grade: String(body.grade ?? ''), parentPhone: String(body.parentPhone ?? ''), startMonth: String(body.startMonth ?? '') });
      const id = generateSafeId('stu');
      const paymentMonth = String(body.currentMonthKey ?? getCurrentMonthKey());
      assertValidMonthKey(paymentMonth);
      const created = await withTransaction(async (client) => {
        const parent = await client.query('SELECT * FROM courses WHERE id=$1 AND owner_id=$2 FOR UPDATE', [courseId, user.uid]);
        if (!parent.rows[0]) throw new Error('NOT_FOUND');
        const s = await client.query('INSERT INTO students(id,course_id,owner_id,name,grade,parent_phone,start_month) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *', [id, courseId, user.uid, valid.name, valid.grade, valid.parentPhone, valid.startMonth]);
        let payment: Payment | null = null;
        if (body.payCurrentMonthNow === true && valid.startMonth <= paymentMonth) {
          const p = await client.query('INSERT INTO payments(id,course_id,owner_id,student_id,student_name,student_grade,month_key,month_label,amount,paid_date) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *', [`${id}_${paymentMonth}`, courseId, user.uid, id, valid.name, valid.grade, paymentMonth, formatMonthLabel(paymentMonth), Number(parent.rows[0].monthly_fee), formatDateDDMMYYYY()]);
          payment = paymentRow(p.rows[0]);
        }
        await syncCourseCounts(client, courseId, user.uid);
        return { student: studentRow(s.rows[0]), createdPayment: payment };
      });
      return NextResponse.json(created, { status: 201 });
    }
    if (action === 'students.update') {
      const studentId = String(body.studentId ?? ''); assertValidId(studentId, 'Identifiant élève');
      const valid = sanitizeStudentInput({ name: String(body.name ?? ''), grade: String(body.grade ?? ''), parentPhone: String(body.parentPhone ?? ''), startMonth: String(body.startMonth ?? '') });
      const updated = await withTransaction(async (client) => {
        const { rows } = await client.query('UPDATE students SET name=$4, grade=$5, parent_phone=$6, start_month=$7, updated_at=now() WHERE id=$1 AND course_id=$2 AND owner_id=$3 RETURNING *', [studentId, courseId, user.uid, valid.name, valid.grade, valid.parentPhone, valid.startMonth]);
        await syncCourseCounts(client, courseId, user.uid);
        return rows[0] ? studentRow(rows[0]) : null;
      });
      return updated ? NextResponse.json(updated) : NextResponse.json({ error: 'Élève introuvable.' }, { status: 404 });
    }
    if (action === 'students.delete') {
      const studentId = String(body.studentId ?? ''); assertValidId(studentId, 'Identifiant élève');
      const result = await withTransaction(async (client) => {
        const deleted = await client.query('DELETE FROM students WHERE id=$1 AND course_id=$2 AND owner_id=$3', [studentId, courseId, user.uid]);
        await syncCourseCounts(client, courseId, user.uid);
        return deleted.rowCount;
      });
      return result ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Élève introuvable.' }, { status: 404 });
    }
    if (action === 'payments.record') {
      const studentId = String(body.studentId ?? ''); assertValidId(studentId, 'Identifiant élève');
      const monthKeys = Array.isArray(body.monthKeys) ? body.monthKeys.map(String) : [];
      if (monthKeys.length > 24) throw new Error('Trop de mois sélectionnés.');
      for (const month of monthKeys) assertValidMonthKey(month);
      const paidDate = assertValidPaidDate(typeof body.paidDate === 'string' ? body.paidDate : formatDateDDMMYYYY());
      const inserted = await withTransaction(async (client) => {
        const { rows } = await client.query('SELECT s.*, c.monthly_fee FROM students s JOIN courses c ON c.id=s.course_id AND c.owner_id=s.owner_id WHERE s.id=$1 AND s.course_id=$2 AND s.owner_id=$3 FOR UPDATE OF s', [studentId, courseId, user.uid]);
        if (!rows[0]) throw new Error('NOT_FOUND');
        const student = rows[0];
        const created: Payment[] = [];
        for (const month of [...new Set(monthKeys)]) {
          const result = await client.query('INSERT INTO payments(id,course_id,owner_id,student_id,student_name,student_grade,month_key,month_label,amount,paid_date) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (student_id,month_key) DO NOTHING RETURNING *', [`${studentId}_${month}`, courseId, user.uid, studentId, student.name, student.grade, month, formatMonthLabel(month), assertValidPaymentAmount(Number(student.monthly_fee)), paidDate]);
          if (result.rows[0]) created.push(paymentRow(result.rows[0]));
        }
        await syncCourseCounts(client, courseId, user.uid);
        return created;
      });
      return NextResponse.json(inserted);
    }
    if (action === 'payments.revert') {
      const paymentId = String(body.paymentId ?? ''); assertValidId(paymentId, 'Identifiant paiement');
      const result = await withTransaction(async (client) => {
        const deleted = await client.query('DELETE FROM payments WHERE id=$1 AND course_id=$2 AND owner_id=$3', [paymentId, courseId, user.uid]);
        await syncCourseCounts(client, courseId, user.uid);
        return deleted.rowCount;
      });
      return result ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Paiement introuvable.' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Opération inconnue.' }, { status: 400 });
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') return NextResponse.json({ error: 'Élément introuvable.' }, { status: 404 });
    if (error instanceof Error && !isInfrastructureError(error)) return NextResponse.json({ error: error.message }, { status: 400 });
    const meta =
      error instanceof Error
        ? {
            name: error.name,
            ...('code' in error && error.code ? { code: String(error.code) } : {}),
          }
        : { name: 'UnknownError' };
    console.error('Database operation failed', meta);
    return NextResponse.json({ error: 'Une erreur est survenue lors de l’opération.' }, { status: 500 });
  }
}
