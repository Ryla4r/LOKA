import { Suspense } from 'react';
import { AiPage } from '../../src/views/AiPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <AiPage />
    </Suspense>
  );
}
