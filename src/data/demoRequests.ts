import type { CategoryInfo, DemoPaymentRequest } from '../types/payments';

export const DEMO_COMPANY_PROFILE = {
  companyName: 'Northstar Demo Company',
  accountType: 'Sandbox demo account',
  connectionStatus: 'PayPal Sandbox backend',
  description:
    'This site demonstrates distinct PayPal Sandbox flows: PayPal Payouts for Payroll and PayPal Checkout for Business Software and Training & Certifications. All records are fictional and amounts are fixed at $10.00 USD on the backend.',
} as const;

export const PAYMENT_CATEGORIES: CategoryInfo[] = [
  {
    id: 'Payroll',
    title: 'Payroll',
    shortDescription:
      'Review fictional employee pay runs using fixed test amounts.',
  },
  {
    id: 'Business Software',
    title: 'Business Software',
    shortDescription:
      'Review fictional software and API subscriptions by billing cycle.',
  },
  {
    id: 'Training & Certifications',
    title: 'Training & Certifications',
    shortDescription:
      'Review fictional employee course enrollments and certification fees.',
  },
];

// Strictly 2 fictional examples per category (6 total)
export const DEMO_PAYMENT_REQUESTS: DemoPaymentRequest[] = [
  {
    id: 'req-payroll-1',
    referenceId: 'DEMO-PAY-101',
    category: 'Payroll',
    recipientOrItem: 'Clara Vance',
    secondaryDetailLabel: 'Demo employee ID',
    secondaryDetailValue: 'DEMO-EMP-101',
    periodLabel: 'Pay period',
    periodValue: 'Dec 01 – Dec 15, 2026',
    demoAmount: 10.0,
    currency: 'USD',
  },
  {
    id: 'req-payroll-2',
    referenceId: 'DEMO-PAY-102',
    category: 'Payroll',
    recipientOrItem: 'Marcus Holloway',
    secondaryDetailLabel: 'Demo employee ID',
    secondaryDetailValue: 'DEMO-EMP-102',
    periodLabel: 'Pay period',
    periodValue: 'Dec 01 – Dec 15, 2026',
    demoAmount: 10.0,
    currency: 'USD',
  },
  {
    id: 'req-software-1',
    referenceId: 'DEMO-SW-201',
    category: 'Business Software',
    recipientOrItem: 'Nimbus Cloud API (Demo Plan)',
    secondaryDetailLabel: 'Plan tier',
    secondaryDetailValue: 'Sandbox Developer Tier',
    periodLabel: 'Billing period',
    periodValue: 'Dec 01 – Dec 31, 2026',
    demoAmount: 10.0,
    currency: 'USD',
  },
  {
    id: 'req-software-2',
    referenceId: 'DEMO-SW-202',
    category: 'Business Software',
    recipientOrItem: 'Atlas Team Workspace (Demo)',
    secondaryDetailLabel: 'Plan tier',
    secondaryDetailValue: '10 Fictional Seats',
    periodLabel: 'Billing period',
    periodValue: 'Q4 2026 Billing Cycle',
    demoAmount: 10.0,
    currency: 'USD',
  },
  {
    id: 'req-training-1',
    referenceId: 'DEMO-TRN-301',
    category: 'Training & Certifications',
    recipientOrItem: 'Cloud Security Fundamentals (Demo Course)',
    secondaryDetailLabel: 'Fictional employee',
    secondaryDetailValue: 'Priya Nair · DEMO-EMP-103',
    demoAmount: 10.0,
    currency: 'USD',
  },
  {
    id: 'req-training-2',
    referenceId: 'DEMO-TRN-302',
    category: 'Training & Certifications',
    recipientOrItem: 'Accessible UI Certification Exam (Demo)',
    secondaryDetailLabel: 'Fictional employee',
    secondaryDetailValue: 'Tomasz Kowalski · DEMO-EMP-104',
    demoAmount: 10.0,
    currency: 'USD',
  },
];

export function formatDemoAmount(amount: number, currency = 'USD'): string {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${formatted} ${currency}`;
}
