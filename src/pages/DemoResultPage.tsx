import {
  AlertOctagon,
  Ban,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Send,
} from 'lucide-react';
import { formatDemoAmount } from '../data/demoRequests';
import type {
  DemoPaymentRequest,
  PaymentExecutionResult,
  PayoutStatus,
} from '../types/payments';

interface DemoResultPageProps {
  request: DemoPaymentRequest | null;
  result: PaymentExecutionResult | null;
  isCapturingCheckout: boolean;
  isRefreshingPayout: boolean;
  onRefreshPayoutStatus: () => void;
  onBackToRequests: () => void;
}

const PAYOUT_STATUS_UI: Record<
  PayoutStatus,
  {
    heading: string;
    label: string;
    accentBg: string;
    accentBorder: string;
    iconColor: string;
    Icon: typeof CheckCircle2;
  }
> = {
  submitted: {
    heading: 'Payout Submitted to PayPal Sandbox',
    label: 'Submitted (awaiting PayPal Sandbox processing)',
    accentBg: 'bg-[#012A23] text-[#F9EFDB]',
    accentBorder: 'border-[#012A23]',
    iconColor: 'text-[#F2B84B]',
    Icon: Send,
  },
  pending: {
    heading: 'Payout Pending in PayPal Sandbox',
    label: 'Pending processing',
    accentBg: 'bg-[#3D2506] text-[#F9EFDB]',
    accentBorder: 'border-[#9A5804]',
    iconColor: 'text-[#F2B84B]',
    Icon: Clock,
  },
  completed: {
    heading: 'Payout Completed in PayPal Sandbox',
    label: 'Completed',
    accentBg: 'bg-[#012A23] text-[#F9EFDB]',
    accentBorder: 'border-[#012A23]',
    iconColor: 'text-[#9DF0C8]',
    Icon: CheckCircle2,
  },
  failed: {
    heading: 'Payout Failed in PayPal Sandbox',
    label: 'Failed',
    accentBg: 'bg-[#460B18] text-[#F9EFDB]',
    accentBorder: 'border-[#A61B34]',
    iconColor: 'text-[#F8A4B3]',
    Icon: AlertOctagon,
  },
};

const CHECKOUT_STATUS_UI = {
  success: {
    heading: 'Sandbox Checkout Captured',
    label: 'Completed (confirmed by backend capture)',
    accentBg: 'bg-[#012A23] text-[#F9EFDB]',
    accentBorder: 'border-[#012A23]',
    iconColor: 'text-[#9DF0C8]',
    Icon: CheckCircle2,
  },
  cancelled: {
    heading: 'Sandbox Checkout Cancelled',
    label: 'Cancelled by buyer before approval',
    accentBg: 'bg-[#3D2506] text-[#F9EFDB]',
    accentBorder: 'border-[#9A5804]',
    iconColor: 'text-[#F2B84B]',
    Icon: Ban,
  },
  failure: {
    heading: 'Sandbox Checkout Failed',
    label: 'Failed / not captured',
    accentBg: 'bg-[#460B18] text-[#F9EFDB]',
    accentBorder: 'border-[#A61B34]',
    iconColor: 'text-[#F8A4B3]',
    Icon: AlertOctagon,
  },
} as const;

