import { Suspense } from 'react';
import { AreaGuidePage } from '../../src/views/AreaGuidePage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <AreaGuidePage />
    </Suspense>
  );
}
