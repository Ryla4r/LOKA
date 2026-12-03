import { Suspense } from 'react';
import { RegisterPage } from '../../src/views/RegisterPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <RegisterPage />
    </Suspense>
  );
}
