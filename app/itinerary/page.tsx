import { Suspense } from 'react';
import { ItineraryPage } from '../../src/views/ItineraryPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <ItineraryPage />
    </Suspense>
  );
}
