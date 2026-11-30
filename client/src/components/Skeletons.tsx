/** โครงร่างระหว่างโหลด (ไม่ปล่อยให้หน้าจอว่าง) */

export function PatchListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <ul aria-busy="true" aria-label="กำลังโหลดแพตช์">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="grid grid-cols-[4rem_1fr] gap-x-5 border-b border-base-content/10 py-6 sm:grid-cols-[5rem_1fr]">
          <div className="skeleton ml-auto h-12 w-10" />
          <div className="space-y-2">
            <div className="skeleton h-6 w-2/3" />
            <div className="skeleton h-4 w-full max-w-lg" />
            <div className="skeleton h-1.5 w-full max-w-md" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ChangeListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-base-content/10" aria-busy="true" aria-label="กำลังโหลด">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="grid grid-cols-[1.25rem_1fr] gap-x-3 py-3">
          <div className="skeleton mt-1 size-3" />
          <div className="skeleton h-4" style={{ width: `${55 + ((i * 17) % 40)}%` }} />
        </li>
      ))}
    </ul>
  );
}

export function HeroGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 md:grid-cols-6" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col items-center gap-2">
          <div className="skeleton size-20 rounded-full" />
          <div className="skeleton h-4 w-16" />
        </div>
      ))}
    </div>
  );
}
