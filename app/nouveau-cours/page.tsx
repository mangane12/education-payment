import { AuthGate } from '@/components/AuthGate';
import { NewCourseView } from '@/components/NewCourseView';

export default function NewCoursePage() {
  return (
    <AuthGate>
      <NewCourseView />
    </AuthGate>
  );
}
