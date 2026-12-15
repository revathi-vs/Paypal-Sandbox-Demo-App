import {
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Send,
  ShoppingCart,
} from 'lucide-react';
import { formatDemoAmount } from '../data/demoRequests';
import type { DemoPaymentRequest } from '../types/payments';

interface ReviewPaymentPageProps {
  request: DemoPaymentRequest | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onContinue: () => void;
  onBrowseRequests: () => void;
}

export function ReviewPaymentPage({
  request,
  isSubmitting,
  errorMessage,
  onCancel,
  onContinue,
  onBrowseRequests,
}: ReviewPaymentPageProps) {
  if (!request) {
    return (
      <div className="animate-panel-enter space-y-[21px]">
        <header>
          <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.618rem)] font-semibold leading-tight tracking-tight text-[#012A23]">
            Review Payment
          </h1>
        </header>

        <section className="rounded-3xl border border-[#E4D6B8] bg-[#FFFBF2] p-[34px] text-center">
          <h2 className="font-display text-2xl font-semibold text-[#012A23]">
            No payment request selected yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#46605A]">
            Pick a fictional request from Payroll, Business Software, or
            Training &amp; Certifications to review its details here.
          </p>
          <button
            type="button"
            onClick={onBrowseRequests}
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#C12589] px-6 py-2.5 text-sm font-semibold text-[#F9EFDB] transition-colors hover:bg-[#A41C73]"
          >
            <span>Browse Payment Requests</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      </div>
    );
  }

  const isPayroll = request.category === 'Payroll';

  return (
    <div className="animate-panel-enter space-y-[26px]">
      <header className="space-y-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-[#46605A] transition-colors hover:text-[#012A23] disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Payment Requests</span>
        </button>

        <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.618rem)] font-semibold leading-tight tracking-tight text-[#012A23]">
          Review Payment
        </h1>
        <p className="text-sm text-[#46605A]">
          {isPayroll
            ? 'Confirm the fictional payroll details below before submitting a PayPal Sandbox Payout.'
            : 'Confirm the fictional purchase details below before continuing to PayPal Sandbox Checkout.'}
        </p>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#A61B34] bg-[#460B18] p-4 text-sm text-[#F9EFDB]"
        >
          <AlertOctagon
            className="mt-0.5 h-5 w-5 shrink-0 text-[#F8A4B3]"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">Sandbox request could not proceed</p>
            <p className="mt-0.5 text-[#F9EFDB]/90">{errorMessage}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-[21px] lg:grid-cols-[1.618fr_1fr] lg:items-start">
        {/* Primary Review Card */}
        <section
          aria-labelledby="review-summary-heading"
          className="overflow-hidden rounded-3xl border border-[#E4D6B8] bg-[#FFFBF2] shadow-xs"
        >
          <div className="bg-[#012A23] p-[21px] text-[#F9EFDB] sm:p-[34px]">
            <p className="text-xs font-medium text-[#DFD5C0]">
              Fixed Sandbox amount · {request.category}
            </p>
            <p className="mt-2 font-mono text-[clamp(2rem,4vw,2.618rem)] font-semibold leading-none tracking-tight tabular-nums">
              {formatDemoAmount(request.demoAmount, request.currency)}
            </p>
            <p className="mt-3 text-sm text-[#DFD5C0]">
              {request.recipientOrItem}
            </p>
          </div>

          <div className="p-[21px] sm:p-[34px]">
            <h2
              id="review-summary-heading"
              className="font-display text-xl font-semibold text-[#012A23]"
            >
              Request Details
            </h2>

            <dl className="mt-4 divide-y divide-[#EFE2C6] border-y border-[#EFE2C6] text-sm">
              <div className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[#46605A]">Payment category</dt>
                <dd className="font-semibold text-[#012A23]">
                  {request.category}
                </dd>
              </div>

              <div className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[#46605A]">Recipient or item</dt>
                <dd className="font-semibold text-[#012A23] sm:text-right">
                  {request.recipientOrItem}
                </dd>
              </div>

              <div className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[#46605A]">
                  {request.secondaryDetailLabel}
                </dt>
                <dd className="font-mono text-xs font-medium text-[#012A23] sm:text-right">
                  {request.secondaryDetailValue}
                </dd>
              </div>

              <div className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[#46605A]">Reference ID</dt>
                <dd className="font-mono text-xs font-semibold text-[#012A23] sm:text-right">
                  {request.referenceId}
                </dd>
              </div>

              {request.periodLabel && request.periodValue && (
                <div className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-[#46605A]">{request.periodLabel}</dt>
                  <dd className="text-[#012A23] sm:text-right">
                    {request.periodValue}
                  </dd>
                </div>
              )}

              <div className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="font-medium text-[#012A23]">
                  Fixed demo amount
                </dt>
                <dd className="font-mono font-bold text-[#012A23] tabular-nums sm:text-right">
                  {formatDemoAmount(request.demoAmount, request.currency)}
                </dd>
              </div>
            </dl>

            <div className="mt-[26px] flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onCancel}
                disabled={isSubmitting}
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#D8C7A8] bg-[#F9EFDB] px-6 py-2.5 text-sm font-semibold text-[#012A23] transition-colors hover:bg-[#EFE2C6] disabled:opacity-50 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onContinue}
                disabled={isSubmitting}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#C12589] px-6 py-2.5 text-sm font-semibold text-[#F9EFDB] transition-colors hover:bg-[#A41C73] disabled:opacity-70 whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>
                      {isPayroll
                        ? 'Submitting Sandbox Payout...'
                        : 'Creating Sandbox Order...'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      {isPayroll
                        ? 'Send Sandbox Payout'
                        : 'Continue to PayPal Checkout'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Flow Explanation Side Note */}
        <aside className="rounded-3xl border border-[#E4D6B8] bg-[#FFFBF2] p-[21px]">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#012A23]">
            {isPayroll ? (
              <Send
                className="h-4 w-4 shrink-0 text-[#C12589]"
                aria-hidden="true"
              />
            ) : (
              <ShoppingCart
                className="h-4 w-4 shrink-0 text-[#C12589]"
                aria-hidden="true"
              />
            )}
            <span>
              {isPayroll
                ? 'PayPal Sandbox Payouts'
                : 'PayPal Sandbox Checkout'}
            </span>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[#46605A]">
            {isPayroll
              ? 'Payroll sends a payout directly from the company Sandbox Business account to your configured Sandbox recipient. There is no buyer checkout approval step, and the backend enforces the fixed $10.00 USD amount.'
              : 'Purchases create a PayPal Checkout order on the backend for the fixed $10.00 USD amount, redirect you to PayPal Sandbox for buyer approval, and capture the order only after you approve and return.'}
          </p>
        </aside>
      </div>
    </div>
  );
}
