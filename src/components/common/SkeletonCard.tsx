import React from 'react';

export const SkeletonCard: React.FC = () => {
  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-stone-200/60 shadow-xs animate-pulse flex flex-col">
      <div className="h-64 sm:h-72 bg-stone-200 w-full" />
      <div className="p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-2.5">
          <div className="h-3 bg-stone-200 rounded-full w-1/4" />
          <div className="h-5 bg-stone-200 rounded-full w-3/4" />
          <div className="h-3.5 bg-stone-200 rounded-full w-full" />
          <div className="h-3.5 bg-stone-200 rounded-full w-2/3" />
        </div>
        <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
          <div className="h-3 bg-stone-200 rounded-full w-1/3" />
          <div className="h-7 bg-stone-200 rounded-full w-20" />
        </div>
      </div>
    </div>
  );
};
