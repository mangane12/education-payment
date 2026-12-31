import { AuthGate } from '@/components/AuthGate';
import { CoursesDashboard } from '@/components/CoursesDashboard';

export default function HomePage() {
  return (
    <AuthGate>
      <CoursesDashboard />
    </AuthGate>
  );
}
