import { useEffect, useRef } from 'react';
import {
  Building2,
  ClipboardCheck,
  FileText,
  Layers,
  X,
} from 'lucide-react';
import type { PageId } from '../types/payments';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  shortLabel: string;
  icon: typeof Building2;
}> = [
  {
    id: 'account',
    label: 'Demo Account',
    shortLabel: 'Account',
    icon: Building2,
  },
  {
    id: 'requests',
    label: 'Payment Requests',
    shortLabel: 'Requests',
    icon: Layers,
  },
  {
    id: 'review',
    label: 'Review Payment',
    shortLabel: 'Review',
    icon: FileText,
  },
  {
    id: 'result',
    label: 'Demo Result',
    shortLabel: 'Result',
    icon: ClipboardCheck,
  },
];

export function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (page: PageId) => {
    onNavigate(page);
    onCloseMobile();
  };

  const renderContent = (isMobileDrawer: boolean) => (
    <div className="flex h-full min-h-0 flex-col bg-[#012A23] text-[#F9EFDB]">
      <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-[#0E4037] px-[21px]">
        <span className="font-display truncate text-lg font-semibold tracking-tight text-[#F9EFDB]">
          Northstar Demo
        </span>

        {isMobileDrawer && (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#D8CDB8] transition-colors hover:bg-[#073A31] hover:text-[#F9EFDB]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label="Primary navigation"
        className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 py-[21px]"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#C12589] font-semibold text-[#F9EFDB]'
                  : 'text-[#DFD5C0] hover:bg-[#073A31] hover:text-[#F9EFDB]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-[#0E4037] p-[21px]">
        <p className="text-xs leading-relaxed text-[#C2B9A7]">
          PayPal Sandbox POC · Fixed $10.00 USD · Fictional records
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:bottom-0 lg:left-0 lg:top-0 lg:z-30 lg:block lg:h-dvh lg:w-64 lg:overflow-hidden lg:border-r lg:border-[#0E4037] lg:pt-9">
        {renderContent(false)}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#011814]/70 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
