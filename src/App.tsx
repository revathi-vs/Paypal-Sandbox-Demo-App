import { useCallback, useEffect, useState } from 'react';
import { DemoBanner } from './components/DemoBanner';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DEMO_PAYMENT_REQUESTS } from './data/demoRequests';
import { DemoAccountPage } from './pages/DemoAccountPage';
import { DemoResultPage } from './pages/DemoResultPage';
import { PaymentRequestsPage } from './pages/PaymentRequestsPage';
import { ReviewPaymentPage } from './pages/ReviewPaymentPage';
import type {
  DemoPaymentRequest,
  PageId,
  PaymentCategory,
  PaymentExecutionResult,
  SandboxHealth,
} from './types/payments';

const PENDING_CHECKOUT_KEY = 'paypal_pending_checkout';

interface PendingCheckoutSession {
  requestId: string;
  orderId: string;
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('account');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState<
    'All' | PaymentCategory
  >('All');
  const [selectedRequest, setSelectedRequest] =
    useState<DemoPaymentRequest | null>(null);
  const [reviewedRequest, setReviewedRequest] =
    useState<DemoPaymentRequest | null>(null);

  const [sandboxHealth, setSandboxHealth] = useState<SandboxHealth>({
    connected: false,
  });
  const [paymentResult, setPaymentResult] =
    useState<PaymentExecutionResult | null>(null);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [isCapturingCheckout, setIsCapturingCheckout] = useState(false);
  const [isRefreshingPayout, setIsRefreshingPayout] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const navigateTo = useCallback((page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Check backend health on mount
  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('offline'))))
      .then((data) => {
        if (!cancelled && data?.status === 'ok') {
          setSandboxHealth({
            connected: true,
            mode: data.mode,
            credentialsConfigured: Boolean(data.credentials_configured),
            payoutRecipientConfigured: Boolean(data.payout_recipient_configured),
            webhookConfigured: Boolean(data.webhook_configured),
            kafkaConnected: Boolean(data.kafka_connected),
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSandboxHealth({ connected: false });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Handle PayPal Sandbox Checkout return/cancel redirects
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paypalStatus = params.get('paypal_status');
    const token = params.get('token');

    if (!paypalStatus) return;

    const rawPending = sessionStorage.getItem(PENDING_CHECKOUT_KEY);
    let pending: PendingCheckoutSession | null = null;
    if (rawPending) {
      try {
        pending = JSON.parse(rawPending) as PendingCheckoutSession;
      } catch {
        pending = null;
      }
    }
    sessionStorage.removeItem(PENDING_CHECKOUT_KEY);

    // Clean query params so a page refresh does not re-trigger capture
    window.history.replaceState({}, '', window.location.pathname);

    const matchedRequest = pending
      ? DEMO_PAYMENT_REQUESTS.find((item) => item.id === pending.requestId) ?? null
      : null;

    if (matchedRequest) {
      setSelectedRequest(matchedRequest);
      setReviewedRequest(matchedRequest);
    }

    if (paypalStatus === 'cancel') {
      setPaymentResult({
        flow: 'checkout',
        status: 'cancelled',
        orderId: pending?.orderId,
        message:
          'Sandbox buyer cancelled the PayPal Checkout approval. No funds were captured.',
      });
      setActivePage('result');
      return;
    }

    if (paypalStatus === 'return') {
      const orderId = token || pending?.orderId;
      if (!orderId) {
        setPaymentResult({
          flow: 'checkout',
          status: 'failure',
          message: 'Missing PayPal order token on return from Sandbox Checkout.',
        });
        setActivePage('result');
        return;
      }

      setActivePage('result');
      setIsCapturingCheckout(true);

      fetch(`/api/payments/paypal/orders/${encodeURIComponent(orderId)}/capture`, {
        method: 'POST',
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(
              data?.detail || 'PayPal Sandbox could not capture the order.',
            );
          }

          if (data?.status === 'COMPLETED') {
            setPaymentResult({
              flow: 'checkout',
              status: 'success',
              orderId: data.id || orderId,
              paypalStatus: data.status,
              message:
                data.message || 'PayPal Sandbox confirmed order capture.',
            });
          } else {
            setPaymentResult({
              flow: 'checkout',
              status: 'failure',
              orderId: data?.id || orderId,
              paypalStatus: data?.status,
              message:
                data?.message ||
                'PayPal Sandbox did not confirm capture completion.',
            });
          }
        })
        .catch((err: unknown) => {
          setPaymentResult({
            flow: 'checkout',
            status: 'failure',
            orderId,
            message:
              err instanceof Error
                ? err.message
                : 'Failed to capture PayPal Sandbox order.',
          });
        })
        .finally(() => {
          setIsCapturingCheckout(false);
        });
    }
  }, []);

  const handleOpenCategory = useCallback(
    (category: PaymentCategory) => {
      setCategoryFilter(category);
      navigateTo('requests');
    },
    [navigateTo],
  );

  const handleOpenAllRequests = useCallback(() => {
    setCategoryFilter('All');
    navigateTo('requests');
  }, [navigateTo]);

  const handleSelectRequest = useCallback(
    (request: DemoPaymentRequest) => {
      setSelectedRequest(request);
      setSubmitError(null);
      navigateTo('review');
    },
    [navigateTo],
  );

  const handleContinueFromReview = useCallback(async () => {
    if (!selectedRequest) return;
    setSubmitError(null);
    setIsSubmittingPayment(true);

    try {
      if (selectedRequest.category === 'Payroll') {
        // Flow 1: Payroll uses PayPal Payouts (no buyer checkout approval)
        const res = await fetch('/api/payments/paypal/payouts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ request_id: selectedRequest.id }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data?.detail || 'PayPal Sandbox could not submit the payout.',
          );
        }

        setReviewedRequest(selectedRequest);
        setPaymentResult({
          flow: 'payout',
          status: data.status || 'submitted',
          payoutBatchId: data.payout_batch_id,
          batchStatus: data.batch_status,
          itemStatus: data.item_status ?? null,
          message:
            data.message ||
            'Payout submitted to PayPal Sandbox. Check status to track completion.',
        });
        navigateTo('result');
      } else {
        // Flow 2: Business Software & Training & Certifications use PayPal Checkout
        const origin = window.location.origin;
        const res = await fetch('/api/payments/paypal/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            request_id: selectedRequest.id,
            return_url: `${origin}/?paypal_status=return`,
            cancel_url: `${origin}/?paypal_status=cancel`,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.approve_url) {
          throw new Error(
            data?.detail ||
              'PayPal Sandbox could not create the Checkout order.',
          );
        }

        sessionStorage.setItem(
          PENDING_CHECKOUT_KEY,
          JSON.stringify({
            requestId: selectedRequest.id,
            orderId: data.id,
          } satisfies PendingCheckoutSession),
        );

        window.location.assign(data.approve_url);
      }
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not reach the PayPal Sandbox backend.',
      );
    } finally {
      setIsSubmittingPayment(false);
    }
  }, [selectedRequest, navigateTo]);

  const handleRefreshPayoutStatus = useCallback(async () => {
    if (paymentResult?.flow !== 'payout' || !paymentResult.payoutBatchId) {
      return;
    }

    setIsRefreshingPayout(true);
    try {
      const res = await fetch(
        `/api/payments/paypal/payouts/${encodeURIComponent(
          paymentResult.payoutBatchId,
        )}`,
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.detail || 'Could not retrieve updated payout status.',
        );
      }

      setPaymentResult({
        flow: 'payout',
        status: data.status || 'pending',
        payoutBatchId: data.payout_batch_id || paymentResult.payoutBatchId,
        batchStatus: data.batch_status,
        itemStatus: data.item_status ?? null,
        message: data.message || paymentResult.message,
      });
    } catch (err: unknown) {
      setPaymentResult((prev) =>
        prev?.flow === 'payout'
          ? {
              ...prev,
              message:
                err instanceof Error
                  ? err.message
                  : 'Failed to refresh payout status.',
            }
          : prev,
      );
    } finally {
      setIsRefreshingPayout(false);
    }
  }, [paymentResult]);

  const handleCancelFromReview = useCallback(() => {
    setSubmitError(null);
    navigateTo('requests');
  }, [navigateTo]);

  const handleBackToRequests = useCallback(() => {
    setPaymentResult(null);
    setSubmitError(null);
    navigateTo('requests');
  }, [navigateTo]);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F9EFDB] text-[#012A23]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-12 focus:z-50 focus:rounded-xl focus:bg-[#C12589] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#F9EFDB]"
      >
        Skip to main content
      </a>

      <DemoBanner />

      <Sidebar
        activePage={activePage}
        onNavigate={navigateTo}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-[calc(100vh-2.25rem)] flex-col pb-16 lg:pb-0 lg:pl-64">
        <TopBar
          activePage={activePage}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={navigateTo}
        />

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-[26px] sm:px-[34px] sm:py-[34px]"
        >
          {activePage === 'account' && (
            <DemoAccountPage
              sandboxHealth={sandboxHealth}
              onOpenCategory={handleOpenCategory}
              onOpenAllRequests={handleOpenAllRequests}
            />
          )}

          {activePage === 'requests' && (
            <PaymentRequestsPage
              activeCategory={categoryFilter}
              onChangeCategory={setCategoryFilter}
              onSelectRequest={handleSelectRequest}
            />
          )}

          {activePage === 'review' && (
            <ReviewPaymentPage
              request={selectedRequest}
              isSubmitting={isSubmittingPayment}
              errorMessage={submitError}
              onCancel={handleCancelFromReview}
              onContinue={handleContinueFromReview}
              onBrowseRequests={handleOpenAllRequests}
            />
          )}

          {activePage === 'result' && (
            <DemoResultPage
              request={reviewedRequest}
              result={paymentResult}
              isCapturingCheckout={isCapturingCheckout}
              isRefreshingPayout={isRefreshingPayout}
              onRefreshPayoutStatus={handleRefreshPayoutStatus}
              onBackToRequests={handleBackToRequests}
            />
          )}
        </main>

        <footer className="border-t border-[#E4D6B8] bg-[#F9EFDB]">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-1 px-5 py-4 text-xs text-[#46605A] sm:flex-row sm:items-center sm:justify-between sm:px-[34px]">
            <span>Company Payments Sandbox Demo</span>
            <span>PayPal Sandbox POC · All records are fictional</span>
          </div>
        </footer>
      </div>

      <MobileBottomNav activePage={activePage} onNavigate={navigateTo} />
    </div>
  );
}
