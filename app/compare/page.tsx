import { Suspense } from 'react';
import { ComparePage } from '../../src/views/ComparePage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <ComparePage />
    </Suspense>
  );
}
