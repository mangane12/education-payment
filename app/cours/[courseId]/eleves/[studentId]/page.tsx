import { AuthGate } from '@/components/AuthGate';
import { StudentDetailView } from '@/components/StudentDetailView';

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ courseId: string; studentId: string }>;
}) {
  const { courseId, studentId } = await params;
  return (
    <AuthGate>
      <StudentDetailView courseId={courseId} studentId={studentId} />
    </AuthGate>
  );
}
