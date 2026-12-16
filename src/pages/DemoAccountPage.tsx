import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Laptop,
  Unplug,
  Users,
} from 'lucide-react';
import {
  DEMO_COMPANY_PROFILE,
  DEMO_PAYMENT_REQUESTS,
  PAYMENT_CATEGORIES,
} from '../data/demoRequests';
import type { PaymentCategory, SandboxHealth } from '../types/payments';

interface DemoAccountPageProps {
  sandboxHealth: SandboxHealth;
  onOpenCategory: (category: PaymentCategory) => void;
  onOpenAllRequests: () => void;
}

const CATEGORY_ICONS: Record<PaymentCategory, typeof Users> = {
  Payroll: Users,
  'Business Software': Laptop,
  'Training & Certifications': GraduationCap,
};

export function DemoAccountPage({
  sandboxHealth,
  onOpenCategory,
  onOpenAllRequests,
}: DemoAccountPageProps) {
  const statusLabel = sandboxHealth.connected
    ? 'PayPal Sandbox backend connected'
    : 'Sandbox backend offline (start port 8010)';

  return (
    <div className="animate-panel-enter space-y-[34px]">
      <header>
        <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.618rem)] font-semibold leading-tight tracking-tight text-[#012A23]">
          Company Payments Sandbox Demo
        </h1>
        <p className="mt-2 max-w-2xl text-base text-[#46605A]">
          {DEMO_COMPANY_PROFILE.description}
        </p>
      </header>

      {/* Deep Teal Account Identity Card — no balances, cards, or bank info */}
      <section
        aria-labelledby="demo-account-card-heading"
        className="rounded-3xl bg-[#012A23] p-[21px] text-[#F9EFDB] shadow-sm sm:p-[34px]"
      >
        <div className="grid grid-cols-1 gap-[21px] lg:grid-cols-[1.618fr_1fr] lg:items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#F2B84B]/45 bg-[#06382F] px-3 py-1.5 text-xs font-semibold text-[#F9EFDB]">
              {sandboxHealth.connected ? (
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-[#9DF0C8]"
                  aria-hidden="true"
                />
              ) : (
                <Unplug
                  className="h-3.5 w-3.5 shrink-0 text-[#F2B84B]"
                  aria-hidden="true"
                />
              )}
              <span>{statusLabel}</span>
            </div>

            <div>
              <h2
                id="demo-account-card-heading"
                className="font-display text-[clamp(1.5rem,2.6vw,2rem)] font-semibold leading-snug text-[#F9EFDB]"
              >
                {DEMO_COMPANY_PROFILE.companyName}
              </h2>
              <p className="mt-1 text-sm text-[#DFD5C0]">
                Account type: {DEMO_COMPANY_PROFILE.accountType}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-[#14473D] pt-[21px] lg:items-end lg:border-l lg:border-t-0 lg:pl-[21px] lg:pt-0">
            <p className="text-xs leading-relaxed text-[#DFD5C0] lg:text-right">
              Explore fictional payment requests and practice reviewing outcomes
              safely in your browser.
            </p>
            <button
              type="button"
              onClick={onOpenAllRequests}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#C12589] px-6 py-2.5 text-sm font-semibold text-[#F9EFDB] transition-colors hover:bg-[#A41C73] sm:w-auto whitespace-nowrap"
            >
              <span>Explore Payment Requests</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Three Payment Category Navigation Cards */}
      <section aria-labelledby="categories-heading" className="space-y-[21px]">
        <div>
          <h2
            id="categories-heading"
            className="font-display text-[clamp(1.375rem,2.2vw,1.618rem)] font-semibold leading-snug text-[#012A23]"
          >
            Payment Categories
          </h2>
          <p className="mt-1 text-sm text-[#46605A]">
            Choose a category to inspect fictional demo payment requests.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-[21px] md:grid-cols-3">
          {PAYMENT_CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category.id];
            const count = DEMO_PAYMENT_REQUESTS.filter(
              (item) => item.category === category.id,
            ).length;

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onOpenCategory(category.id)}
                className="group flex flex-col justify-between rounded-3xl border border-[#E4D6B8] bg-[#FFFBF2] p-[21px] text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#012A23] hover:shadow-md"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#012A23] text-[#F9EFDB]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>

                  <h3 className="font-display mt-5 text-xl font-semibold text-[#012A23]">
                    {category.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#46605A]">
                    {category.shortDescription}
                  </p>
                </div>

                <div className="mt-[21px] flex items-center justify-between border-t border-[#EFE2C6] pt-4 text-sm font-semibold text-[#012A23]">
                  <span className="text-xs font-medium text-[#46605A]">
                    {count} demo examples
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#C12589] transition-transform group-hover:translate-x-0.5">
                    <span>View</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