export function DemoResultPage({
  request,
  result,
  isCapturingCheckout,
  isRefreshingPayout,
  onRefreshPayoutStatus,
  onBackToRequests,
}: DemoResultPageProps) {
  if (isCapturingCheckout) {
    return (
      <div className="animate-panel-enter space-y-[21px]">
        <header>
          <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.618rem)] font-semibold leading-tight tracking-tight text-[#012A23]">
            Sandbox Result
          </h1>
        </header>

        <section
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-[#E4D6B8] bg-[#FFFBF2] p-[34px] text-center"
        >
          <Loader2
            className="h-8 w-8 animate-spin text-[#C12589]"
            aria-hidden="true"
          />
          <h2 className="font-display text-2xl font-semibold text-[#012A23]">
            Capturing PayPal Sandbox Order...
          </h2>
          <p className="max-w-md text-sm text-[#46605A]">
            Confirming order capture with the backend before reporting success.
          </p>
        </section>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="animate-panel-enter space-y-[21px]">
        <header>
          <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.618rem)] font-semibold leading-tight tracking-tight text-[#012A23]">
            Sandbox Result
          </h1>
        </header>

        <section className="rounded-3xl border border-[#E4D6B8] bg-[#FFFBF2] p-[34px] text-center">
          <h2 className="font-display text-2xl font-semibold text-[#012A23]">
            No Sandbox payment submitted yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#46605A]">
            Choose a fictional request on Payment Requests and submit it from
            Review Payment to view the live PayPal Sandbox result here.
          </p>
          <button
            type="button"
            onClick={onBackToRequests}
            className="mt-6 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#C12589] px-6 py-2.5 text-sm font-semibold text-[#F9EFDB] transition-colors hover:bg-[#A41C73]"
          >
            Back to requests
          </button>
        </section>
      </div>
    );
  }

  const detail =
    result.flow === 'payout'
      ? PAYOUT_STATUS_UI[result.status]
      : CHECKOUT_STATUS_UI[result.status];
  const Icon = detail.Icon;

  return (
    <div className="animate-panel-enter space-y-[26px]">
      <header>
        <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.618rem)] font-semibold leading-tight tracking-tight text-[#012A23]">
          Sandbox Result
        </h1>
        <p className="mt-1.5 text-sm text-[#46605A]">
          {result.flow === 'payout'
            ? 'Live PayPal Sandbox Payouts status returned by the backend.'
            : 'Live PayPal Sandbox Checkout status returned by the backend.'}
        </p>
      </header>

      <section
        role="status"
        aria-live="polite"
        aria-labelledby="sandbox-result-heading"
        className={`animate-panel-enter overflow-hidden rounded-3xl border bg-[#FFFBF2] shadow-sm ${detail.accentBorder}`}
      >
        <div className={`p-[21px] sm:p-[34px] ${detail.accentBg}`}>
          <div className="flex items-start gap-4">
            <Icon
              className={`mt-1 h-8 w-8 shrink-0 ${detail.iconColor}`}
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-wide text-[#F9EFDB]/90">
                SANDBOX DEMO —{' '}
                {result.flow === 'payout'
                  ? 'PayPal Payouts'
                  : 'PayPal Checkout'}
              </p>
              <h2
                id="sandbox-result-heading"
                className="font-display text-[clamp(1.5rem,3vw,2.1rem)] font-semibold leading-tight"
              >
                {detail.heading}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-[#F9EFDB]/85">
                {result.message}
              </p>
            </div>
          </div>
        </div>

        <div className="p-[21px] sm:p-[34px]">
          <dl className="divide-y divide-[#EFE2C6] border-y border-[#EFE2C6] text-sm">
            <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-[#46605A]">Result status</dt>
              <dd className="font-semibold text-[#012A23]">{detail.label}</dd>
            </div>

            {request && (
              <>
                <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-[#46605A]">Category</dt>
                  <dd className="text-[#012A23]">{request.category}</dd>
                </div>
                <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-[#46605A]">Recipient or item</dt>
                  <dd className="font-semibold text-[#012A23]">
                    {request.recipientOrItem}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-[#46605A]">Reference ID</dt>
                  <dd className="font-mono text-xs font-semibold text-[#012A23]">
                    {request.referenceId}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-[#46605A]">Fixed Sandbox amount</dt>
                  <dd className="font-mono font-bold text-[#012A23] tabular-nums">
                    {formatDemoAmount(request.demoAmount, request.currency)}
                  </dd>
                </div>
              </>
            )}

            {result.flow === 'payout' && (
              <>
                {result.payoutBatchId && (
                  <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <dt className="text-[#46605A]">PayPal payout batch ID</dt>
                    <dd className="font-mono text-xs font-semibold text-[#012A23]">
                      {result.payoutBatchId}
                    </dd>
                  </div>
                )}
                {result.batchStatus && (
                  <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <dt className="text-[#46605A]">PayPal batch status</dt>
                    <dd className="font-mono text-xs font-semibold text-[#012A23]">
                      {result.batchStatus}
                    </dd>
                  </div>
                )}
                {result.itemStatus && (
                  <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <dt className="text-[#46605A]">PayPal item status</dt>
                    <dd className="font-mono text-xs font-semibold text-[#012A23]">
                      {result.itemStatus}
                    </dd>
                  </div>
                )}
              </>
            )}

            {result.flow === 'checkout' && (
              <>
                {result.orderId && (
                  <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <dt className="text-[#46605A]">PayPal order ID</dt>
                    <dd className="font-mono text-xs font-semibold text-[#012A23]">
                      {result.orderId}
                    </dd>
                  </div>
                )}
                {result.paypalStatus && (
                  <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <dt className="text-[#46605A]">PayPal order status</dt>
                    <dd className="font-mono text-xs font-semibold text-[#012A23]">
                      {result.paypalStatus}
                    </dd>
                  </div>
                )}
              </>
            )}
          </dl>

          <div className="mt-[26px] flex flex-col gap-3 sm:flex-row sm:justify-end">
            {result.flow === 'payout' && result.payoutBatchId && (
              <button
                type="button"
                onClick={onRefreshPayoutStatus}
                disabled={isRefreshingPayout}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#012A23] bg-[#FFFBF2] px-6 py-2.5 text-sm font-semibold text-[#012A23] transition-colors hover:bg-[#EFE2C6] disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isRefreshingPayout ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isRefreshingPayout
                    ? 'Checking status...'
                    : 'Refresh Payout Status'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackToRequests}
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#C12589] px-6 py-2.5 text-sm font-semibold text-[#F9EFDB] transition-colors hover:bg-[#A41C73] whitespace-nowrap"
            >
              Back to requests
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
