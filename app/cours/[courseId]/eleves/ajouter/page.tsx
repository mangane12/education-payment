import { AuthGate } from '@/components/AuthGate';
import { AddStudentView } from '@/components/AddStudentView';

export default async function AddStudentPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return (
    <AuthGate>
      <AddStudentView courseId={courseId} />
    </AuthGate>
  );
}
