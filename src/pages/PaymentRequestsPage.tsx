import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import {
  DEMO_PAYMENT_REQUESTS,
  PAYMENT_CATEGORIES,
  formatDemoAmount,
} from '../data/demoRequests';
import type { DemoPaymentRequest, PaymentCategory } from '../types/payments';

interface PaymentRequestsPageProps {
  activeCategory: 'All' | PaymentCategory;
  onChangeCategory: (category: 'All' | PaymentCategory) => void;
  onSelectRequest: (request: DemoPaymentRequest) => void;
}

const FILTER_OPTIONS: Array<'All' | PaymentCategory> = [
  'All',
  'Payroll',
  'Business Software',
  'Training & Certifications',
];

export function PaymentRequestsPage({
  activeCategory,
  onChangeCategory,
  onSelectRequest,
}: PaymentRequestsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return DEMO_PAYMENT_REQUESTS.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) {
        return false;
      }
      if (!query) return true;

      return (
        item.recipientOrItem.toLowerCase().includes(query) ||
        item.referenceId.toLowerCase().includes(query) ||
        item.secondaryDetailValue.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    });
  }, [activeCategory, searchQuery]);

  const visibleCategories = useMemo(() => {
    return PAYMENT_CATEGORIES.filter((cat) => {
      if (activeCategory !== 'All' && cat.id !== activeCategory) {
        return false;
      }
      return filteredRequests.some((req) => req.category === cat.id);
    });
  }, [activeCategory, filteredRequests]);

  const handleClearFilters = () => {
    setSearchQuery('');
    onChangeCategory('All');
  };

  return (
    <div className="animate-panel-enter space-y-[26px]">
      <header>
        <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.618rem)] font-semibold leading-tight tracking-tight text-[#012A23]">
          Payment Requests
        </h1>
        <p className="mt-1.5 text-sm text-[#46605A]">
          Select any fictional request below to inspect its review details. All
          amounts are fixed demo amounts.
        </p>
      </header>

      {/* Filter bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4D6B8] bg-[#FFFBF2] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter payment requests by category"
          className="flex flex-wrap gap-1.5"
        >
          {FILTER_OPTIONS.map((option) => {
            const isActive = activeCategory === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onChangeCategory(option)}
                aria-pressed={isActive}
                className={`min-h-10 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#012A23] text-[#F9EFDB]'
                    : 'bg-[#F9EFDB] text-[#46605A] hover:bg-[#EFE2C6] hover:text-[#012A23]'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>

        <div className="relative min-w-0 lg:w-64">
          <label htmlFor="requests-search" className="sr-only">
            Search fictional payment requests
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#46605A]"
            aria-hidden="true"
          />
          <input
            id="requests-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search item or ID..."
            className="block min-h-11 w-full rounded-xl border border-[#DFD0B3] bg-[#F9EFDB]/60 py-2 pl-10 pr-3.5 text-sm text-[#012A23] placeholder:text-[#70807B] focus:border-[#C12589] focus:outline-none"
          />
        </div>
      </div>

      {/* Empty state */}
      {visibleCategories.length === 0 ? (
        <div className="rounded-3xl border border-[#E4D6B8] bg-[#FFFBF2] px-6 py-[34px] text-center">
          <p className="text-base font-semibold text-[#012A23]">
            No matching demo payment requests
          </p>
          <p className="mt-1 text-sm text-[#46605A]">
            Try clearing your search or viewing all three fictional categories.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#C12589] px-5 py-2 text-sm font-semibold text-[#F9EFDB] transition-colors hover:bg-[#A41C73]"
          >
            Show all requests
          </button>
        </div>
      ) : (
        <div className="space-y-[34px]">
          {visibleCategories.map((category) => {
            const categoryItems = filteredRequests.filter(
              (item) => item.category === category.id,
            );

            return (
              <section
                key={category.id}
                aria-labelledby={`category-${category.id}`}
                className="space-y-4"
              >
                <div>
                  <h2
                    id={`category-${category.id}`}
                    className="font-display text-[clamp(1.375rem,2.2vw,1.618rem)] font-semibold leading-snug text-[#012A23]"
                  >
                    {category.title}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#46605A]">
                    {category.shortDescription}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-[21px] md:grid-cols-2">
                  {categoryItems.map((request) => (
                    <article
                      key={request.id}
                      className="flex flex-col justify-between rounded-3xl border border-[#E4D6B8] bg-[#FFFBF2] p-[21px] shadow-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-[#012A23]">
                              {request.recipientOrItem}
                            </h3>
                            <p className="mt-0.5 font-mono text-xs text-[#46605A]">
                              Ref: {request.referenceId}
                            </p>
                          </div>

                          <div className="shrink-0 text-left sm:text-right">
                            <p className="text-[11px] font-semibold text-[#46605A]">
                              Demo amount
                            </p>
                            <p className="font-mono text-lg font-bold text-[#012A23] tabular-nums">
                              {formatDemoAmount(
                                request.demoAmount,
                                request.currency,
                              )}
                            </p>
                          </div>
                        </div>

                        <dl className="mt-4 divide-y divide-[#EFE2C6] border-y border-[#EFE2C6] text-sm">
                          <div className="flex items-center justify-between gap-3 py-2.5">
                            <dt className="text-[#46605A]">
                              {request.secondaryDetailLabel}
                            </dt>
                            <dd className="text-right font-mono text-xs font-medium text-[#012A23]">
                              {request.secondaryDetailValue}
                            </dd>
                          </div>

                          {request.periodLabel && request.periodValue && (
                            <div className="flex items-center justify-between gap-3 py-2.5">
                              <dt className="text-[#46605A]">
                                {request.periodLabel}
                              </dt>
                              <dd className="text-right text-xs font-medium text-[#012A23]">
                                {request.periodValue}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>

                      <div className="mt-5">
                        <button
                          type="button"
                          onClick={() => onSelectRequest(request)}
                          aria-label={`Review demo payment for ${request.recipientOrItem}`}
                          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#012A23] px-4 py-2.5 text-sm font-semibold text-[#F9EFDB] transition-colors hover:bg-[#073E34]"
                        >
                          <span>Review payment</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
