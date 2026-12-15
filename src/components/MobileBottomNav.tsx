import type { PageId } from '../types/payments';
import { NAV_ITEMS } from './Sidebar';

interface MobileBottomNavProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

export function MobileBottomNav({
  activePage,
  onNavigate,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#0E4037] bg-[#012A23] lg:hidden"
    >
      <div className="mx-auto grid h-15 max-w-lg grid-cols-4 px-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-[#F9EFDB]'
                  : 'text-[#A9B8B2] hover:text-[#F9EFDB]'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-lg transition-colors ${
                  isActive ? 'bg-[#C12589] text-[#F9EFDB]' : ''
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              </span>
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
