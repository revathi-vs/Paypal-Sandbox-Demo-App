import { AlertTriangle } from 'lucide-react';

export function DemoBanner() {
  return (
    <div
      role="region"
      aria-label="Sandbox demo disclaimer"
      className="sticky top-0 z-40 border-b border-[#0F4339] bg-[#012A23] text-[#F9EFDB]"
    >
      <div className="mx-auto flex min-h-9 max-w-[1440px] items-center justify-center gap-2 px-4 py-1.5 text-center text-xs font-medium tracking-wide sm:text-[13px]">
        <AlertTriangle
          className="h-3.5 w-3.5 shrink-0 text-[#F2B84B]"
          aria-hidden="true"
        />
        <span>SANDBOX DEMO — No real payments are made.</span>
      </div>
    </div>
  );
}
