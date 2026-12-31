import { AuthGate } from '@/components/AuthGate';
import { PaymentHistoryView } from '@/components/PaymentHistoryView';

export default async function PaymentHistoryPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return (
    <AuthGate>
      <PaymentHistoryView courseId={courseId} />
    </AuthGate>
  );
}
