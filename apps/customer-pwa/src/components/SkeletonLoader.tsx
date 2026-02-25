interface SkeletonProps {
  className?: string;
  count?: number;
}

export function SkeletonCard({ className = '', count = 1 }: SkeletonProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`bg-white/5 rounded-2xl border border-white/5 overflow-hidden ${className}`}
        >
          <div className="shimmer h-full w-full" />
        </div>
      ))}
    </>
  );
}

export function SkeletonLine({ className = '' }: { className?: string }) {
  return <div className={`bg-white/5 rounded-lg shimmer ${className}`} />;
}
