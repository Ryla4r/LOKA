import { ProtectedRoute } from '../../../src/components/common/ProtectedRoute';
import { AdminDashboard } from '../../../src/views/AdminDashboard';

export default function Page() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminDashboard />
    </ProtectedRoute>
  );
}
