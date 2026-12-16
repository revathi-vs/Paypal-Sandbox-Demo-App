export type PageId = 'account' | 'requests' | 'review' | 'result';

export type PaymentCategory =
  | 'Payroll'
  | 'Business Software'
  | 'Training & Certifications';

export type SimulatedOutcome = 'success' | 'cancelled' | 'failure';

export type PayoutStatus = 'submitted' | 'pending' | 'completed' | 'failed';

export interface SandboxHealth {
  connected: boolean;
  mode?: string;
  credentialsConfigured?: boolean;
  payoutRecipientConfigured?: boolean;
  webhookConfigured?: boolean;
  kafkaConnected?: boolean;
}

export interface KafkaWebhookEvent {
  partition: number;
  offset: number;
  timestamp: number;
  eventId?: string | null;
  eventType?: string | null;
  createTime?: string | null;
  summary?: string | null;
  resourceId?: string | null;
  resourceStatus?: string | null;
  payload: Record<string, unknown>;
}

export interface PayoutExecutionResult {
  flow: 'payout';
  status: PayoutStatus;
  payoutBatchId?: string;
  batchStatus?: string;
  itemStatus?: string | null;
  message: string;
}

export interface CheckoutExecutionResult {
  flow: 'checkout';
  status: 'success' | 'cancelled' | 'failure';
  orderId?: string;
  paypalStatus?: string;
  message: string;
}

export type PaymentExecutionResult =
  | PayoutExecutionResult
  | CheckoutExecutionResult;

export interface DemoPaymentRequest {
  id: string;
  referenceId: string;
  category: PaymentCategory;
  recipientOrItem: string;
  secondaryDetailLabel: string;
  secondaryDetailValue: string;
  periodLabel?: string;
  periodValue?: string;
  demoAmount: number;
  currency: 'USD';
}

export interface CategoryInfo {
  id: PaymentCategory;
  title: string;
  shortDescription: string;
}
