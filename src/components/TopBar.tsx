import { Menu } from 'lucide-react';
import type { PageId } from '../types/payments';

interface TopBarProps {
  activePage: PageId;
  onOpenMobileMenu: () => void;
  onNavigate: (page: PageId) => void;
}

const PAGE_TITLES: Record<PageId, string> = {
  account: 'Demo Account',
  requests: 'Payment Requests',
  review: 'Review Payment',
  result: 'Demo Result',
};

export function TopBar({
  activePage,
  onOpenMobileMenu,
  onNavigate,
}: TopBarProps) {
  return (
    <header className="border-b border-[#E4D6B8] bg-[#F9EFDB]">
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-[34px]">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DFD0B3] bg-[#FFFBF2] text-[#012A23] transition-colors hover:bg-[#EFE2C6] lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-2 text-sm"
          >
            <span className="hidden truncate text-[#46605A] sm:inline">
              Company Payments Sandbox Demo
            </span>
            <span
              className="hidden text-[#C7B89C] sm:inline"
              aria-hidden="true"
            >
              /
            </span>
            <span className="truncate font-semibold text-[#012A23]">
              {PAGE_TITLES[activePage]}
            </span>
          </nav>
        </div>

        <div className="flex shrink-0 items-center">
          {activePage !== 'requests' ? (
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#012A23] bg-[#FFFBF2] px-4 py-2 text-sm font-semibold text-[#012A23] transition-colors hover:bg-[#012A23] hover:text-[#F9EFDB] whitespace-nowrap shrink-0"
            >
              Payment Requests
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#D8C7A8] bg-[#FFFBF2] px-4 py-2 text-sm font-semibold text-[#012A23] transition-colors hover:bg-[#EFE2C6] whitespace-nowrap shrink-0"
            >
              Demo Account
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
