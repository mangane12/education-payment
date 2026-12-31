import { AuthGate } from '@/components/AuthGate';
import { SuiviView } from '@/components/SuiviView';

export default async function CourseSuiviPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return (
    <AuthGate>
      <SuiviView courseId={courseId} />
    </AuthGate>
  );
}
