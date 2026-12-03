import { Suspense } from 'react';
import { LoginPage } from '../../src/views/LoginPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <LoginPage />
    </Suspense>
  );
}
