'use client';

interface SkeletonProps {
  className?: string;
}

// Static placeholder blocks: the loading state is announced by the status
// line around them, so no looping animation is needed here.
export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={['kb-skel kb-skel--text', className].filter(Boolean).join(' ')} />;
}

export function SkeletonCard() {
  return (
    <div className="d3-panel">
      <div className="d3-panel__body d3-stack">
        <Skeleton className="kb-skel--title" />
        <Skeleton />
        <Skeleton className="kb-skel--title" />
        <Skeleton className="kb-skel--pill" />
      </div>
    </div>
  );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="d3-stack">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
}
