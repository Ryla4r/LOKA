import { ProtectedRoute } from '../../src/components/common/ProtectedRoute';
import { ProfilePage } from '../../src/views/ProfilePage';

export default function Page() {
  return (
    <ProtectedRoute>
      <ProfilePage />
    </ProtectedRoute>
  );
}
