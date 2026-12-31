import { AuthGate } from '@/components/AuthGate';
import { StudentRosterView } from '@/components/StudentRosterView';

export default async function StudentRosterPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return (
    <AuthGate>
      <StudentRosterView courseId={courseId} />
    </AuthGate>
  );
}
